import { createHash, randomBytes } from "node:crypto";
import type http from "node:http";
import type { AddressInfo } from "node:net";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { describe, expect, it } from "vitest";
import type { HttpServerConfig } from "../src/config.js";
import { ExcaliburClient } from "../src/excalibur/client.js";
import { startMockExcaliburHttpServer } from "../src/excalibur/mock-backend.js";
import { createHttpApp } from "../src/http/app.js";

function makeExcaliburClient(readOnly = false): ExcaliburClient {
  return new ExcaliburClient({
    mockMode: true,
    baseUrl: "https://mock.excalibur-cloud.fr/excalibur/ws",
    apiKeyHeader: "X-API-Key",
    apiKeyPrefix: "",
    idCloud: "DEMO1",
    entite: "DEMO",
    callMode: "endpoint",
    readOnly,
    timeoutMs: 5000,
  });
}

async function startTestHttp(
  overrides: Partial<HttpServerConfig> = {}
): Promise<{
  baseUrl: string;
  close: () => Promise<void>;
}> {
  const client = makeExcaliburClient();
  const baseCfg: HttpServerConfig = {
    port: 0,
    host: "127.0.0.1",
    publicUrl: "http://127.0.0.1:0",
    authMode: "none",
    oauthSigningSecret: "test-signing-secret-123",
    credentialSecret: "test-credential-secret-456",
    allowedOrigins: ["*"],
    ...overrides,
  };

  let server: http.Server;
  const app = createHttpApp(client, baseCfg);
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  if (overrides.authMode === "oauth" && overrides.publicUrl === undefined) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    const oauthApp = createHttpApp(client, {
      ...baseCfg,
      publicUrl: baseUrl,
    });
    server = oauthApp.listen(addr.port, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
  }

  return {
    baseUrl,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

async function completeOAuthPkceFlow(
  baseUrl: string,
  authorizeParams: Record<string, string>
): Promise<{
  access_token: string;
  refresh_token: string;
  client_id: string;
  token_endpoint: string;
}> {
  const asm = (await (
    await fetch(`${baseUrl}/.well-known/oauth-authorization-server`)
  ).json()) as {
    registration_endpoint: string;
    authorization_endpoint: string;
    token_endpoint: string;
    code_challenge_methods_supported: string[];
  };
  expect(asm.code_challenge_methods_supported).toContain("S256");

  const redirectUri = "https://chatgpt.com/connector_platform_oauth_redirect";
  const regRes = await fetch(asm.registration_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_name: "ChatGPT Connector",
      redirect_uris: [redirectUri],
    }),
  });
  expect(regRes.status).toBe(201);
  const reg = (await regRes.json()) as { client_id: string };
  expect(reg.client_id.startsWith("dcr.")).toBe(true);

  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  // Check GET /oauth/authorize onboarding HTML page renders
  const getAuthQuery = new URLSearchParams({
    client_id: reg.client_id,
    redirect_uri: redirectUri,
    response_type: "code",
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    state: "xyz123",
  });
  const getAuthRes = await fetch(
    `${asm.authorization_endpoint}?${getAuthQuery.toString()}`
  );
  expect(getAuthRes.status).toBe(200);
  const authHtml = await getAuthRes.text();
  expect(authHtml).toContain("Connecter Excalibur");
  expect(authHtml).toContain("AES-256-GCM");

  const authRes = await fetch(asm.authorization_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    redirect: "manual",
    body: new URLSearchParams({
      client_id: reg.client_id,
      redirect_uri: redirectUri,
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
      state: "xyz123",
      ...authorizeParams,
    }),
  });
  expect(authRes.status).toBe(302);
  const location = new URL(authRes.headers.get("location")!);
  const code = location.searchParams.get("code")!;
  expect(code).toBeTruthy();
  expect(location.searchParams.get("state")).toBe("xyz123");

  const tokenRes = await fetch(asm.token_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: reg.client_id,
      code_verifier: codeVerifier,
    }),
  });
  expect(tokenRes.status).toBe(200);
  const tokens = (await tokenRes.json()) as {
    access_token: string;
    refresh_token: string;
  };
  expect(tokens.access_token).toBeTruthy();
  expect(tokens.refresh_token.startsWith("rt.")).toBe(true);

  return {
    ...tokens,
    client_id: reg.client_id,
    token_endpoint: asm.token_endpoint,
  };
}

describe("MCP Streamable HTTP + Landing + OAuth 2.1", () => {
  it("serves GET / French broker landing page and /health, validates Origin, and executes ChatGPT search/fetch tools", async () => {
    const srv = await startTestHttp({
      authMode: "none",
      publicUrl: "auto",
      allowedOrigins: ["https://chatgpt.com", "https://claude.ai"],
    });

    try {
      const landing = await fetch(`${srv.baseUrl}/`);
      expect(landing.status).toBe(200);
      expect(landing.headers.get("content-type")).toContain("text/html");
      const html = await landing.text();
      expect(html).toContain("ChatGPT");
      expect(html).toContain("Claude");
      expect(html).toContain("Gemini");
      expect(html).toContain("Copilot");
      expect(html).toContain("hero-canvas");
      expect(html).toContain("Copier le prompt pour configurer Excalibur");
      expect(html).toContain("/mcp");
      expect(html).toContain("/mcp/demo");
      expect(html).toContain("calendly.com/webotit-ai/conseiller-webotit");

      const health = await fetch(`${srv.baseUrl}/health`);
      expect(health.status).toBe(200);
      expect(await health.json()).toMatchObject({
        status: "ok",
        service: "mcp-excalibur",
        mockMode: true,
      });

      const forbidden = await fetch(`${srv.baseUrl}/mcp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://evil.example.com",
        },
        body: "{}",
      });
      expect(forbidden.status).toBe(403);

      const transport = new StreamableHTTPClientTransport(
        new URL(`${srv.baseUrl}/mcp`)
      );
      const client = new Client({ name: "vitest-http", version: "1.0.0" });
      await client.connect(transport);

      const searchRes = await client.callTool({
        name: "search",
        arguments: { query: "CABINET" },
      });
      const searchJson = JSON.parse(
        (searchRes.content[0] as { text: string }).text
      ) as { results: Array<{ id: string; title: string }> };
      expect(searchJson.results.some((r) => r.id === "assure:152")).toBe(true);

      const fetchRes = await client.callTool({
        name: "fetch",
        arguments: { id: "assure:152" },
      });
      const fetchJson = JSON.parse((fetchRes.content[0] as { text: string }).text);
      expect(fetchJson.id).toBe("assure:152");
      expect(fetchJson.text).toContain("CABINET HORIZON COURTAGE SAS");

      await client.close();
    } finally {
      await srv.close();
    }
  });

  it("serves zero-auth POST /mcp/demo even when authMode=oauth and returns 405 on GET /mcp/demo", async () => {
    const srv = await startTestHttp({
      authMode: "oauth",
      publicUrl: "auto",
    });

    try {
      const getDemo = await fetch(`${srv.baseUrl}/mcp/demo`);
      expect(getDemo.status).toBe(405);
      expect(getDemo.headers.get("allow")).toBe("POST");

      const transport = new StreamableHTTPClientTransport(
        new URL(`${srv.baseUrl}/mcp/demo`)
      );
      const client = new Client({ name: "vitest-demo", version: "1.0.0" });
      await client.connect(transport);

      const searchRes = await client.callTool({
        name: "excalibur_search_assures",
        arguments: { nom: "ATELIER" },
      });
      const searchJson = JSON.parse((searchRes.content[0] as { text: string }).text);
      expect(searchJson.assures[0].idAssure).toBe(502);
      expect(searchJson.assures[0].raisonSociale).toBe("ATELIER VAL DE SEINE SARL");

      const webotitRes = await client.callTool({
        name: "webotit_accompagnement_ia",
        arguments: { besoin: "audit_ia" },
      });
      const webotitJson = JSON.parse((webotitRes.content[0] as { text: string }).text);
      expect(webotitJson.prochaineEtape.calendly).toBe(
        "https://calendly.com/webotit-ai/conseiller-webotit"
      );

      await client.close();
    } finally {
      await srv.close();
    }
  });

  it("enforces Bearer token auth when MCP_AUTH_MODE=bearer", async () => {
    const srv = await startTestHttp({
      authMode: "bearer",
      authToken: "top-secret-bearer",
    });

    try {
      const unauth = await fetch(`${srv.baseUrl}/mcp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      expect(unauth.status).toBe(401);

      const transport = new StreamableHTTPClientTransport(
        new URL(`${srv.baseUrl}/mcp`),
        {
          requestInit: {
            headers: {
              Authorization: "Bearer top-secret-bearer",
            },
          },
        }
      );
      const client = new Client({ name: "vitest-bearer", version: "1.0.0" });
      await client.connect(transport);
      const tools = await client.listTools();
      expect(tools.tools.length).toBeGreaterThan(5);
      await client.close();
    } finally {
      await srv.close();
    }
  });

  it("completes stateless OAuth 2.1 DCR + PKCE S256 in Demo mode (with password protection)", async () => {
    const srv = await startTestHttp({
      authMode: "oauth",
      oauthAccessPassword: "super-password-2026",
    });

    try {
      const unauth = await fetch(`${srv.baseUrl}/mcp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      expect(unauth.status).toBe(401);
      expect(unauth.headers.get("www-authenticate")).toContain(
        "/.well-known/oauth-protected-resource"
      );

      const prm = await (
        await fetch(`${srv.baseUrl}/.well-known/oauth-protected-resource`)
      ).json();
      expect(prm.authorization_servers).toEqual([srv.baseUrl]);

      const tokens = await completeOAuthPkceFlow(srv.baseUrl, {
        mode: "demo",
        password: "super-password-2026",
      });

      // Verify refresh_token grant works statelessly too
      const refreshRes = await fetch(tokens.token_endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: tokens.refresh_token,
          client_id: tokens.client_id,
        }),
      });
      expect(refreshRes.status).toBe(200);
      const refreshed = (await refreshRes.json()) as { access_token: string };

      const transport = new StreamableHTTPClientTransport(
        new URL(`${srv.baseUrl}/mcp`),
        {
          requestInit: {
            headers: {
              Authorization: `Bearer ${refreshed.access_token}`,
            },
          },
        }
      );
      const client = new Client({ name: "vitest-oauth-demo", version: "1.0.0" });
      await client.connect(transport);
      const res = await client.callTool({
        name: "excalibur_search_assures",
        arguments: { nom: "CABINET" },
      });
      const json = JSON.parse((res.content[0] as { text: string }).text);
      expect(json.assures[0].idAssure).toBe(152);
      expect(json.assures[0].raisonSociale).toBe("CABINET HORIZON COURTAGE SAS");
      await client.close();
    } finally {
      await srv.close();
    }
  });

  it("completes stateless OAuth 2.1 DCR + PKCE S256 in Live multi-tenant encrypted credentials mode", async () => {
    const brokerBackend = await startMockExcaliburHttpServer();
    const srv = await startTestHttp({
      authMode: "oauth",
      publicUrl: "auto",
    });
    let client: Client | undefined;

    try {
      const tokens = await completeOAuthPkceFlow(srv.baseUrl, {
        mode: "live",
        excaliburBaseUrl: brokerBackend.baseUrl,
        excaliburApiKey: "broker-live-secret-key-999",
        excaliburIdCloud: "BROK1",
        excaliburEntite: "COURTAGE_LIVE",
        excaliburReadOnly: "true",
      });

      // Ensure JWT payload encrypts credentials instead of exposing plaintext API key
      const jwtPayloadJson = Buffer.from(
        tokens.access_token.split(".")[1]!,
        "base64url"
      ).toString("utf8");
      expect(jwtPayloadJson).not.toContain("broker-live-secret-key-999");
      expect(jwtPayloadJson).toContain("enc_cfg");

      const transport = new StreamableHTTPClientTransport(
        new URL(`${srv.baseUrl}/mcp`),
        {
          requestInit: {
            headers: {
              Authorization: `Bearer ${tokens.access_token}`,
            },
          },
        }
      );
      client = new Client({ name: "vitest-oauth-live", version: "1.0.0" });
      await client.connect(transport);

      // Read-only mode selected in OAuth UI hides write tools
      const toolsRes = await client.listTools();
      const toolNames = toolsRes.tools.map((t) => t.name);
      expect(toolNames).toContain("excalibur_search_assures");
      expect(toolNames).toContain("webotit_accompagnement_ia");
      expect(toolNames).not.toContain("excalibur_create_assure");

      // Tool call hits the simulated broker's live Excalibur URL with decrypted credentials
      const res = await client.callTool({
        name: "excalibur_search_assures",
        arguments: { nom: "CABINET" },
      });
      const json = JSON.parse((res.content[0] as { text: string }).text);
      expect(json.assures[0].idAssure).toBe(152);

      const liveReq = brokerBackend.recordedRequests.at(-1);
      expect(liveReq).toBeDefined();
      expect(liveReq?.headers["x-api-key"]).toBe("broker-live-secret-key-999");
      expect(liveReq?.body.IDCloud).toBe("BROK1");
      expect(liveReq?.body.parametres.entite).toBe("COURTAGE_LIVE");
    } finally {
      await client?.close().catch(() => undefined);
      await srv.close();
      await brokerBackend.close();
    }
  });
});
