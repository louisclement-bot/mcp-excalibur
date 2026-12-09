import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import type { Express, Request, Response } from "express";
import type { ExcaliburConfig, HttpServerConfig } from "../config.js";

interface StatelessDcrPayload {
  clientName: string;
  redirectUris: string[];
  iat: number;
}

interface AuthCodePayload {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  scope: string;
  tenantConfig: ExcaliburConfig;
  exp: number;
}

interface RefreshTokenPayload {
  clientId: string;
  scope: string;
  tenantConfig: ExcaliburConfig;
  exp: number;
}

export interface VerifiedAccessToken {
  claims: Record<string, unknown>;
  tenantConfig: ExcaliburConfig;
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf-8") : input;
  return buf.toString("base64url");
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function parseFormBool(value: unknown, defaultValue = false): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value !== "string") return defaultValue;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return defaultValue;
  return ["1", "true", "yes", "on"].includes(normalized);
}

function firstHeaderValue(value: string | string[] | undefined): string | undefined {
  if (!value) return undefined;
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.split(",")[0]?.trim() || undefined;
}

/**
 * Resolves the public origin URL for the current request.
 * Uses `httpConfig.publicUrl` when explicitly configured, or derives it dynamically
 * from reverse-proxy headers (`x-forwarded-proto` / `x-forwarded-host`) when set to `"auto"` or empty.
 */
export function resolvePublicUrl(
  req: Request,
  httpConfig: Pick<HttpServerConfig, "publicUrl" | "port">
): string {
  const configured = httpConfig.publicUrl?.trim();
  if (configured && configured.toLowerCase() !== "auto") {
    return configured.replace(/\/+$/, "");
  }
  const proto = firstHeaderValue(req.headers["x-forwarded-proto"]) || req.protocol || "https";
  const host =
    firstHeaderValue(req.headers["x-forwarded-host"]) ||
    req.get("host") ||
    `127.0.0.1:${httpConfig.port}`;
  return `${proto}://${host}`.replace(/\/+$/, "");
}

export class McpOAuthProvider {
  private readonly config: HttpServerConfig;
  private readonly encryptionKey: Buffer;

  constructor(config: HttpServerConfig) {
    this.config = config;
    const secretMaterial = config.credentialSecret || config.oauthSigningSecret;
    this.encryptionKey = createHash("sha256").update(secretMaterial).digest();
  }

  private encryptJson(data: unknown): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.encryptionKey, iv);
    const plaintext = Buffer.from(JSON.stringify(data), "utf-8");
    const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
  }

  private decryptJson<T>(token: string): T | null {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    try {
      const iv = Buffer.from(parts[0], "base64url");
      const tag = Buffer.from(parts[1], "base64url");
      const ciphertext = Buffer.from(parts[2], "base64url");
      if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) {
        return null;
      }
      const decipher = createDecipheriv("aes-256-gcm", this.encryptionKey, iv);
      decipher.setAuthTag(tag);
      const plaintext = Buffer.concat([
        decipher.update(ciphertext),
        decipher.final(),
      ]).toString("utf-8");
      return JSON.parse(plaintext) as T;
    } catch {
      return null;
    }
  }

  private encodeStatelessClientId(clientName: string, redirectUris: string[]): string {
    const payload: StatelessDcrPayload = {
      clientName,
      redirectUris,
      iat: Math.floor(Date.now() / 1000),
    };
    const payloadB64 = base64UrlEncode(JSON.stringify(payload));
    const sig = createHmac("sha256", this.config.oauthSigningSecret)
      .update(`dcr.${payloadB64}`)
      .digest("base64url");
    return `dcr.${payloadB64}.${sig}`;
  }

  private decodeStatelessClientId(clientId: string): StatelessDcrPayload | null {
    if (!clientId.startsWith("dcr.")) return null;
    const parts = clientId.split(".");
    if (parts.length !== 3) return null;
    const [, payloadB64, sig] = parts;
    const expectedSig = createHmac("sha256", this.config.oauthSigningSecret)
      .update(`dcr.${payloadB64}`)
      .digest("base64url");
    if (!safeEqualStrings(sig, expectedSig)) return null;
    try {
      const parsed = JSON.parse(
        Buffer.from(payloadB64, "base64url").toString("utf-8")
      ) as StatelessDcrPayload;
      if (!Array.isArray(parsed.redirectUris)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  private signJwt(payload: Record<string, unknown>): string {
    const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const body = base64UrlEncode(JSON.stringify(payload));
    const signingInput = `${header}.${body}`;
    const sig = createHmac("sha256", this.config.oauthSigningSecret)
      .update(signingInput)
      .digest("base64url");
    return `${signingInput}.${sig}`;
  }

  verifyAccessToken(
    token: string,
    expectedPublicUrl?: string
  ): VerifiedAccessToken | null {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [headerB64, bodyB64, sigB64] = parts;
    const expectedSig = createHmac("sha256", this.config.oauthSigningSecret)
      .update(`${headerB64}.${bodyB64}`)
      .digest("base64url");
    if (!safeEqualStrings(sigB64, expectedSig)) return null;

    try {
      const payload = JSON.parse(
        Buffer.from(bodyB64, "base64url").toString("utf-8")
      ) as Record<string, unknown>;
      const now = Math.floor(Date.now() / 1000);
      if (typeof payload.exp !== "number" || payload.exp < now) return null;

      const resolvedExpectedIss =
        expectedPublicUrl ??
        (this.config.publicUrl && this.config.publicUrl.toLowerCase() !== "auto"
          ? this.config.publicUrl.replace(/\/+$/, "")
          : undefined);
      if (resolvedExpectedIss) {
        if (payload.iss !== resolvedExpectedIss) return null;
      } else if (typeof payload.iss !== "string" || !payload.iss) {
        return null;
      }

      if (typeof payload.enc_cfg !== "string" || !payload.enc_cfg) return null;
      const tenantConfig = this.decryptJson<ExcaliburConfig>(payload.enc_cfg);
      if (!tenantConfig || typeof tenantConfig.mockMode !== "boolean") {
        return null;
      }

      return { claims: payload, tenantConfig };
    } catch {
      return null;
    }
  }

  private issueTokens(
    clientId: string,
    scope: string,
    tenantConfig: ExcaliburConfig,
    publicUrl: string
  ) {
    const now = Math.floor(Date.now() / 1000);
    const expiresIn = 3600;
    const encCfg = this.encryptJson(tenantConfig);

    const accessToken = this.signJwt({
      iss: publicUrl,
      sub: "excalibur-mcp-user",
      aud: `${publicUrl}/mcp`,
      client_id: clientId,
      scope,
      enc_cfg: encCfg,
      iat: now,
      exp: now + expiresIn,
      jti: randomUUID(),
    });

    const refreshPayload: RefreshTokenPayload = {
      clientId,
      scope,
      tenantConfig,
      exp: Date.now() + 30 * 24 * 3600 * 1000,
    };
    const refreshToken = `rt.${this.encryptJson(refreshPayload)}`;

    return {
      access_token: accessToken,
      token_type: "Bearer",
      expires_in: expiresIn,
      refresh_token: refreshToken,
      scope,
    };
  }

  mountRoutes(app: Express): void {
    app.get("/.well-known/oauth-protected-resource", (req, res) => {
      const publicUrl = resolvePublicUrl(req, this.config);
      res.json({
        resource: publicUrl,
        authorization_servers: [publicUrl],
        bearer_methods_supported: ["header"],
        scopes_supported: ["excalibur:read", "excalibur:write"],
      });
    });

    app.get("/.well-known/oauth-protected-resource/mcp", (req, res) => {
      const publicUrl = resolvePublicUrl(req, this.config);
      res.json({
        resource: `${publicUrl}/mcp`,
        authorization_servers: [publicUrl],
        bearer_methods_supported: ["header"],
        scopes_supported: ["excalibur:read", "excalibur:write"],
      });
    });

    app.get("/.well-known/oauth-authorization-server", (req, res) => {
      const publicUrl = resolvePublicUrl(req, this.config);
      let hostname = "mcp-excalibur.vercel.app";
      try {
        hostname = new URL(publicUrl).hostname.replace(/^www\./i, "");
      } catch {
        // ignore fallback
      }
      res.json({
        issuer: publicUrl,
        authorization_endpoint: `${publicUrl}/oauth/authorize`,
        token_endpoint: `${publicUrl}/oauth/token`,
        revocation_endpoint: `${publicUrl}/oauth/revoke`,
        registration_endpoint: `${publicUrl}/oauth/register`,
        response_types_supported: ["code"],
        grant_types_supported: ["authorization_code", "refresh_token"],
        token_endpoint_auth_methods_supported: ["none", "client_secret_post"],
        code_challenge_methods_supported: ["S256"],
        scopes_supported: ["excalibur:read", "excalibur:write"],
        poppy_domains: [hostname],
        agent_auth: {
          skill: `${publicUrl}/auth.md`,
          register_uri: `${publicUrl}/oauth/register`,
          claim_uri: `${publicUrl}/oauth/authorize`,
          identity_types_supported: ["anonymous"],
          anonymous: {
            credential_types_supported: ["oauth2_dcr_pkce"],
            claim_uri: `${publicUrl}/oauth/authorize`,
          },
        },
      });
    });

    // RFC 7591 Stateless Dynamic Client Registration
    app.post("/oauth/register", (req, res) => {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const redirectUris = Array.isArray(body.redirect_uris)
        ? body.redirect_uris.filter((u): u is string => typeof u === "string" && u.trim().length > 0)
        : [];
      if (redirectUris.length === 0) {
        res.status(400).json({
          error: "invalid_client_metadata",
          error_description: "redirect_uris is required.",
        });
        return;
      }

      const clientName =
        typeof body.client_name === "string" && body.client_name.trim()
          ? body.client_name.trim()
          : "MCP Client";

      const clientId = this.encodeStatelessClientId(clientName, redirectUris);

      res.status(201).json({
        client_id: clientId,
        client_name: clientName,
        redirect_uris: redirectUris,
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
      });
    });

    app.get("/oauth/authorize", (req, res) => {
      const publicUrl = resolvePublicUrl(req, this.config);
      const clientId = String(req.query.client_id ?? "");
      const redirectUri = String(req.query.redirect_uri ?? "");
      const responseType = String(req.query.response_type ?? "");
      const codeChallenge = String(req.query.code_challenge ?? "");
      const codeChallengeMethod = String(req.query.code_challenge_method ?? "");
      const state = String(req.query.state ?? "");
      const scope = String(req.query.scope ?? "excalibur:read excalibur:write");

      if (responseType !== "code" || !clientId || !redirectUri) {
        res.status(400).send("Paramètres OAuth invalides (response_type, client_id, redirect_uri requis).");
        return;
      }
      if (codeChallengeMethod !== "S256" || !codeChallenge) {
        res.status(400).send("PKCE S256 obligatoire (code_challenge et code_challenge_method=S256).");
        return;
      }

      let clientLabel = clientId;
      if (clientId.startsWith("dcr.")) {
        const registered = this.decodeStatelessClientId(clientId);
        if (!registered) {
          res.status(400).send("client_id DCR invalide ou signature incorrecte.");
          return;
        }
        if (!registered.redirectUris.includes(redirectUri)) {
          res.status(400).send("redirect_uri non autorisée pour ce client.");
          return;
        }
        clientLabel = registered.clientName;
      }

      const requiresPassword = Boolean(this.config.oauthAccessPassword);
      const passwordBlock = requiresPassword
        ? `<div class="field">
            <label for="password">Mot de passe d'accès MCP</label>
            <input id="password" name="password" type="password" required autocomplete="current-password">
          </div>`
        : "";

      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(`<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Connecter Excalibur à ChatGPT, Claude, Gemini ou Copilot · Webotit.ai</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #05070C;
      --card: #0B101B;
      --surface: #070B14;
      --ink: #F5F7FA;
      --muted: #A3B3CA;
      --border: rgba(226, 232, 240, 0.12);
      --primary: #38BDF8;
      --primary-hover: #22D3EE;
      --gold: #F59E0B;
      --green-bg: rgba(16, 185, 129, 0.12);
      --green-fg: #6EE7B7;
    }
    * { box-sizing: border-box; }
    body {
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.12) 0%, transparent 50%), var(--bg);
      color: var(--ink);
      margin: 0;
      padding: 24px 16px;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 30px;
      width: 100%;
      max-width: 560px;
      box-shadow: 0 24px 56px rgba(0, 0, 0, 0.55);
    }
    .brand {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 16px;
      font-size: 14px;
      color: var(--muted);
    }
    .brand-title {
      font-family: 'Space Grotesk', sans-serif;
      font-weight: 700;
      font-size: 16px;
      color: var(--ink);
    }
    .brand-by {
      color: var(--gold);
      font-weight: 600;
      font-size: 13px;
    }
    h1 {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 22px;
      line-height: 1.25;
      letter-spacing: -0.02em;
      margin: 0 0 8px;
      color: var(--ink);
    }
    .subtitle { color: var(--muted); font-size: 14px; line-height: 1.55; margin: 0 0 20px; }
    .subtitle code { color: var(--primary); }
    .mode-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 16px;
    }
    .mode-option {
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px;
      cursor: pointer;
      display: block;
      background: var(--surface);
      transition: border-color 160ms ease, background-color 160ms ease;
    }
    .mode-option.active {
      border-color: var(--primary);
      background: rgba(56, 189, 248, 0.10);
    }
    .mode-option input { margin-right: 6px; accent-color: var(--primary); }
    .mode-title { font-weight: 700; font-size: 14px; display: block; margin-bottom: 4px; color: var(--ink); }
    .mode-desc { font-size: 12.5px; color: var(--muted); line-height: 1.4; }
    .panel {
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px;
      background: var(--surface);
      margin-bottom: 16px;
    }
    .hidden { display: none; }
    .field { margin-bottom: 12px; }
    .field:last-child { margin-bottom: 0; }
    label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; color: var(--ink); }
    input[type="text"], input[type="url"], input[type="password"], select {
      width: 100%;
      padding: 10px 12px;
      border-radius: 9px;
      border: 1px solid rgba(226, 232, 240, 0.16);
      background: #05070C;
      color: var(--ink);
      font-size: 14px;
    }
    input:focus {
      outline: 2px solid var(--primary);
      outline-offset: 1px;
    }
    .row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .checkbox-row {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      font-size: 13px;
      color: var(--muted);
      margin-top: 10px;
    }
    .checkbox-row input { margin-top: 3px; accent-color: var(--primary); }
    .security-box {
      background: var(--green-bg);
      color: var(--green-fg);
      border: 1px solid rgba(16, 185, 129, 0.35);
      border-radius: 10px;
      padding: 12px 14px;
      font-size: 13px;
      line-height: 1.45;
      margin-bottom: 18px;
    }
    button[type="submit"] {
      width: 100%;
      padding: 13px 18px;
      border: 0;
      border-radius: 10px;
      background: var(--primary);
      color: #05070C;
      font-family: 'Space Grotesk', sans-serif;
      font-weight: 700;
      font-size: 15px;
      cursor: pointer;
      transition: background-color 160ms ease;
    }
    button[type="submit"]:hover { background: var(--primary-hover); }
    .hint { font-size: 12px; color: var(--muted); margin-top: 4px; }
    details summary { cursor: pointer; font-size: 13px; font-weight: 600; color: var(--primary); margin-top: 10px; }
    .btn-secondary {
      width: 100%;
      margin-top: 12px;
      padding: 10px 14px;
      border-radius: 9px;
      border: 1px solid rgba(56, 189, 248, 0.4);
      background: rgba(56, 189, 248, 0.12);
      color: var(--primary);
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 600;
      font-size: 13.5px;
      cursor: pointer;
      transition: background-color 160ms ease, border-color 160ms ease;
    }
    .btn-secondary:hover { background: rgba(56, 189, 248, 0.2); border-color: var(--primary); }
    .btn-secondary:disabled { opacity: 0.6; cursor: wait; }
    .btn-ghost {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-top: 8px;
      padding: 8px 12px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: #05070C;
      color: var(--ink);
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 600;
      font-size: 12.5px;
      cursor: pointer;
      transition: border-color 160ms ease, background-color 160ms ease;
    }
    .btn-ghost:hover { border-color: var(--primary); background: #0B101B; }
    .test-status {
      margin-top: 10px;
      padding: 11px 13px;
      border-radius: 9px;
      font-size: 12.5px;
      line-height: 1.45;
    }
    .test-status.ok {
      background: var(--green-bg);
      color: var(--green-fg);
      border: 1px solid rgba(16, 185, 129, 0.35);
    }
    .test-status.err {
      background: rgba(244, 63, 94, 0.12);
      color: #FDA4AF;
      border: 1px solid rgba(244, 63, 94, 0.35);
    }
    .guide-box {
      margin-top: 12px;
      padding-top: 8px;
      border-top: 1px solid var(--border);
    }
    .guide-content {
      margin-top: 10px;
      font-size: 12.5px;
      line-height: 1.5;
      color: var(--muted);
    }
    .guide-content code {
      color: var(--primary);
      word-break: break-word;
    }
    .guide-link {
      display: inline-block;
      margin-top: 8px;
      color: var(--gold);
      font-weight: 600;
      text-decoration: none;
    }
    .guide-link:hover { text-decoration: underline; }
    @media (max-width: 560px) {
      .mode-grid, .row-2 { grid-template-columns: 1fr; }
      .card { padding: 22px 18px; }
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="brand">
      <span class="brand-title">Excalibur MCP</span>
      <span class="brand-by">Propulsé par Webotit.ai</span>
    </div>
    <h1>Connecter Excalibur à ChatGPT, Claude, Gemini ou Copilot</h1>
    <p class="subtitle">
      L'application <strong>${escapeHtml(clientLabel)}</strong> demande l'accès aux outils Excalibur
      (<code>${escapeHtml(scope)}</code>). Choisissez votre mode de connexion :
    </p>

    <form method="POST" action="${escapeHtml(publicUrl)}/oauth/authorize" id="oauthForm">
      <input type="hidden" name="client_id" value="${escapeHtml(clientId)}">
      <input type="hidden" name="redirect_uri" value="${escapeHtml(redirectUri)}">
      <input type="hidden" name="code_challenge" value="${escapeHtml(codeChallenge)}">
      <input type="hidden" name="code_challenge_method" value="${escapeHtml(codeChallengeMethod)}">
      <input type="hidden" name="state" value="${escapeHtml(state)}">
      <input type="hidden" name="scope" value="${escapeHtml(scope)}">

      <div class="mode-grid">
        <label class="mode-option active" id="optDemo">
          <span class="mode-title"><input type="radio" name="mode" value="demo" checked> Mode Démo immédiat</span>
          <span class="mode-desc">Sans identifiants. Portefeuille fictif complet (assurés, contrats, sinistres, GED).</span>
        </label>
        <label class="mode-option" id="optLive">
          <span class="mode-title"><input type="radio" name="mode" value="live"> Mon cabinet Excalibur</span>
          <span class="mode-desc">Connectez vos propres Webservices Excalibur en quelques secondes.</span>
        </label>
      </div>

      <div id="demoPanel" class="panel">
        <div style="font-size:13px;color:#A3B3CA;line-height:1.5;">
          <strong style="color:#F5F7FA;">Prêt en 1 clic :</strong> testez immédiatement votre assistant sur des données fictives réalistes de courtage (<em>CABINET HORIZON COURTAGE SAS</em>, <em>ATELIER VAL DE SEINE SARL</em>, quittances impayées, sinistres).
        </div>
        <label class="checkbox-row">
          <input type="checkbox" id="demoReadOnlyToggle">
          <span>Limiter la démo à la lecture seule (décoché = création/mise à jour autorisées sur les données fictives)</span>
        </label>
      </div>

      <div id="livePanel" class="panel hidden">
        <div class="field">
          <label for="excaliburBaseUrl">URL des webservices Excalibur</label>
          <input id="excaliburBaseUrl" name="excaliburBaseUrl" type="url" placeholder="https://moncabinet.excalibur-cloud.fr/excalibur/ws">
        </div>
        <div class="field">
          <label for="excaliburApiKey">Clé API Excalibur</label>
          <input id="excaliburApiKey" name="excaliburApiKey" type="password" autocomplete="off" placeholder="Clé configurée dans WEBSERVICE.EXCALIBUR.APIKEY">
        </div>
        <div class="row-2">
          <div class="field">
            <label for="excaliburIdCloud">IDCloud (5 car.)</label>
            <input id="excaliburIdCloud" name="excaliburIdCloud" type="text" maxlength="16" placeholder="EXAMP">
          </div>
          <div class="field">
            <label for="excaliburEntite">Entité / Base Excalibur</label>
            <input id="excaliburEntite" name="excaliburEntite" type="text" placeholder="CABINET">
          </div>
        </div>
        <label class="checkbox-row">
          <input type="checkbox" id="excaliburReadOnly" name="excaliburReadOnly" value="true" checked>
          <span><strong style="color:#F5F7FA;">Mode lecture seule (recommandé)</strong> : l'IA consulte vos dossiers sans pouvoir créer ni modifier de données.</span>
        </label>
        <details>
          <summary>Options avancées (header API, mode d'appel)</summary>
          <div class="row-2" style="margin-top:10px;">
            <div class="field">
              <label for="excaliburApiKeyHeader">Header clé API</label>
              <input id="excaliburApiKeyHeader" name="excaliburApiKeyHeader" type="text" value="X-API-Key">
            </div>
            <div class="field">
              <label for="excaliburApiKeyPrefix">Préfixe éventuel</label>
              <input id="excaliburApiKeyPrefix" name="excaliburApiKeyPrefix" type="text" placeholder="ex: Bearer ">
            </div>
          </div>
        </details>
        <button type="button" id="btnTestConnection" class="btn-secondary">Tester mes accès Excalibur</button>
        <div id="testResult" class="test-status hidden" role="status" aria-live="polite"></div>
        <details class="guide-box">
          <summary>Où trouver mes 4 accès dans Excalibur ?</summary>
          <div class="guide-content">
            <p style="margin:0 0 8px;">
              Dans Excalibur V11, ouvrez : <code>Configuration → Paramétrage global → Global → Paramétrage registre → WEBSERVICE.EXCALIBUR.APIKEY</code>.
            </p>
            <p style="margin:0 0 6px;">
              S'il vous manque l'URL des webservices, l'IDCloud ou le code entité, demandez-les en 1 clic à Net-Consult :
            </p>
            <button type="button" id="btnCopyNetConsultEmail" class="btn-ghost">Copier l'email à envoyer à Net-Consult</button>
            <div>
              <a class="guide-link" href="https://calendly.com/webotit-ai/conseiller-webotit" target="_blank" rel="noopener noreferrer">Besoin d'un coup de main ? Réserver 30 min avec Webotit.ai</a>
            </div>
          </div>
        </details>
      </div>

      ${passwordBlock}

      <div class="security-box">
        <strong>Zéro stockage :</strong> vos identifiants Excalibur ne sont jamais enregistrés en base de données ; ils sont chiffrés (AES-256-GCM) uniquement dans votre jeton de session OAuth.
      </div>

      <button type="submit">Autoriser et connecter Excalibur</button>
    </form>
  </div>

  <script>
    (function () {
      var radios = document.querySelectorAll('input[name="mode"]');
      var demoPanel = document.getElementById('demoPanel');
      var livePanel = document.getElementById('livePanel');
      var optDemo = document.getElementById('optDemo');
      var optLive = document.getElementById('optLive');
      var baseUrl = document.getElementById('excaliburBaseUrl');
      var idCloud = document.getElementById('excaliburIdCloud');
      var entite = document.getElementById('excaliburEntite');
      var liveRo = document.getElementById('excaliburReadOnly');
      var demoRo = document.getElementById('demoReadOnlyToggle');

      function syncMode() {
        var mode = document.querySelector('input[name="mode"]:checked').value;
        var isLive = mode === 'live';
        demoPanel.classList.toggle('hidden', isLive);
        livePanel.classList.toggle('hidden', !isLive);
        optDemo.classList.toggle('active', !isLive);
        optLive.classList.toggle('active', isLive);
        baseUrl.required = isLive;
        idCloud.required = isLive;
        entite.required = isLive;
        if (!isLive) {
          liveRo.name = '';
          demoRo.name = 'excaliburReadOnly';
          demoRo.value = 'true';
        } else {
          demoRo.name = '';
          liveRo.name = 'excaliburReadOnly';
        }
      }

      radios.forEach(function (r) { r.addEventListener('change', syncMode); });
      syncMode();

      var btnTest = document.getElementById('btnTestConnection');
      var testResult = document.getElementById('testResult');
      var apiKeyInput = document.getElementById('excaliburApiKey');
      var headerInput = document.getElementById('excaliburApiKeyHeader');
      var prefixInput = document.getElementById('excaliburApiKeyPrefix');
      var testEndpoint = ${JSON.stringify(`${publicUrl}/api/test-connection`).replaceAll("<", "\\u003c")};

      if (btnTest && testResult) {
        btnTest.addEventListener('click', function () {
          btnTest.disabled = true;
          btnTest.textContent = 'Test en cours...';
          testResult.className = 'test-status hidden';
          testResult.textContent = '';

          fetch(testEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              baseUrl: baseUrl.value,
              apiKey: apiKeyInput.value,
              idCloud: idCloud.value,
              entite: entite.value,
              apiKeyHeader: headerInput.value || 'auto',
              apiKeyPrefix: prefixInput.value || ''
            })
          })
            .then(function (r) { return r.json(); })
            .then(function (data) {
              testResult.classList.remove('hidden');
              if (data && data.ok) {
                testResult.className = 'test-status ok';
                testResult.textContent =
                  'Connexion validée (' + data.webservicesCount + ' webservices détectés, ' +
                  data.latencyMs + ' ms, header ' + data.detectedHeader + ').';
                if (data.detectedBaseUrl) baseUrl.value = data.detectedBaseUrl;
                if (data.detectedHeader) headerInput.value = data.detectedHeader;
                if (typeof data.detectedPrefix === 'string') prefixInput.value = data.detectedPrefix;
              } else {
                testResult.className = 'test-status err';
                var title = (data && data.title) ? data.title : 'Connexion impossible';
                var msg = (data && data.message) ? data.message : 'Vérifiez vos paramètres Excalibur.';
                var sug = (data && data.suggestion) ? ' ' + data.suggestion : '';
                testResult.textContent = title + ' : ' + msg + sug;
              }
            })
            .catch(function () {
              testResult.className = 'test-status err';
              testResult.textContent = 'Erreur réseau lors du test de connexion.';
            })
            .finally(function () {
              btnTest.disabled = false;
              btnTest.textContent = 'Tester mes accès Excalibur';
            });
        });
      }

      var btnCopyEmail = document.getElementById('btnCopyNetConsultEmail');
      if (btnCopyEmail) {
        var netConsultEmail = ${JSON.stringify(
          [
            "Objet : Activation des Webservices Standards Excalibur pour notre cabinet",
            "",
            "Bonjour,",
            "",
            "Nous souhaitons connecter notre environnement Excalibur à notre assistant IA via le protocole standard MCP (Webservices Excalibur).",
            "Pourriez-vous nous communiquer ou confirmer les 4 paramètres suivants pour notre cabinet :",
            "1. L'URL HTTPS de base des webservices Excalibur (ex : https://.../excalibur/ws)",
            "2. Notre IDCloud (5 caractères)",
            "3. Le code Entité / base de données cible",
            "4. La clé API configurée dans le registre WEBSERVICE.EXCALIBUR.APIKEY (ainsi que le nom du header HTTP attendu, ex : X-API-Key)",
            "",
            "Merci beaucoup pour votre aide.",
          ].join("\n")
        ).replaceAll("<", "\\u003c")};

        btnCopyEmail.addEventListener('click', function () {
          var original = btnCopyEmail.textContent;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(netConsultEmail).then(function () {
              btnCopyEmail.textContent = 'Email copié ✓';
              setTimeout(function () { btnCopyEmail.textContent = original; }, 2200);
            });
          } else {
            var ta = document.createElement('textarea');
            ta.value = netConsultEmail;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            btnCopyEmail.textContent = 'Email copié ✓';
            setTimeout(function () { btnCopyEmail.textContent = original; }, 2200);
          }
        });
      }
    })();
  </script>
</body>
</html>`);
    });

    app.post("/oauth/authorize", (req, res) => {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const clientId = String(body.client_id ?? "");
      const redirectUri = String(body.redirect_uri ?? "");
      const codeChallenge = String(body.code_challenge ?? "");
      const codeChallengeMethod = String(body.code_challenge_method ?? "");
      const state = String(body.state ?? "");
      const scope = String(body.scope ?? "excalibur:read excalibur:write");
      const password = String(body.password ?? "");
      const mode = String(body.mode ?? "demo").trim().toLowerCase();

      if (!clientId || !redirectUri || codeChallengeMethod !== "S256" || !codeChallenge) {
        res.status(400).json({ error: "invalid_request" });
        return;
      }

      if (clientId.startsWith("dcr.")) {
        const registered = this.decodeStatelessClientId(clientId);
        if (!registered) {
          res.status(400).json({ error: "invalid_client" });
          return;
        }
        if (!registered.redirectUris.includes(redirectUri)) {
          res.status(400).json({ error: "invalid_redirect_uri" });
          return;
        }
      }

      const expectedPassword = this.config.oauthAccessPassword;
      if (expectedPassword && !safeEqualStrings(password, expectedPassword)) {
        res.status(403).send("Mot de passe invalide.");
        return;
      }

      let tenantConfig: ExcaliburConfig;
      if (mode === "demo") {
        tenantConfig = {
          mockMode: true,
          baseUrl: "https://mock.excalibur-cloud.fr/excalibur/ws",
          apiKeyHeader: "X-API-Key",
          apiKeyPrefix: "",
          idCloud: "DEMO1",
          entite: "DEMO",
          callMode: "endpoint",
          readOnly: parseFormBool(body.excaliburReadOnly, false),
          timeoutMs: 30000,
        };
      } else if (mode === "live") {
        const baseUrl = String(body.excaliburBaseUrl ?? "").trim().replace(/\/+$/, "");
        const idCloud = String(body.excaliburIdCloud ?? "").trim();
        const entite = String(body.excaliburEntite ?? "").trim();
        const apiKey = String(body.excaliburApiKey ?? "").trim() || undefined;
        const apiKeyHeader = String(body.excaliburApiKeyHeader ?? "").trim() || "X-API-Key";
        const apiKeyPrefix = String(body.excaliburApiKeyPrefix ?? "");
        const callMode =
          String(body.excaliburCallMode ?? "").trim().toLowerCase() === "parameter"
            ? "parameter"
            : "endpoint";

        if (!baseUrl || !/^https?:\/\//i.test(baseUrl) || !idCloud || !entite) {
          res.status(400).json({
            error: "invalid_request",
            error_description:
              "En mode cabinet Excalibur, excaliburBaseUrl (http/https), excaliburIdCloud et excaliburEntite sont requis.",
          });
          return;
        }

        tenantConfig = {
          mockMode: false,
          baseUrl,
          apiKey,
          apiKeyHeader,
          apiKeyPrefix,
          idCloud,
          entite,
          callMode,
          readOnly: parseFormBool(body.excaliburReadOnly, false),
          timeoutMs: 30000,
        };
      } else {
        res.status(400).json({
          error: "invalid_request",
          error_description: "Mode OAuth inconnu (attendu: demo ou live).",
        });
        return;
      }

      const authCodePayload: AuthCodePayload = {
        clientId,
        redirectUri,
        codeChallenge,
        scope,
        tenantConfig,
        exp: Date.now() + 5 * 60 * 1000,
      };
      const code = `ac.${this.encryptJson(authCodePayload)}`;

      const target = new URL(redirectUri);
      target.searchParams.set("code", code);
      if (state) target.searchParams.set("state", state);

      res.redirect(302, target.toString());
    });

    app.post("/oauth/token", (req, res) => {
      const publicUrl = resolvePublicUrl(req, this.config);
      const body = (req.body ?? {}) as Record<string, unknown>;
      const grantType = String(body.grant_type ?? "");

      if (grantType === "authorization_code") {
        const rawCode = String(body.code ?? "");
        const redirectUri = String(body.redirect_uri ?? "");
        const clientId = String(body.client_id ?? "");
        const codeVerifier = String(body.code_verifier ?? "");

        const encryptedPart = rawCode.startsWith("ac.") ? rawCode.slice(3) : "";
        const record = encryptedPart
          ? this.decryptJson<AuthCodePayload>(encryptedPart)
          : null;

        if (!record || record.exp < Date.now()) {
          res.status(400).json({ error: "invalid_grant", error_description: "Code invalide ou expiré." });
          return;
        }
        if (record.clientId !== clientId || record.redirectUri !== redirectUri) {
          res.status(400).json({ error: "invalid_grant", error_description: "client_id ou redirect_uri incorrect." });
          return;
        }

        const computedChallenge = createHash("sha256")
          .update(codeVerifier)
          .digest("base64url");
        if (!safeEqualStrings(computedChallenge, record.codeChallenge)) {
          res.status(400).json({ error: "invalid_grant", error_description: "Échec vérification PKCE." });
          return;
        }

        res.json(
          this.issueTokens(record.clientId, record.scope, record.tenantConfig, publicUrl)
        );
        return;
      }

      if (grantType === "refresh_token") {
        const rawRefreshToken = String(body.refresh_token ?? "");
        const encryptedPart = rawRefreshToken.startsWith("rt.")
          ? rawRefreshToken.slice(3)
          : "";
        const record = encryptedPart
          ? this.decryptJson<RefreshTokenPayload>(encryptedPart)
          : null;

        if (!record || record.exp < Date.now()) {
          res.status(400).json({ error: "invalid_grant", error_description: "Refresh token invalide ou expiré." });
          return;
        }
        const clientId = body.client_id ? String(body.client_id) : "";
        if (clientId && clientId !== record.clientId) {
          res.status(400).json({ error: "invalid_grant", error_description: "client_id incorrect." });
          return;
        }

        res.json(
          this.issueTokens(record.clientId, record.scope, record.tenantConfig, publicUrl)
        );
        return;
      }

      res.status(400).json({ error: "unsupported_grant_type" });
    });

    // RFC 7009 stateless token revocation acknowledgement
    app.post("/oauth/revoke", (_req, res) => {
      res.status(200).json({ revoked: true });
    });
  }
}
