import { createHash } from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import * as cheerio from "cheerio";
import { describe, expect, it } from "vitest";
import type { HttpServerConfig } from "../src/config.js";
import { ExcaliburClient } from "../src/excalibur/client.js";
import { createHttpApp } from "../src/http/app.js";

function makeExcaliburClient(): ExcaliburClient {
  return new ExcaliburClient({
    mockMode: true,
    baseUrl: "https://mock.excalibur-cloud.fr/excalibur/ws",
    apiKeyHeader: "X-API-Key",
    apiKeyPrefix: "",
    idCloud: "DEMO1",
    entite: "DEMO",
    callMode: "endpoint",
    readOnly: false,
    timeoutMs: 5000,
  });
}

async function startTestServer(): Promise<{
  baseUrl: string;
  close: () => Promise<void>;
}> {
  const client = makeExcaliburClient();
  const baseCfg: HttpServerConfig = {
    port: 0,
    host: "127.0.0.1",
    publicUrl: "auto",
    authMode: "oauth",
    oauthSigningSecret: "test-signing-secret-123",
    credentialSecret: "test-credential-secret-456",
    allowedOrigins: ["*"],
  };

  const app = createHttpApp(client, baseCfg);
  const server: http.Server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    baseUrl,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

describe("Agent Readiness standards (Level 5 + Is Agentic)", () => {
  it("serves homepage with RFC 8288 Link headers, JSON-LD @graph, OG tags, WebMCP, and Markdown negotiation", async () => {
    const srv = await startTestServer();
    try {
      // 1. Default HTML
      const htmlRes = await fetch(`${srv.baseUrl}/`);
      expect(htmlRes.status).toBe(200);
      expect(htmlRes.headers.get("content-type")).toContain("text/html");
      expect(htmlRes.headers.get("vary")).toContain("Accept");
      const linkHeader = htmlRes.headers.get("link") ?? "";
      expect(linkHeader).toContain('rel="api-catalog"');
      expect(linkHeader).toContain('rel="service-desc"');
      expect(linkHeader).toContain('rel="service-doc"');
      expect(linkHeader).toContain('rel="describedby"');

      const html = await htmlRes.text();
      const $ = cheerio.load(html);
      expect($('link[rel="canonical"]').attr("href")).toBe(`${srv.baseUrl}/`);
      expect($('link[rel="ai-catalog"]').attr("href")).toBe("/.well-known/ai-catalog.json");
      expect($('meta[property="og:image"]').attr("content")).toBe(`${srv.baseUrl}/og-image.png`);
      expect($('meta[property="og:type"]').attr("content")).toBe("website");
      expect($('meta[name="agent:endpoint"]').attr("content")).toBe(
        `${srv.baseUrl}/.well-known/search?q={query}`
      );
      expect(html).toContain("registerTool");

      const jsonLdRaw = $('script[type="application/ld+json"]').html() ?? "{}";
      const jsonLd = JSON.parse(jsonLdRaw) as {
        "@graph": Array<{ "@type": string; name?: string; email?: string; address?: unknown }>;
      };
      expect(jsonLd["@graph"].some((n) => n["@type"] === "SoftwareApplication")).toBe(true);
      const org = jsonLd["@graph"].find((n) => n["@type"] === "Organization");
      expect(org?.name).toBe("Webotit.ai");
      expect(org?.email).toBe("louis-clement@webotit.ai");
      expect(org?.address).toBeDefined();

      // Ensure inline script parses cleanly
      const mainScript = $("script").not('[src]').not('[type]').first().html() ?? "";
      expect(() => new Function(mainScript)).not.toThrow();

      // 2. Markdown content negotiation
      const mdRes = await fetch(`${srv.baseUrl}/`, {
        headers: { Accept: "text/markdown" },
      });
      expect(mdRes.status).toBe(200);
      expect(mdRes.headers.get("content-type")).toContain("text/markdown");
      expect(mdRes.headers.get("vary")).toContain("Accept");
      expect(Number(mdRes.headers.get("x-markdown-tokens"))).toBeGreaterThan(50);
      const md = await mdRes.text();
      expect(md).toContain("agent:");
      expect(md).toContain("/.well-known/search?q={query}");
    } finally {
      await srv.close();
    }
  });

  it("serves valid robots.txt, sitemap.xml, llms.txt, auth.md, openapi.json, and /og-image.png", async () => {
    const srv = await startTestServer();
    try {
      const robots = await fetch(`${srv.baseUrl}/robots.txt`);
      expect(robots.status).toBe(200);
      expect(robots.headers.get("content-type")).toContain("text/plain");
      const robotsTxt = await robots.text();
      expect(robotsTxt).toContain("OAI-SearchBot");
      expect(robotsTxt).toContain("Claude-SearchBot");
      expect(robotsTxt).toContain("GPTBot");
      expect(robotsTxt).toContain("ClaudeBot");
      expect(robotsTxt).toContain("Content-Signal: ai-train=no, search=yes, ai-input=yes");
      expect(robotsTxt).toContain(`Sitemap: ${srv.baseUrl}/sitemap.xml`);
      expect(robotsTxt).toContain(`Agentmap: ${srv.baseUrl}/.well-known/ai-catalog.json`);
      expect(robotsTxt).toContain("Disallow: /downloads/");

      const sitemap = await fetch(`${srv.baseUrl}/sitemap.xml`);
      expect(sitemap.status).toBe(200);
      expect(sitemap.headers.get("content-type")).toContain("application/xml");
      const xml = await sitemap.text();
      for (const p of ["/docs", "/about", "/contact", "/privacy", "/llms.txt"]) {
        expect(xml).toContain(`${srv.baseUrl}${p}</loc>`);
      }

      const llms = await fetch(`${srv.baseUrl}/llms.txt`);
      expect(llms.status).toBe(200);
      expect(await llms.text()).toContain("## When to Use Excalibur MCP");

      const llmsFull = await fetch(`${srv.baseUrl}/llms-full.txt`);
      expect(llmsFull.status).toBe(200);
      expect(await llmsFull.text()).toContain("excalibur_analyser_avis_echeance");

      const authMd = await fetch(`${srv.baseUrl}/auth.md`);
      expect(authMd.status).toBe(200);
      expect(authMd.headers.get("content-type")).toContain("text/markdown");
      expect(await authMd.text()).toContain("# Excalibur MCP — auth.md");

      const openapi = await fetch(`${srv.baseUrl}/openapi.json`);
      expect(openapi.status).toBe(200);
      const spec = (await openapi.json()) as { openapi: string; paths: Record<string, unknown> };
      expect(spec.openapi).toBe("3.1.0");
      expect(spec.paths["/mcp"]).toBeDefined();

      const og = await fetch(`${srv.baseUrl}/og-image.png`);
      expect(og.status).toBe(200);
      expect(og.headers.get("content-type")).toContain("image/png");
      const pngBytes = Buffer.from(await og.arrayBuffer());
      expect(pngBytes.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    } finally {
      await srv.close();
    }
  });

  it("serves all .well-known agent discovery endpoints with valid digests, A2A v1.0, Web Bot Auth JWKS, and Poppy binding", async () => {
    const srv = await startTestServer();
    try {
      const apiCatalogRes = await fetch(`${srv.baseUrl}/.well-known/api-catalog`);
      expect(apiCatalogRes.status).toBe(200);
      expect(apiCatalogRes.headers.get("content-type")).toContain("application/linkset+json");
      const apiCatalog = (await apiCatalogRes.json()) as { linkset: Array<{ anchor: string }> };
      expect(apiCatalog.linkset.some((l) => l.anchor === `${srv.baseUrl}/mcp`)).toBe(true);

      const serverCardRes = await fetch(`${srv.baseUrl}/.well-known/mcp/server-card.json`);
      expect(serverCardRes.status).toBe(200);
      const serverCard = (await serverCardRes.json()) as {
        serverInfo: { name: string };
        transport: { endpoint: string };
      };
      expect(serverCard.serverInfo.name).toBe("mcp-excalibur");
      expect(serverCard.transport.endpoint).toBe(`${srv.baseUrl}/mcp`);

      const agentCardRes = await fetch(`${srv.baseUrl}/.well-known/agent-card.json`);
      expect(agentCardRes.status).toBe(200);
      const agentCard = (await agentCardRes.json()) as {
        supportedInterfaces: Array<{ url: string; protocolBinding: string }>;
        skills: Array<{ id: string; tags: string[] }>;
        url?: string;
      };
      expect(agentCard.url).toBeUndefined();
      expect(agentCard.supportedInterfaces.length).toBeGreaterThanOrEqual(2);
      expect(agentCard.skills).toHaveLength(7);
      expect(agentCard.skills.every((s) => s.tags.length > 0)).toBe(true);

      const skillsIdxRes = await fetch(`${srv.baseUrl}/.well-known/agent-skills/index.json`);
      expect(skillsIdxRes.status).toBe(200);
      const skillsIdx = (await skillsIdxRes.json()) as {
        $schema: string;
        skills: Array<{ name: string; url: string; digest: string }>;
      };
      expect(skillsIdx.$schema).toBe("https://schemas.agentskills.io/discovery/0.2.0/schema.json");
      expect(skillsIdx.skills).toHaveLength(7);

      const echeanceSkill = skillsIdx.skills.find(
        (s) => s.name === "excalibur-analyse-avis-echeance"
      )!;
      expect(echeanceSkill).toBeDefined();
      const skillMdRes = await fetch(`${srv.baseUrl}${echeanceSkill.url}`);
      expect(skillMdRes.status).toBe(200);
      const skillMdText = await skillMdRes.text();
      const computedDigest = `sha256:${createHash("sha256").update(skillMdText, "utf8").digest("hex")}`;
      expect(computedDigest).toBe(echeanceSkill.digest);

      const ardRes = await fetch(`${srv.baseUrl}/.well-known/ai-catalog.json`);
      expect(ardRes.status).toBe(200);
      expect(ardRes.headers.get("access-control-allow-origin")).toBe("*");
      const ard = (await ardRes.json()) as {
        specVersion: string;
        entries: Array<{ url?: string; data?: unknown; representativeQueries: string[] }>;
      };
      expect(ard.specVersion).toBe("1.0");
      expect(ard.entries.every((e) => Boolean(e.url) && e.data === undefined)).toBe(true);

      const wbaRes = await fetch(`${srv.baseUrl}/.well-known/http-message-signatures-directory`);
      expect(wbaRes.status).toBe(200);
      const wba = (await wbaRes.json()) as {
        keys: Array<{ kty: string; crv: string; x: string; kid: string }>;
      };
      expect(wba.keys[0]?.kty).toBe("OKP");
      expect(wba.keys[0]?.crv).toBe("Ed25519");
      expect(wba.keys[0]?.x).toBeTruthy();
      expect(wba.keys[0]?.kid).toBeTruthy();

      const poppyRes = await fetch(`${srv.baseUrl}/.well-known/poppy.json`);
      expect(poppyRes.status).toBe(200);
      const poppy = (await poppyRes.json()) as {
        organization: { domain: string };
        auth: { issuer: string };
      };
      const oauthMetaRes = await fetch(`${srv.baseUrl}/.well-known/oauth-authorization-server`);
      const oauthMeta = (await oauthMetaRes.json()) as {
        issuer: string;
        revocation_endpoint: string;
        poppy_domains: string[];
        agent_auth: { skill: string };
      };
      expect(oauthMeta.issuer).toBe(poppy.auth.issuer);
      expect(oauthMeta.poppy_domains).toContain(poppy.organization.domain);
      expect(oauthMeta.revocation_endpoint).toBe(`${srv.baseUrl}/oauth/revoke`);
      expect(oauthMeta.agent_auth.skill).toBe(`${srv.baseUrl}/auth.md`);

      const prmRoot = (await (
        await fetch(`${srv.baseUrl}/.well-known/oauth-protected-resource`)
      ).json()) as { resource: string };
      expect(prmRoot.resource).toBe(srv.baseUrl);

      const prmMcp = (await (
        await fetch(`${srv.baseUrl}/.well-known/oauth-protected-resource/mcp`)
      ).json()) as { resource: string };
      expect(prmMcp.resource).toBe(`${srv.baseUrl}/mcp`);

      const revokeRes = await fetch(`${srv.baseUrl}/oauth/revoke`, { method: "POST" });
      expect(revokeRes.status).toBe(200);

      const searchRes = await fetch(`${srv.baseUrl}/.well-known/search?q=echeance`);
      expect(searchRes.status).toBe(200);
      expect(searchRes.headers.get("content-type")).toContain("text/markdown");
      expect(searchRes.headers.get("accept-query")).toBe("q");
      const searchText = await searchRes.text();
      expect(searchText.startsWith('# Search results for: "echeance"')).toBe(true);
    } finally {
      await srv.close();
    }
  });

  it("serves trust anchor pages (/docs, /about, /contact, /privacy) in HTML + Markdown and agent-friendly 404s", async () => {
    const srv = await startTestServer();
    try {
      for (const path of ["/docs", "/about", "/contact", "/privacy"]) {
        const htmlRes = await fetch(`${srv.baseUrl}${path}`);
        expect(htmlRes.status).toBe(200);
        expect(htmlRes.headers.get("content-type")).toContain("text/html");
        expect(htmlRes.headers.get("vary")).toContain("Accept");
        const html = await htmlRes.text();
        expect(html.length).toBeGreaterThan(800);

        const mdRes = await fetch(`${srv.baseUrl}${path}`, {
          headers: { Accept: "text/markdown" },
        });
        expect(mdRes.status).toBe(200);
        expect(mdRes.headers.get("content-type")).toContain("text/markdown");
        expect(mdRes.headers.get("vary")).toContain("Accept");
      }

      const notFoundMd = await fetch(`${srv.baseUrl}/__probe-does-not-exist`, {
        headers: { Accept: "text/markdown" },
      });
      expect(notFoundMd.status).toBe(404);
      expect(notFoundMd.headers.get("content-type")).toContain("text/markdown");
      expect(notFoundMd.headers.get("vary")).toContain("Accept");
      const notFoundText = await notFoundMd.text();
      expect(notFoundText.length).toBeGreaterThan(80);
      expect(notFoundText).toContain("/llms.txt");
    } finally {
      await srv.close();
    }
  });
});
