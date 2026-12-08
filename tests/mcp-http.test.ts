import { createHash, randomBytes } from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { inflateRawSync } from "node:zlib";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import * as cheerio from "cheerio";
import { describe, expect, it } from "vitest";
import type { HttpServerConfig } from "../src/config.js";
import { ExcaliburClient } from "../src/excalibur/client.js";
import {
  createMockExcaliburHandler,
  startMockExcaliburHttpServer,
} from "../src/excalibur/mock-backend.js";
import { createHttpApp } from "../src/http/app.js";

function readZipEntries(zipBuf: Buffer): Map<string, Buffer> {
  let eocdOffset = -1;
  for (let i = zipBuf.length - 22; i >= Math.max(0, zipBuf.length - 65558); i--) {
    if (zipBuf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("Invalid ZIP: EOCD signature not found");
  }

  const totalEntries = zipBuf.readUInt16LE(eocdOffset + 10);
  let cdOffset = zipBuf.readUInt32LE(eocdOffset + 16);
  const entries = new Map<string, Buffer>();

  for (let i = 0; i < totalEntries; i++) {
    if (zipBuf.readUInt32LE(cdOffset) !== 0x02014b50) {
      throw new Error("Invalid ZIP central directory header");
    }
    const method = zipBuf.readUInt16LE(cdOffset + 10);
    const compSize = zipBuf.readUInt32LE(cdOffset + 20);
    const nameLen = zipBuf.readUInt16LE(cdOffset + 28);
    const extraLen = zipBuf.readUInt16LE(cdOffset + 30);
    const commentLen = zipBuf.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = zipBuf.readUInt32LE(cdOffset + 42);
    const name = zipBuf.subarray(cdOffset + 46, cdOffset + 46 + nameLen).toString("utf8");

    if (zipBuf.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      throw new Error(`Invalid ZIP local header for ${name}`);
    }
    const localNameLen = zipBuf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawData = zipBuf.subarray(dataStart, dataStart + compSize);
    const content = method === 8 ? inflateRawSync(rawData) : rawData;
    entries.set(name, content);

    cdOffset += 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}

function assertInlineScriptsParse(html: string): void {
  const $ = cheerio.load(html);
  const inlineScripts: string[] = [];
  $("script").each((_idx, el) => {
    const attrs = el.attribs ?? {};
    if (attrs.src) return;
    if (attrs.type && attrs.type.toLowerCase() !== "text/javascript") return;
    const code = $(el).html() ?? "";
    if (code.trim()) {
      inlineScripts.push(code);
    }
  });
  expect(inlineScripts.length).toBeGreaterThan(0);
  for (const script of inlineScripts) {
    expect(() => new Function(script)).not.toThrow();
  }
}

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
  expect(authHtml).toContain("/api/test-connection");
  expect(authHtml).toContain("WEBSERVICE.EXCALIBUR.APIKEY");
  assertInlineScriptsParse(authHtml);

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
      expect(html).toContain('id="onboarding"');
      expect(html).toContain("/api/test-connection");
      expect(html).toContain("/downloads/excalibur-mcp.mcpb");
      expect(html).toContain("WEBSERVICE.EXCALIBUR.APIKEY");
      expect(html).toContain("ChatGPT");
      expect(html).toContain("Claude");
      expect(html).toContain("Gemini");
      expect(html).toContain("Copilot");
      expect(html).toContain("hero-canvas");
      expect(html).toContain("Copier le prompt pour configurer Excalibur");
      expect(html).toContain("Justifier une hausse");
      expect(html).toContain("/mcp");
      expect(html).toContain("/mcp/demo");
      expect(html).toContain("calendly.com/webotit-ai/conseiller-webotit");
      assertInlineScriptsParse(html);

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

      const searchGedRes = await client.callTool({
        name: "search",
        arguments: { query: "Avis_Echeance" },
      });
      const searchGedJson = JSON.parse(
        (searchGedRes.content[0] as { text: string }).text
      ) as { results: Array<{ id: string; title: string }> };
      expect(searchGedJson.results.some((r) => r.id === "ged_fichier:8003")).toBe(true);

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

      const echeanceRes = await client.callTool({
        name: "excalibur_analyser_avis_echeance",
        arguments: { nomClient: "BOULANGERIE" },
      });
      const echeanceJson = JSON.parse((echeanceRes.content[0] as { text: string }).text) as {
        totalContratsAnalyses: number;
        contratsEnAlerte: number;
        analyses: Array<{
          diagnostic: { verdict: string };
          piecesGedEcheance: {
            avisEcheanceTrouves: Array<{ nomFichier: string }>;
          };
        }>;
      };
      expect(echeanceJson.totalContratsAnalyses).toBe(1);
      expect(echeanceJson.contratsEnAlerte).toBe(1);
      expect(echeanceJson.analyses[0]?.diagnostic.verdict).toBe(
        "hausse_justifiee_sinistralite"
      );
      expect(
        echeanceJson.analyses[0]?.piecesGedEcheance.avisEcheanceTrouves.some(
          (f) => f.nomFichier === "Avis_Echeance_MMA_MRP_2026.pdf"
        )
      ).toBe(true);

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

  it("serves valid 1-click Claude Desktop .mcpb ZIP bundle at GET /downloads/excalibur-mcp.mcpb", async () => {
    const srv = await startTestHttp({ authMode: "none" });
    try {
      const res = await fetch(`${srv.baseUrl}/downloads/excalibur-mcp.mcpb`);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-disposition")).toContain("excalibur-mcp.mcpb");
      const zipBuf = Buffer.from(await res.arrayBuffer());
      expect(zipBuf.subarray(0, 4)).toEqual(Buffer.from([0x50, 0x4b, 0x03, 0x04]));

      const entries = readZipEntries(zipBuf);
      expect(entries.has("manifest.json")).toBe(true);
      expect(entries.has("server/index.mjs")).toBe(true);

      const manifest = JSON.parse(entries.get("manifest.json")!.toString("utf8")) as {
        manifest_version: string;
        name: string;
        server: { entry_point: string };
      };
      expect(manifest.manifest_version).toBe("0.3");
      expect(manifest.name).toBe("excalibur-mcp");
      expect(manifest.server.entry_point).toBe("server/index.mjs");
    } finally {
      await srv.close();
    }
  });

  it("tests live Excalibur connections via POST /api/test-connection with auto-detection and SSRF protection", async () => {
    const srv = await startTestHttp({ authMode: "none" });
    const mockServer = await startMockExcaliburHttpServer();

    const { handler } = createMockExcaliburHandler();
    const bearerServer = http.createServer((req, res) => {
      if (req.headers.authorization !== "Bearer secret-key") {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ Statut: "KO", Erreur: "Unauthorized" }));
        return;
      }
      handler(req, res);
    });
    await new Promise<void>((resolve) => {
      bearerServer.listen(0, "127.0.0.1", () => resolve());
    });
    const bearerAddr = bearerServer.address() as AddressInfo;
    const bearerBaseUrl = `http://127.0.0.1:${bearerAddr.port}/excalibur/ws`;

    const previousLocalTest = process.env.EXCALIBUR_ALLOW_LOCAL_TEST;
    try {
      // 1. Live mock check with EXCALIBUR_ALLOW_LOCAL_TEST=true
      process.env.EXCALIBUR_ALLOW_LOCAL_TEST = "true";
      const okRes = await fetch(`${srv.baseUrl}/api/test-connection`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseUrl: mockServer.baseUrl,
          apiKey: "secret-key-123",
          idCloud: "PREMI",
          entite: "TARIFICATEUR",
        }),
      });
      expect(okRes.status).toBe(200);
      const okText = await okRes.text();
      expect(okText).not.toContain("secret-key-123");
      const okJson = JSON.parse(okText) as {
        ok: boolean;
        webservicesCount: number;
        entiteValid: boolean;
      };
      expect(okJson.ok).toBe(true);
      expect(okJson.webservicesCount).toBe(9);
      expect(okJson.entiteValid).toBe(true);

      // 2. Auto-detection of Authorization: Bearer when apiKeyHeader is omitted
      const autoRes = await fetch(`${srv.baseUrl}/api/test-connection`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseUrl: bearerBaseUrl,
          apiKey: "secret-key",
          idCloud: "PREMI",
          entite: "TARIFICATEUR",
        }),
      });
      expect(autoRes.status).toBe(200);
      const autoText = await autoRes.text();
      expect(autoText).not.toContain("secret-key");
      const autoJson = JSON.parse(autoText) as {
        ok: boolean;
        detectedHeader: string;
        detectedPrefix: string;
        webservicesCount: number;
        entiteValid: boolean;
      };
      expect(autoJson.ok).toBe(true);
      expect(autoJson.detectedHeader).toBe("Authorization");
      expect(autoJson.detectedPrefix).toBe("Bearer ");
      expect(autoJson.webservicesCount).toBe(9);
      expect(autoJson.entiteValid).toBe(true);

      // 3. SSRF protection without EXCALIBUR_ALLOW_LOCAL_TEST
      delete process.env.EXCALIBUR_ALLOW_LOCAL_TEST;
      for (const blockedUrl of [
        "http://169.254.169.254/latest",
        "http://127.0.0.1:9999/excalibur/ws",
        "http://192.168.1.10/excalibur/ws",
      ]) {
        const ssrfRes = await fetch(`${srv.baseUrl}/api/test-connection`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            baseUrl: blockedUrl,
            apiKey: "secret-key",
            idCloud: "PREMI",
            entite: "TARIFICATEUR",
          }),
        });
        expect(ssrfRes.status).toBe(400);
        const ssrfJson = (await ssrfRes.json()) as { ok: boolean };
        expect(ssrfJson.ok).toBe(false);
      }
    } finally {
      if (previousLocalTest === undefined) {
        delete process.env.EXCALIBUR_ALLOW_LOCAL_TEST;
      } else {
        process.env.EXCALIBUR_ALLOW_LOCAL_TEST = previousLocalTest;
      }
      await new Promise<void>((resolve) => bearerServer.close(() => resolve()));
      await mockServer.close();
      await srv.close();
    }
  });
});
