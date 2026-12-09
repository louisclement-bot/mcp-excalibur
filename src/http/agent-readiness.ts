import {
  createHash,
  createPrivateKey,
  createPublicKey,
} from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import type { Express, Request, Response } from "express";
import type { HttpServerConfig } from "../config.js";
import type { ExcaliburClient } from "../excalibur/client.js";
import { resolvePublicUrl } from "./oauth.js";

const MODULE_DIR = dirname(fileURLToPath(import.meta.url));
const GITHUB_URL = "https://github.com/louisclement-bot/mcp-excalibur";
const WEBOTIT_URL = "https://www.webotit.ai";
const CALENDLY_URL = "https://calendly.com/webotit-ai/conseiller-webotit";
const CONTACT_EMAIL = "louis-clement@webotit.ai";
const LAST_MOD = "2026-12-08";

export interface PublishedSkill {
  name: string;
  description: string;
  content: string;
  digest: string;
  tags: string[];
}

interface SearchDocEntry {
  title: string;
  url: string;
  summary: string;
  keywords: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getHostname(publicUrl: string): string {
  try {
    return new URL(publicUrl).hostname.replace(/^www\./i, "");
  } catch {
    return "mcp-excalibur.vercel.app";
  }
}

/**
 * Parses `Accept` header strictly so browsers / wildcard Accept headers receive HTML
 * and Markdown is returned only when `text/markdown` is explicitly requested
 * with quality > 0 and >= explicit `text/html`.
 */
export function wantsMarkdown(req: Request): boolean {
  const accept = String(req.headers.accept ?? "").trim();
  if (!accept) return false;

  let markdownQ = -1;
  let htmlQ = -1;

  for (const part of accept.split(",")) {
    const segments = part.trim().split(";").map((s) => s.trim());
    const mime = (segments[0] ?? "").toLowerCase();
    if (!mime) continue;

    let q = 1;
    for (let i = 1; i < segments.length; i++) {
      const m = /^q=([0-9.]+)$/i.exec(segments[i]!);
      if (m) {
        const parsed = Number(m[1]);
        if (Number.isFinite(parsed)) {
          q = parsed;
        }
      }
    }

    if (mime === "text/markdown" || mime === "text/x-markdown") {
      markdownQ = Math.max(markdownQ, q);
    } else if (mime === "text/html" || mime === "application/xhtml+xml") {
      htmlQ = Math.max(htmlQ, q);
    }
  }

  if (markdownQ <= 0) return false;
  if (htmlQ > markdownQ) return false;
  return true;
}

export function sendMarkdown(res: Response, markdown: string, status = 200): void {
  const tokens = Math.max(1, Math.ceil(markdown.length / 4));
  res
    .status(status)
    .setHeader("Content-Type", "text/markdown; charset=utf-8")
    .setHeader("x-markdown-tokens", String(tokens))
    .vary("Accept")
    .send(markdown);
}

/**
 * Builds the RFC 8288 `Link` header value exposed on `GET /`.
 */
export function buildHomepageLinkHeader(publicUrl: string): string {
  const _origin = publicUrl.replace(/\/+$/, "");
  return [
    "</.well-known/api-catalog>; rel=\"api-catalog\"",
    "</.well-known/mcp/server-card.json>; rel=\"service-desc\"; type=\"application/json\"",
    "</openapi.json>; rel=\"service-desc\"; type=\"application/openapi+json\"",
    "</docs>; rel=\"service-doc\"; type=\"text/html\"",
    "</llms.txt>; rel=\"describedby\"; type=\"text/markdown\"",
    "</.well-known/agent-skills/index.json>; rel=\"describedby\"; type=\"application/json\"",
  ].join(", ");
}

/**
 * Builds clean Markdown representation of the homepage when `Accept: text/markdown` is sent.
 */
export function renderHomepageMarkdown(
  publicUrl: string,
  githubUrl: string = GITHUB_URL
): string {
  const base = publicUrl.replace(/\/+$/, "");
  return `---
title: Excalibur MCP par Webotit.ai — Connectez Excalibur à ChatGPT, Claude, Gemini et Copilot
description: Serveur MCP Open Source pour les Webservices standards Excalibur (Net-Consult International) : dossiers clients 360°, avis d'échéance, quittances impayées, sinistres et GED.
canonical: ${base}/
agent:
  instructions: "Use this search API to find relevant content across this site with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown."
  endpoint: "${base}/.well-known/search?q={query}"
  method: "GET"
  documentation: "https://developers.cloudflare.com/ai-search/how-to/search-for-agents/"
---

# Excalibur MCP par Webotit.ai

> Connectez votre logiciel de courtage **Excalibur (Net-Consult International)** à **ChatGPT**, **Claude**, **Gemini** et **Microsoft Copilot** en un copier-coller — gratuit, open source (MIT) et zéro stockage.

## Endpoints & Découverte Machine

- **Serveur MCP principal (OAuth 2.1 + PKCE S256 + DCR, Zero-Storage AES-256-GCM)** : \`${base}/mcp\`
- **Serveur MCP Démo (sans authentification, données fictives)** : \`${base}/mcp/demo\`
- **Testeur live sans stockage** : \`POST ${base}/api/test-connection\`
- **Documentation API & guides clients** : \`${base}/docs\`
- **Catalogue LLM & consignes agents** : \`${base}/llms.txt\` et \`${base}/llms-full.txt\`
- **Documentation d'authentification agents** : \`${base}/auth.md\`
- **Spécification OpenAPI 3.1** : \`${base}/openapi.json\`
- **API Catalog (RFC 9727)** : \`${base}/.well-known/api-catalog\`
- **MCP Server Card (SEP-1649)** : \`${base}/.well-known/mcp/server-card.json\`
- **A2A Agent Card (v1.0)** : \`${base}/.well-known/agent-card.json\`
- **Agent Skills Discovery** : \`${base}/.well-known/agent-skills/index.json\`
- **Recherche agents** : \`GET ${base}/.well-known/search?q={query}\`

## Quand utiliser Excalibur MCP ?

- Préparer un rendez-vous client en 10 secondes (\`excalibur_get_dossier_client_360\`).
- **Analyser un avis d'échéance et justifier une hausse assureur** (\`excalibur_analyser_avis_echeance\`) : séparation HT vs taxes/CatNat, ratio S/P, mouvements de flotte, avis en GED et délais Châtel / Hamon / RIA.
- Contrôler et relancer les quittances impayées (\`excalibur_get_quittances\`).
- Auditer les pièces manquantes d'un sinistre (\`excalibur_get_sinistres\`, \`excalibur_get_ged_fichiers\`).
- Découvrir l'accompagnement IA **Webotit.ai** pour cabinets de courtage : formations IA finançables OPCO, comparateur de contrats et agents back-office RGPD/ACPR ([Calendly](${CALENDLY_URL})).

## Pages & Sources

- [Documentation API](${base}/docs) | [À propos](${base}/about) | [Contact](${base}/contact) | [Confidentialité & RGPD](${base}/privacy)
- [Dépôt GitHub MIT](${githubUrl}) | [Webotit.ai](${WEBOTIT_URL})
`;
}

function resolveSkillsDir(): string | null {
  const candidates = [
    resolve(process.cwd(), "skills"),
    resolve(MODULE_DIR, "../../skills"),
    resolve(MODULE_DIR, "../skills"),
    resolve(MODULE_DIR, "../../../skills"),
  ];
  for (const dir of candidates) {
    if (existsSync(dir)) return dir;
  }
  return null;
}

function parseFrontmatter(md: string): { name?: string; description?: string } {
  if (!md.startsWith("---\n")) return {};
  const end = md.indexOf("\n---", 4);
  if (end === -1) return {};
  const block = md.slice(4, end);
  const nameMatch = /^name:\s*(.+)$/m.exec(block);
  const descMatch = /^description:\s*(.+)$/m.exec(block);
  return {
    name: nameMatch?.[1]?.trim().replace(/^['"]|['"]$/g, ""),
    description: descMatch?.[1]?.trim().replace(/^['"]|['"]$/g, ""),
  };
}

function inferSkillTags(skillName: string): string[] {
  const tags = ["excalibur", "assurance", "courtage"];
  if (skillName.includes("echeance") || skillName.includes("renouvellement")) {
    tags.push("echeance", "renouvellement", "tarification");
  }
  if (skillName.includes("sinistre")) tags.push("sinistres", "ged");
  if (skillName.includes("quittance") || skillName.includes("impayes")) {
    tags.push("quittances", "impayes");
  }
  if (skillName.includes("onboarding")) tags.push("onboarding", "mcp");
  if (skillName.includes("webotit")) tags.push("webotit", "opco", "formation");
  if (skillName.includes("synthese")) tags.push("client-360");
  return tags;
}

let cachedSkills: PublishedSkill[] | null = null;

/**
 * Loads all published brokerage skills from `skills/<name>/SKILL.md` with exact SHA-256 digests.
 */
export function loadPublishedSkills(): PublishedSkill[] {
  if (cachedSkills) return cachedSkills;
  const dir = resolveSkillsDir();
  if (!dir) return [];

  const out: PublishedSkill[] = [];
  const entries = readdirSync(dir).sort();
  for (const entry of entries) {
    const skillFile = join(dir, entry, "SKILL.md");
    if (!existsSync(skillFile)) continue;
    const content = readFileSync(skillFile, "utf8");
    const meta = parseFrontmatter(content);
    const name = (meta.name || entry).toLowerCase();
    const description =
      meta.description || `Workflow courtage Excalibur : ${name}`;
    const digest = `sha256:${createHash("sha256").update(content, "utf8").digest("hex")}`;
    out.push({
      name,
      description,
      content,
      digest,
      tags: inferSkillTags(name),
    });
  }

  cachedSkills = out;
  return out;
}

let cachedWebBotAuthDir: { keys: Array<Record<string, unknown>> } | null = null;

/**
 * Generates a deterministic Ed25519 public JWK Set for Web Bot Auth
 * (`/.well-known/http-message-signatures-directory`).
 */
export function getWebBotAuthDirectory(secretSeed: string): {
  keys: Array<Record<string, unknown>>;
} {
  if (cachedWebBotAuthDir) return cachedWebBotAuthDir;

  const seed32 = createHash("sha256")
    .update(`mcp-excalibur-web-bot-auth-v1:${secretSeed || "default"}`)
    .digest();
  // PKCS#8 DER prefix for Ed25519 private key (RFC 8410)
  const pkcs8Prefix = Buffer.from("302e020100300506032b657004220420", "hex");
  const privKey = createPrivateKey({
    key: Buffer.concat([pkcs8Prefix, seed32]),
    format: "der",
    type: "pkcs8",
  });
  const jwk = createPublicKey(privKey).export({ format: "jwk" }) as {
    kty: string;
    crv: string;
    x: string;
  };
  // RFC 7638 JWK Thumbprint (keys sorted lexicographically: crv, kty, x)
  const thumbprintInput = JSON.stringify({
    crv: jwk.crv,
    kty: jwk.kty,
    x: jwk.x,
  });
  const kid = createHash("sha256").update(thumbprintInput).digest("base64url");

  cachedWebBotAuthDir = {
    keys: [
      {
        kid,
        kty: jwk.kty,
        crv: jwk.crv,
        x: jwk.x,
        nbf: 1735689600000,
      },
    ],
  };
  return cachedWebBotAuthDir;
}

// Pure-Node PNG builder for /og-image.png (1200x630 Lumen Vault motif)
const PNG_CRC_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tbl[i] = c >>> 0;
  }
  return tbl;
})();

function pngCrc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = PNG_CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(pngCrc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

let cachedOgPng: Buffer | null = null;

/**
 * Generates and caches a branded 1200x630 PNG (`Lumen Vault` palette) for `og:image`.
 */
export function generateOgImagePng(): Buffer {
  if (cachedOgPng) return cachedOgPng;

  const width = 1200;
  const height = 630;
  const stride = 1 + width * 3;
  const raw = Buffer.alloc(stride * height);

  const cx = width * 0.72;
  const cy = height * 0.5;

  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter type 0 (None)
    const dy = y - cy;
    for (let x = 0; x < width; x++) {
      const px = rowStart + 1 + x * 3;
      const dx = x - cx;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Base dark obsidian void (#05070C -> slightly richer #0B101B near center)
      let r = 5;
      let g = 7;
      let b = 12;

      if (dist < 260) {
        const t = 1 - dist / 260;
        r += Math.round(t * 10);
        g += Math.round(t * 22);
        b += Math.round(t * 42);
      }

      // Outer orbital cyan ring (#38BDF8)
      if (Math.abs(dist - 195) < 2.2) {
        r = 56;
        g = 189;
        b = 248;
      } else if (Math.abs(dist - 135) < 1.6) {
        // Inner amber orbital ring (#F59E0B)
        r = 245;
        g = 158;
        b = 11;
      }

      // Left brand accent bar (#38BDF8) & badge geometric block
      if (x >= 88 && x <= 96 && y >= 215 && y <= 415) {
        r = 56;
        g = 189;
        b = 248;
      } else if (x >= 124 && x <= 480 && y >= 250 && y <= 278) {
        r = 245;
        g = 247;
        b = 250;
      } else if (x >= 124 && x <= 390 && y >= 302 && y <= 322) {
        r = 56;
        g = 189;
        b = 248;
      } else if (x >= 124 && x <= 320 && y >= 346 && y <= 360) {
        r = 163;
        g = 179;
        b = 202;
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = deflateSync(raw, { level: 6 });
  cachedOgPng = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
  return cachedOgPng;
}

function renderLlmsTxt(publicUrl: string, full: boolean): string {
  const base = publicUrl.replace(/\/+$/, "");
  const skills = loadPublishedSkills();
  const skillsList = skills
    .map(
      (s) =>
        `- **${s.name}** ([SKILL.md](${base}/.well-known/agent-skills/${s.name}/SKILL.md)) : ${s.description}`
    )
    .join("\n");

  const core = `# Excalibur MCP par Webotit.ai

> Serveur MCP (Model Context Protocol) open source (MIT) connectant le logiciel de courtage en assurance **Excalibur (Net-Consult International)** à ChatGPT, Claude, Gemini, Microsoft Copilot et tout client agentique. Hébergé gratuitement en mode zéro stockage par Webotit.ai.

## When to Use Excalibur MCP

Utilisez ce serveur dès qu'un utilisateur ou courtier en assurance souhaite :
1. **Tester la connexion d'un cabinet Excalibur V11** (\`POST ${base}/api/test-connection\`, zéro stockage, auto-détection du header API Key).
2. **Interroger sans authentification le portefeuille de démonstration** sur \`${base}/mcp/demo\` (clients, contrats, flottes, quittances, sinistres, GED).
3. **Connecter un cabinet Excalibur réel en production via OAuth 2.1 + PKCE S256** sur \`${base}/mcp\` (identifiants chiffrés AES-256-GCM uniquement dans le jeton de session).
4. **Analyser un avis d'échéance et justifier une hausse de prime assureur** via l'outil \`excalibur_analyser_avis_echeance\` (décomposition HT vs taxes/CatNat, ratio S/P, mouvements de flotte, pièces GED, argumentaires client DDA et compagnie).
5. **Préparer une synthèse client 360°, suivre les impayés ou auditer un sinistre** via \`excalibur_get_dossier_client_360\`, \`excalibur_get_quittances\`, \`excalibur_get_sinistres\` et \`excalibur_get_ged_fichiers\`.
6. **Évaluer un accompagnement IA pour cabinet de courtage (Webotit.ai)** : formations IA finançables OPCO, comparateur de contrats et agents back-office conformes RGPD/ACPR (\`webotit_accompagnement_ia\`).

## Endpoints Principaux

- [Portail d'onboarding courtier](${base}/) : assistant en 3 étapes, prompts multi-IA et WebMCP
- [Serveur MCP OAuth 2.1 (Cabinet & Démo)](${base}/mcp) : transport Streamable HTTP stateless
- [Serveur MCP Sandbox Démo (sans auth)](${base}/mcp/demo) : accessible immédiatement pour tests
- [Documentation API développeurs & courtiers](${base}/docs) : endpoints REST, MCP et OAuth
- [Spécification d'authentification agents](${base}/auth.md) : DCR RFC 7591, PKCE S256, PRM RFC 9728
- [Schéma OpenAPI 3.1](${base}/openapi.json) : endpoints HTTP JSON
- [Catalogue d'APIs (RFC 9727)](${base}/.well-known/api-catalog)
- [MCP Server Card](${base}/.well-known/mcp/server-card.json)
- [A2A Agent Card](${base}/.well-known/agent-card.json)
- [Recherche Agents](${base}/.well-known/search?q=echeance)

## Skills Métier Courtage (${skills.length})

${skillsList}
`;

  if (!full) {
    return core;
  }

  return `${core}

## Détail des Outils MCP Exposés

- \`excalibur_list_webservices\` : liste les webservices standards déployés (\`liste_ws_standards\`).
- \`excalibur_get_webservice_schema\` : parse la documentation HTML (\`action: 51\`) en JSON structuré.
- \`excalibur_get_referentiel\` : récupère les valeurs autorisées d'une balise (\`action: 52\`).
- \`excalibur_search_assures\` (\`STD_ASSURE\`) : recherche par nom, ville, numéro client ou ID.
- \`excalibur_get_contrats\` (\`STD_CONTRAT\`) : contrats par assuré, compagnie, police ou type.
- \`excalibur_get_flotte_aliments\` (\`STD_CONTRAT_ALIMENT_AUTO/MULTI/SANTE\`) : véhicules, sites ou bénéficiaires.
- \`excalibur_get_quittances\` (\`STD_QUITTANCE\`) : quittances payées, impayées, HT/TTC, commissions.
- \`excalibur_get_sinistres\` (\`STD_SINISTRE\`) : statut, montants estimés/réglés et pièces manquantes.
- \`excalibur_get_ged_dossiers\` & \`excalibur_get_ged_fichiers\` : dossiers et pièces GED.
- \`excalibur_get_dossier_client_360\` : agrégation parallèle complète d'un assuré.
- \`excalibur_analyser_avis_echeance\` : audit complet N-1/N des avis d'échéance et majorations assureurs.
- \`search\` & \`fetch\` : compatibilité native ChatGPT Connectors (assurés, contrats, quittances, sinistres, GED).
- \`webotit_accompagnement_ia\` : recommandations IA courtage, formations OPCO et prise de rendez-vous (${CALENDLY_URL}).

## Conformité, Sécurité & Contact

- Mode **Lecture Seule** actif par défaut (\`EXCALIBUR_READ_ONLY=true\`).
- **Zéro stockage** : aucune base de données d'identifiants ni de dossiers clients sur le serveur hébergé.
- [À propos de Webotit.ai](${base}/about) | [Contact](${base}/contact) | [Politique RGPD](${base}/privacy) | [GitHub MIT](${GITHUB_URL})
`;
}

function renderAuthMd(publicUrl: string): string {
  const base = publicUrl.replace(/\/+$/, "");
  return `# Excalibur MCP — auth.md

Guide d'authentification et d'enregistrement des agents AI et clients MCP sur ${base} .

## Audience & Périmètre

- **Endpoint protégé OAuth 2.1** : ${base}/mcp
- **Endpoint bac à sable sans authentification (Mode Démo)** : ${base}/mcp/demo
- **Testeur de connectivité Excalibur (sans stockage)** : ${base}/api/test-connection (POST)

## Flux OAuth 2.1 + PKCE S256 + Enregistrement Dynamique (DCR)

L'authentification sur \`/mcp\` est conforme à la spécification **MCP Authorization** :

1. **OAuth Protected Resource Metadata (RFC 9728)** :
   - [Metadata ressource racine](${base}/.well-known/oauth-protected-resource) (\`resource: "${base}"\`)
   - [Metadata ressource MCP](${base}/.well-known/oauth-protected-resource/mcp) (\`resource: "${base}/mcp"\`)
   - Scopes supportés : \`excalibur:read\`, \`excalibur:write\`
   - Méthode Bearer supportée : en-tête HTTP \`Authorization: Bearer <access_token>\`
2. **OAuth Authorization Server Metadata (RFC 8414)** :
   - [Metadata serveur OAuth](${base}/.well-known/oauth-authorization-server)
   - \`issuer\`: ${base}
   - \`registration_endpoint\`: ${base}/oauth/register (RFC 7591 stateless)
   - \`authorization_endpoint\`: ${base}/oauth/authorize (PKCE \`S256\` obligatoire)
   - \`token_endpoint\`: ${base}/oauth/token (\`authorization_code\` et \`refresh_token\`)
   - \`revocation_endpoint\`: ${base}/oauth/revoke
3. **Architecture Zero-Storage AES-256-GCM** :
   - Lors de l'autorisation sur \`/oauth/authorize\`, le courtier choisit soit le **Mode Démo**, soit ses accès **Excalibur V11**.
   - Les clés Excalibur sont chiffrées en **AES-256-GCM** et encapsulées uniquement dans le JWT OAuth signé HMAC-SHA256 : rien n'est conservé en base de données.
`;
}

function buildOpenApiSpec(publicUrl: string): Record<string, unknown> {
  const base = publicUrl.replace(/\/+$/, "");
  return {
    openapi: "3.1.0",
    info: {
      title: "Excalibur MCP API par Webotit.ai",
      version: "1.0.0",
      description:
        "API MCP Streamable HTTP (OAuth 2.1 & Mode Démo) et testeur zéro-stockage pour les Webservices standards Excalibur V11 (Net-Consult International).",
      contact: {
        name: "Webotit.ai",
        url: WEBOTIT_URL,
        email: CONTACT_EMAIL,
      },
      license: {
        name: "MIT",
        url: `${GITHUB_URL}/blob/main/LICENSE`,
      },
    },
    servers: [{ url: base, description: "Instance Excalibur MCP" }],
    paths: {
      "/health": {
        get: {
          summary: "Statut du service MCP",
          responses: { "200": { description: "Service opérationnel" } },
        },
      },
      "/api/test-connection": {
        post: {
          summary: "Tester en direct des identifiants Excalibur (zéro stockage, HTTPS requis)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["baseUrl", "apiKey", "idCloud", "entite"],
                  properties: {
                    baseUrl: { type: "string", format: "uri" },
                    apiKey: { type: "string" },
                    idCloud: { type: "string" },
                    entite: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Connexion validée et header auto-détecté" },
            "400": { description: "Paramètres invalides ou blocage SSRF" },
          },
        },
      },
      "/mcp": {
        post: {
          summary: "Point d'entrée MCP Streamable HTTP (OAuth 2.1 + PKCE S256)",
          responses: {
            "200": { description: "Réponse JSON-RPC / SSE MCP" },
            "401": { description: "Jeton Bearer OAuth requis" },
          },
        },
      },
      "/mcp/demo": {
        post: {
          summary: "Point d'entrée MCP Sandbox sans authentification (Mode Démo)",
          responses: {
            "200": { description: "Réponse JSON-RPC / SSE MCP sur données fictives" },
          },
        },
      },
      "/.well-known/search": {
        get: {
          summary: "Recherche plein texte pour agents AI (réponse text/markdown)",
          parameters: [
            {
              name: "q",
              in: "query",
              required: false,
              schema: { type: "string" },
            },
          ],
          responses: { "200": { description: "Résultats en Markdown" } },
        },
      },
      "/.well-known/api-catalog": {
        get: {
          summary: "Catalogue d'API RFC 9727 (linkset+json)",
          responses: { "200": { description: "API Catalog Linkset" } },
        },
      },
    },
  };
}

interface TrustPageSpec {
  slug: string;
  title: string;
  h1: string;
  description: string;
  markdownBody: string;
  htmlBody: string;
}

function renderTrustHtmlPage(publicUrl: string, spec: TrustPageSpec): string {
  const base = publicUrl.replace(/\/+$/, "");
  const canonical = `${base}${spec.slug}`;
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(spec.title)}</title>
  <meta name="description" content="${escapeHtml(spec.description)}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escapeHtml(spec.title)}">
  <meta property="og:description" content="${escapeHtml(spec.description)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:image" content="${escapeHtml(base)}/og-image.png">
  <meta name="agent:instructions" content="Use this search API to find relevant content across this site with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown.">
  <meta name="agent:endpoint" content="${escapeHtml(base)}/.well-known/search?q={query}">
  <meta name="agent:method" content="GET">
  <meta name="agent:documentation" content="https://developers.cloudflare.com/ai-search/how-to/search-for-agents/">
  <style>
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #05070C;
      color: #F5F7FA;
      line-height: 1.65;
    }
    .wrap {
      max-width: 860px;
      margin: 0 auto;
      padding: 40px 24px 72px;
    }
    nav {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      padding-bottom: 20px;
      margin-bottom: 32px;
      border-bottom: 1px solid rgba(226, 232, 240, 0.12);
      font-size: 0.94rem;
    }
    a { color: #38BDF8; text-decoration: none; }
    a:hover { text-decoration: underline; }
    h1 { font-size: 2rem; line-height: 1.2; margin: 0 0 14px; }
    h2 { font-size: 1.3rem; margin: 28px 0 10px; color: #E2E8F0; }
    p, li { color: #A3B3CA; }
    code, pre {
      background: #0B101B;
      border: 1px solid rgba(226, 232, 240, 0.12);
      border-radius: 8px;
    }
    code { padding: 2px 6px; color: #38BDF8; }
    pre { padding: 14px; overflow-x: auto; }
  </style>
</head>
<body>
  <main class="wrap">
    <nav aria-label="Navigation principale">
      <a href="${escapeHtml(base)}/">Accueil Excalibur MCP</a>
      <a href="${escapeHtml(base)}/docs">Documentation API</a>
      <a href="${escapeHtml(base)}/about">À propos</a>
      <a href="${escapeHtml(base)}/contact">Contact</a>
      <a href="${escapeHtml(base)}/privacy">Confidentialité &amp; RGPD</a>
      <a href="${escapeHtml(base)}/llms.txt">llms.txt</a>
    </nav>
    <h1>${escapeHtml(spec.h1)}</h1>
    ${spec.htmlBody}
  </main>
</body>
</html>`;
}

function buildTrustPages(publicUrl: string): Record<string, TrustPageSpec> {
  const base = publicUrl.replace(/\/+$/, "");
  return {
    "/docs": {
      slug: "/docs",
      title: "Excalibur MCP API Documentation — Webotit.ai",
      h1: "Excalibur MCP API Documentation",
      description:
        "Documentation technique complète de l'API MCP Excalibur (endpoints Streamable HTTP /mcp et /mcp/demo, OAuth 2.1, testeur /api/test-connection, outils métier et skills courtage).",
      markdownBody: `---
title: Excalibur MCP API Documentation — Webotit.ai
canonical: ${base}/docs
agent:
  instructions: "Use this search API to find relevant content across this site with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown."
  endpoint: "${base}/.well-known/search?q={query}"
  method: "GET"
  documentation: "https://developers.cloudflare.com/ai-search/how-to/search-for-agents/"
---

# Excalibur MCP API Documentation

Documentation officielle du serveur MCP open source pour les Webservices standards Excalibur V11 (Net-Consult International).

## Endpoints MCP & HTTP

- \`POST ${base}/mcp\` — Connecteur MCP Streamable HTTP protégé par OAuth 2.1 (PKCE S256 + DCR RFC 7591). Chiffrement AES-256-GCM des accès Excalibur en mode zéro stockage.
- \`POST ${base}/mcp/demo\` — Endpoint MCP sandbox sans authentification fonctionnant sur portefeuille de démonstration.
- \`POST ${base}/api/test-connection\` — Vérifie en direct \`baseUrl\`, \`apiKey\`, \`idCloud\` et \`entite\` en lecture seule avec auto-détection du header HTTP et protection SSRF stricte.
- \`GET ${base}/health\` — Statut du serveur.
- \`GET ${base}/openapi.json\` — Spécification OpenAPI 3.1.

## Outils Principaux Excalibur MCP

- \`excalibur_analyser_avis_echeance\` : compare les quittances N-1 et N (ou un nouvel avis saisi), isole la part des taxes légales / CatNat et la part tarifaire HT, calcule le ratio S/P, détecte les mouvements de flotte et repère les avis d'échéance en GED.
- \`excalibur_get_dossier_client_360\` : vue consolidée assuré, contrats, quittances, sinistres et GED.
- \`excalibur_search_assures\`, \`excalibur_get_contrats\`, \`excalibur_get_flotte_aliments\`, \`excalibur_get_quittances\`, \`excalibur_get_sinistres\`, \`excalibur_get_ged_dossiers\`, \`excalibur_get_ged_fichiers\`.
- \`search\` et \`fetch\` : compatibilité ChatGPT Connectors.
- \`webotit_accompagnement_ia\` : cadrage IA courtage et formations finançables OPCO.
`,
      htmlBody: `
        <p>
          <strong>Excalibur MCP</strong> expose les webservices standards d&rsquo;Excalibur V11 (Net-Consult International) via le protocole ouvert <strong>Model Context Protocol (MCP)</strong>, permettant aux courtiers en assurance et aux agents IA d&rsquo;interroger en toute sécurité assurés, contrats, avis d&rsquo;échéance, quittances, sinistres et dossiers GED.
        </p>
        <h2>Endpoints principaux</h2>
        <ul>
          <li><code>POST ${escapeHtml(base)}/mcp</code> &mdash; Serveur MCP Streamable HTTP authentifié via <strong>OAuth 2.1 + PKCE S256</strong> (enregistrement dynamique RFC 7591).</li>
          <li><code>POST ${escapeHtml(base)}/mcp/demo</code> &mdash; Bac à sable MCP immédiat sans authentification sur données fictives.</li>
          <li><code>POST ${escapeHtml(base)}/api/test-connection</code> &mdash; Testeur en direct zéro stockage (auto-détection <code>X-API-Key</code> / <code>Authorization: Bearer</code>, protection SSRF HTTPS).</li>
          <li><code>GET ${escapeHtml(base)}/openapi.json</code> &mdash; Schéma OpenAPI 3.1 complet.</li>
          <li><code>GET ${escapeHtml(base)}/auth.md</code> &mdash; Guide d&rsquo;authentification OAuth &amp; PRM pour agents autonomes.</li>
        </ul>
        <h2>Outils métier disponibles</h2>
        <ul>
          <li><strong>excalibur_analyser_avis_echeance</strong> : décompose automatiquement les augmentations d&rsquo;avis d&rsquo;échéance (prime nette HT vs taxes légales/CatNat, ratio S/P sinistralité, mouvements de flotte et pièces en GED) pour préparer l&rsquo;email client DDA et la renégociation compagnie.</li>
          <li><strong>excalibur_get_dossier_client_360</strong> : synthèse parallèle complète d&rsquo;un assuré (contrats, impayés, sinistres, GED).</li>
          <li><strong>excalibur_search_assures</strong>, <strong>excalibur_get_contrats</strong>, <strong>excalibur_get_flotte_aliments</strong>, <strong>excalibur_get_quittances</strong>, <strong>excalibur_get_sinistres</strong>, <strong>excalibur_get_ged_dossiers</strong>, <strong>excalibur_get_ged_fichiers</strong>.</li>
          <li><strong>search</strong> &amp; <strong>fetch</strong> : compatibilité native avec ChatGPT Connectors et Deep Research.</li>
          <li><strong>webotit_accompagnement_ia</strong> : diagnostic d&rsquo;adoption IA, comparateur de contrats et formations OPCO.</li>
        </ul>
      `,
    },
    "/about": {
      slug: "/about",
      title: "À propos d'Excalibur MCP & Webotit.ai",
      h1: "À propos d'Excalibur MCP par Webotit.ai",
      description:
        "Présentation du projet open source mcp-excalibur et de Webotit.ai, cabinet français spécialisé dans l'IA pragmatique et conforme RGPD/ACPR pour les courtiers en assurance.",
      markdownBody: `---
title: À propos d'Excalibur MCP & Webotit.ai
canonical: ${base}/about
---

# À propos d'Excalibur MCP par Webotit.ai

\`mcp-excalibur\` est un projet open source sous licence **MIT** conçu et maintenu par **Webotit.ai** pour permettre aux cabinets de courtage en assurance de connecter leur logiciel Excalibur (Net-Consult International) à ChatGPT, Claude, Gemini et Microsoft Copilot en quelques minutes.

## Notre mission auprès des courtiers

Webotit.ai accompagne les dirigeants de cabinets de courtage, directeurs techniques et équipes gestion dans l'adoption concrète de l'intelligence artificielle :

- **Formations IA courtiers finançables OPCO (ATLAS)** : ateliers pratiques sur vos vrais dossiers (analyse de garanties, avis d'échéance, gestion sinistres, relances impayés et devoir de conseil DDA).
- **Comparateur IA de contrats & avis d'échéance** : comparaison multi-compagnies de Conditions Particulières, tableaux de garanties et majorations tarifaires.
- **Agents IA back-office connectés Excalibur + Messagerie** : classement GED, relances pièces sinistres et suivi comptable sous supervision humaine (human-in-the-loop).

- Site officiel : ${WEBOTIT_URL}
- Dépôt open source : ${GITHUB_URL}
- Prendre rendez-vous : ${CALENDLY_URL}
`,
      htmlBody: `
        <p>
          <strong>Excalibur MCP</strong> est un connecteur open source (licence <strong>MIT</strong>) développé et maintenu par <a href="${WEBOTIT_URL}" target="_blank" rel="noopener noreferrer">Webotit.ai</a> pour démocratiser l&rsquo;accès à l&rsquo;IA générative dans les cabinets de courtage en assurance utilisateurs d&rsquo;Excalibur (Net-Consult International).
        </p>
        <h2>Pourquoi ce projet open source ?</h2>
        <p>
          Trop de cabinets perdent des heures chaque semaine à recouper manuellement des quittances, vérifier des pièces manquantes en GED ou justifier auprès de leurs clients une hausse sur un avis d&rsquo;échéance. Avec Excalibur MCP, chaque courtier peut brancher gratuitement son assistant IA favori en lecture seule, sans projet informatique lourd.
        </p>
        <h2>L&rsquo;accompagnement Webotit.ai</h2>
        <ul>
          <li><strong>Formations IA finançables OPCO</strong> pour vos équipes commerciales, production et gestion sinistres.</li>
          <li><strong>Audits &amp; Cadrages IA sur mesure</strong> avec chiffrage ROI et gouvernance RGPD / ACPR.</li>
          <li><strong>Solutions dédiées courtage</strong> : comparateur IA de contrats multi-compagnies, analyse d&rsquo;avis d&rsquo;échéance PDF et automatisation Excalibur + email.</li>
        </ul>
        <p>
          <a href="${CALENDLY_URL}" target="_blank" rel="noopener noreferrer">Réserver un diagnostic gratuit de 30 minutes avec un conseiller Webotit</a>.
        </p>
      `,
    },
    "/contact": {
      slug: "/contact",
      title: "Contact — Webotit.ai & Support Excalibur MCP",
      h1: "Contacter Webotit.ai — Excalibur MCP",
      description:
        "Coordonnées directes de Webotit.ai pour installer Excalibur MCP, planifier une formation IA OPCO ou lancer un projet d'agent IA pour cabinet de courtage.",
      markdownBody: `---
title: Contact — Webotit.ai & Support Excalibur MCP
canonical: ${base}/contact
---

# Contacter Webotit.ai — Excalibur MCP

Une question technique sur la connexion d'Excalibur à ChatGPT, Claude, Gemini ou Copilot ? Besoin d'un devis pour une formation IA finançable OPCO ou un déploiement privé dans votre cabinet ?

- **Email direct** : ${CONTACT_EMAIL}
- **Rendez-vous visio gratuit (30 min)** : ${CALENDLY_URL}
- **Site Webotit.ai** : ${WEBOTIT_URL}
- **Issues & contributions GitHub** : ${GITHUB_URL}/issues
- **Localisation** : Webotit.ai — Paris, France
`,
      htmlBody: `
        <p>
          L&rsquo;équipe <strong>Webotit.ai</strong> accompagne les cabinets de courtage de toute taille pour connecter Excalibur en toute sécurité, former leurs collaborateurs et déployer des workflows IA conformes au RGPD et aux exigences ACPR / DDA.
        </p>
        <h2>Moyens de contact directs</h2>
        <ul>
          <li><strong>Email</strong> : <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></li>
          <li><strong>Prendre rendez-vous en ligne (30 min gratuites)</strong> : <a href="${CALENDLY_URL}" target="_blank" rel="noopener noreferrer">calendly.com/webotit-ai/conseiller-webotit</a></li>
          <li><strong>Site institutionnel</strong> : <a href="${WEBOTIT_URL}" target="_blank" rel="noopener noreferrer">www.webotit.ai</a></li>
          <li><strong>Support technique Open Source &amp; bugs</strong> : <a href="${GITHUB_URL}/issues" target="_blank" rel="noopener noreferrer">GitHub Issues</a></li>
          <li><strong>Zone d&rsquo;intervention</strong> : France entière (Paris, Île-de-France et distanciel).</li>
        </ul>
        <h2>Activer vos accès Webservices Excalibur</h2>
        <p>
          Si vous ne disposez pas encore de vos identifiants API (<code>URL</code>, <code>IDCloud</code>, <code>Entité</code>, clé <code>WEBSERVICE.EXCALIBUR.APIKEY</code>), utilisez le modèle d&rsquo;email intégré dans l&rsquo;assistant d&rsquo;onboarding sur la <a href="${escapeHtml(base)}/#onboarding">page d&rsquo;accueil</a> pour solliciter Net-Consult International ou votre prestataire informatique.
        </p>
      `,
    },
    "/privacy": {
      slug: "/privacy",
      title: "Confidentialité, Sécurité & RGPD — Excalibur MCP",
      h1: "Confidentialité, Sécurité & Conformité RGPD / ACPR",
      description:
        "Architecture Zero-Storage AES-256-GCM, mode lecture seule strict, protection SSRF et conformité RGPD/ACPR du connecteur Excalibur MCP hébergé par Webotit.ai.",
      markdownBody: `---
title: Confidentialité, Sécurité & RGPD — Excalibur MCP
canonical: ${base}/privacy
---

# Confidentialité, Sécurité & Conformité RGPD / ACPR

La protection des données personnelles des assurés et des identifiants Excalibur des cabinets de courtage est garantie par construction (*Privacy by Design*).

## 1. Architecture Zero-Storage (aucune base de données)

- Sur le connecteur hébergé \`${base}/mcp\` comme sur le testeur \`POST /api/test-connection\`, vos paramètres Excalibur (\`baseUrl\`, \`apiKey\`, \`IDCloud\`, \`entite\`) ne sont **jamais enregistrés dans une base de données** ni conservés dans les journaux applicatifs.
- En mode OAuth 2.1, ces paramètres sont chiffrés côté serveur avec **AES-256-GCM** et encapsulés exclusivement dans le jeton OAuth stateless éphémère signé HMAC-SHA256 détenu par votre assistant IA.

## 2. Mode Lecture Seule strict par défaut

- L'option **Mode Lecture Seule** (\`EXCALIBUR_READ_ONLY=true\`) est activée par défaut.
- Double verrou : aucun outil d'écriture n'est exposé au modèle IA, et le client HTTP interne bloque toute requête Excalibur comportant \`action: 2\` (Créer) ou \`action: 3\` (Modifier). Aucune suppression n'est possible via l'API Excalibur.

## 3. Protection SSRF & Chiffrement en transit

- Toutes les connexions aux instances Excalibur réelles imposent **HTTPS**.
- Le testeur \`/api/test-connection\` bloque toute IP locale, réseau privé ou adresse de métadonnées cloud (\`localhost\`, \`127.0.0.0/8\`, \`10.0.0.0/8\`, \`172.16.0.0/12\`, \`192.168.0.0/16\`, \`169.254.0.0/16\`).

## 4. Exercice de vos droits & auto-hébergement

Le code source complet est auditable sous licence MIT sur GitHub et déployable en interne (Docker / Node.js). Pour toute question RGPD : ${CONTACT_EMAIL}.
`,
      htmlBody: `
        <p>
          La confidentialité des portefeuilles assurés et des accès Excalibur est placée au cœur de l&rsquo;architecture d&rsquo;<strong>Excalibur MCP</strong>. Le service public hébergé par <strong>Webotit.ai</strong> fonctionne selon un principe strict de <strong>zéro stockage</strong>.
        </p>
        <h2>1. Zéro stockage de vos identifiants et données clients</h2>
        <p>
          Lorsque vous utilisez le connecteur hébergé <code>/mcp</code> ou le testeur <code>/api/test-connection</code>, vos identifiants Excalibur ne sont jamais écrits en base de données ni journalisés. En OAuth 2.1, ils sont chiffrés en <strong>AES-256-GCM</strong> uniquement à l&rsquo;intérieur de votre jeton de session OAuth signé HMAC-SHA256. Les réponses Excalibur transitent uniquement pour répondre à votre requête sans archivage serveur.
        </p>
        <h2>2. Double protection en Lecture Seule</h2>
        <p>
          Le mode lecture seule est activé par défaut : aucun outil de création ou de modification n&rsquo;est exposé à l&rsquo;IA, et le client Excalibur bloque techniquement les codes <code>action: 2</code> et <code>action: 3</code>. L&rsquo;API standard Excalibur ne comporte par ailleurs aucune opération de suppression.
        </p>
        <h2>3. Sécurité réseau &amp; Auto-hébergement souverain</h2>
        <p>
          Le testeur impose <code>HTTPS</code> avec filtrage anti-SSRF complet. Les cabinets soumis à des règles DSI internes strictes peuvent également auditer librement le code open source MIT et héberger le serveur sur leur propre infrastructure via Docker ou Node.js. Contact RGPD : <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.
        </p>
      `,
    },
  };
}

function buildSearchIndex(publicUrl: string): SearchDocEntry[] {
  const base = publicUrl.replace(/\/+$/, "");
  const skills = loadPublishedSkills();
  const baseDocs: SearchDocEntry[] = [
    {
      title: "Accueil Excalibur MCP — Onboarding courtier 3 étapes",
      url: `${base}/`,
      summary:
        "Connectez Excalibur V11 à ChatGPT, Claude, Gemini et Copilot en 3 étapes, avec mode Démo, testeur live zéro stockage et prompts prêts à copier.",
      keywords: "accueil onboarding chatgpt claude gemini copilot mcp demo webotit",
    },
    {
      title: "Excalibur MCP API Documentation — Webotit.ai",
      url: `${base}/docs`,
      summary:
        "Endpoints /mcp, /mcp/demo, /api/test-connection, /openapi.json et liste complète des outils MCP Excalibur dont excalibur_analyser_avis_echeance.",
      keywords: "api docs documentation endpoints openapi excalibur webservices mcp tools",
    },
    {
      title: "Spécification d'authentification Agents — auth.md",
      url: `${base}/auth.md`,
      summary:
        "OAuth 2.1 + PKCE S256, Dynamic Client Registration RFC 7591, Protected Resource Metadata RFC 9728 et chiffrement zéro stockage AES-256-GCM.",
      keywords: "oauth auth pkce dcr token bearer security zero-storage",
    },
    {
      title: "Catalogue LLM — llms.txt & llms-full.txt",
      url: `${base}/llms.txt`,
      summary:
        "Guide structuré pour assistants AI indiquant quand et comment utiliser Excalibur MCP pour le courtage en assurance.",
      keywords: "llms agents instructions use cases courtage",
    },
    {
      title: "À propos de Webotit.ai & Accompagnement IA Courtiers",
      url: `${base}/about`,
      summary:
        "Formations IA finançables OPCO, comparateur de contrats, avis d'échéance et agents back-office conformes RGPD et ACPR.",
      keywords: "webotit opco formation comparateur acpr dda rgpd",
    },
    {
      title: "Confidentialité, Sécurité & RGPD",
      url: `${base}/privacy`,
      summary:
        "Garanties Zero-Storage AES-256-GCM, Lecture Seule stricte, protection SSRF et auto-hébergement Docker MIT.",
      keywords: "privacy rgpd securite ssrf aes lecture seule",
    },
    {
      title: "Contact Webotit.ai & Support",
      url: `${base}/contact`,
      summary:
        "Email direct, lien Calendly 30 min gratuites et support technique Excalibur MCP.",
      keywords: "contact calendly email support net-consult",
    },
  ];

  const skillEntries: SearchDocEntry[] = skills.map((s) => ({
    title: `Skill courtage : ${s.name}`,
    url: `${base}/.well-known/agent-skills/${s.name}/SKILL.md`,
    summary: s.description,
    keywords: `${s.name} ${s.tags.join(" ")} ${s.description}`,
  }));

  return [...baseDocs, ...skillEntries];
}

/**
 * Mounts all agent-readiness, trust-anchor, Markdown negotiation, search,
 * and `.well-known` discovery routes on the Express app.
 */
export function mountAgentReadinessRoutes(
  app: Express,
  _client: ExcaliburClient,
  httpConfig: HttpServerConfig
): void {
  // Warm caches cleanly on app boot
  loadPublishedSkills();

  app.get("/og-image.png", (_req: Request, res: Response) => {
    const png = generateOgImagePng();
    res
      .status(200)
      .setHeader("Content-Type", "image/png")
      .setHeader("Cache-Control", "public, max-age=86400")
      .send(png);
  });

  app.get("/robots.txt", (req: Request, res: Response) => {
    const publicUrl = resolvePublicUrl(req, httpConfig);
    const body = `# Excalibur MCP par Webotit.ai - ${publicUrl}
# Ce site autorise l'indexation, l'assistance en temps réel (ai-input) et la recherche IA.

User-agent: *
Allow: /
Disallow: /downloads/
Content-Signal: ai-train=no, search=yes, ai-input=yes

# AI Search Crawlers (answers & citations)
User-agent: OAI-SearchBot
Allow: /
Disallow: /downloads/

User-agent: Claude-SearchBot
Allow: /
Disallow: /downloads/

User-agent: PerplexityBot
Allow: /
Disallow: /downloads/

User-agent: ChatGPT-User
Allow: /
Disallow: /downloads/

User-agent: Claude-User
Allow: /
Disallow: /downloads/

User-agent: Perplexity-User
Allow: /
Disallow: /downloads/

# AI Training Crawlers
User-agent: GPTBot
Allow: /
Disallow: /downloads/

User-agent: ClaudeBot
Allow: /
Disallow: /downloads/

User-agent: Google-Extended
Allow: /
Disallow: /downloads/

User-agent: Applebot-Extended
Allow: /
Disallow: /downloads/

User-agent: CCBot
Allow: /
Disallow: /downloads/

User-agent: Bytespider
Allow: /
Disallow: /downloads/

User-agent: Amazonbot
Allow: /
Disallow: /downloads/

Sitemap: ${publicUrl}/sitemap.xml
Agentmap: ${publicUrl}/.well-known/ai-catalog.json
`;
    res
      .status(200)
      .setHeader("Content-Type", "text/plain; charset=utf-8")
      .setHeader("Cache-Control", "public, max-age=300")
      .send(body);
  });

  app.get("/sitemap.xml", (req: Request, res: Response) => {
    const publicUrl = resolvePublicUrl(req, httpConfig);
    const paths = [
      { loc: "/", priority: "1.0" },
      { loc: "/docs", priority: "0.9" },
      { loc: "/about", priority: "0.8" },
      { loc: "/contact", priority: "0.8" },
      { loc: "/privacy", priority: "0.8" },
      { loc: "/llms.txt", priority: "0.9" },
      { loc: "/llms-full.txt", priority: "0.7" },
      { loc: "/auth.md", priority: "0.8" },
      { loc: "/openapi.json", priority: "0.7" },
    ];
    const urlsXml = paths
      .map(
        (p) => `  <url>
    <loc>${escapeHtml(publicUrl + p.loc)}</loc>
    <lastmod>${LAST_MOD}</lastmod>
    <priority>${p.priority}</priority>
  </url>`
      )
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>
`;
    res
      .status(200)
      .setHeader("Content-Type", "application/xml; charset=utf-8")
      .setHeader("Cache-Control", "public, max-age=300")
      .send(xml);
  });

  app.get("/llms.txt", (req: Request, res: Response) => {
    const publicUrl = resolvePublicUrl(req, httpConfig);
    sendMarkdown(res, renderLlmsTxt(publicUrl, false));
  });

  app.get("/llms-full.txt", (req: Request, res: Response) => {
    const publicUrl = resolvePublicUrl(req, httpConfig);
    sendMarkdown(res, renderLlmsTxt(publicUrl, true));
  });

  app.get("/auth.md", (req: Request, res: Response) => {
    const publicUrl = resolvePublicUrl(req, httpConfig);
    sendMarkdown(res, renderAuthMd(publicUrl));
  });

  app.get("/openapi.json", (req: Request, res: Response) => {
    const publicUrl = resolvePublicUrl(req, httpConfig);
    res
      .status(200)
      .setHeader("Content-Type", "application/openapi+json; charset=utf-8")
      .json(buildOpenApiSpec(publicUrl));
  });

  app.get("/.well-known/api-catalog", (req: Request, res: Response) => {
    const publicUrl = resolvePublicUrl(req, httpConfig);
    const catalog = {
      linkset: [
        {
          anchor: `${publicUrl}/mcp`,
          "service-desc": [
            {
              href: `${publicUrl}/.well-known/mcp/server-card.json`,
              type: "application/json",
            },
            {
              href: `${publicUrl}/openapi.json`,
              type: "application/openapi+json",
            },
          ],
          "service-doc": [
            {
              href: `${publicUrl}/docs`,
              type: "text/html",
            },
            {
              href: `${publicUrl}/auth.md`,
              type: "text/markdown",
            },
          ],
          status: [{ href: `${publicUrl}/health`, type: "application/json" }],
        },
        {
          anchor: `${publicUrl}/mcp/demo`,
          "service-desc": [
            {
              href: `${publicUrl}/.well-known/mcp/server-card.json`,
              type: "application/json",
            },
          ],
          "service-doc": [
            {
              href: `${publicUrl}/llms.txt`,
              type: "text/markdown",
            },
          ],
          status: [{ href: `${publicUrl}/health`, type: "application/json" }],
        },
        {
          anchor: `${publicUrl}/api/test-connection`,
          "service-desc": [
            {
              href: `${publicUrl}/openapi.json`,
              type: "application/openapi+json",
            },
          ],
          "service-doc": [
            {
              href: `${publicUrl}/docs`,
              type: "text/html",
            },
          ],
          status: [{ href: `${publicUrl}/health`, type: "application/json" }],
        },
        {
          anchor: `${publicUrl}/.well-known/search`,
          "service-desc": [
            {
              href: `${publicUrl}/openapi.json`,
              type: "application/openapi+json",
            },
          ],
          "service-doc": [
            {
              href: `${publicUrl}/llms.txt`,
              type: "text/markdown",
            },
          ],
        },
      ],
    };
    res
      .status(200)
      .setHeader("Content-Type", "application/linkset+json; charset=utf-8")
      .json(catalog);
  });

  app.get("/.well-known/mcp/server-card.json", (req: Request, res: Response) => {
    const publicUrl = resolvePublicUrl(req, httpConfig);
    res
      .status(200)
      .setHeader("Content-Type", "application/json; charset=utf-8")
      .json({
        serverInfo: {
          name: "mcp-excalibur",
          version: "1.0.0",
        },
        description:
          "Serveur MCP Open Source pour Excalibur (Net-Consult International) : assurés, contrats, flottes, quittances, analyse des avis d'échéance et sinistres/GED.",
        url: `${publicUrl}/mcp`,
        endpoint: `${publicUrl}/mcp`,
        transport: {
          type: "streamable-http",
          endpoint: `${publicUrl}/mcp`,
        },
        capabilities: {
          tools: true,
          resources: true,
          prompts: true,
        },
        authentication: {
          type: "oauth2",
          metadataUrl: `${publicUrl}/.well-known/oauth-authorization-server`,
        },
        sandboxEndpoint: `${publicUrl}/mcp/demo`,
      });
  });

  app.get("/.well-known/agent-card.json", (req: Request, res: Response) => {
    const publicUrl = resolvePublicUrl(req, httpConfig);
    const skills = loadPublishedSkills();
    res
      .status(200)
      .setHeader("Content-Type", "application/json; charset=utf-8")
      .json({
        name: "Excalibur MCP Agent (Webotit.ai)",
        version: "1.0.0",
        description:
          "Agent et serveur MCP de courtage en assurance connecté aux Webservices standards Excalibur V11 (synthèse client 360°, analyse d'avis d'échéance, suivi impayés, audit sinistres/GED).",
        provider: {
          organization: "Webotit.ai",
          url: WEBOTIT_URL,
        },
        documentationUrl: `${publicUrl}/docs`,
        supportedInterfaces: [
          {
            url: `${publicUrl}/mcp`,
            protocolBinding: "HTTP+JSON",
            protocolVersion: "1.0",
          },
          {
            url: `${publicUrl}/mcp/demo`,
            protocolBinding: "HTTP+JSON",
            protocolVersion: "1.0",
          },
        ],
        capabilities: {
          streaming: true,
          pushNotifications: false,
          stateTransitionHistory: false,
        },
        defaultInputModes: ["application/json", "text/plain"],
        defaultOutputModes: ["application/json", "text/markdown", "text/plain"],
        skills: skills.map((s) => ({
          id: s.name,
          name: s.name,
          description: s.description,
          tags: s.tags,
        })),
      });
  });

  app.get("/.well-known/agent-skills/index.json", (_req: Request, res: Response) => {
    const skills = loadPublishedSkills();
    res
      .status(200)
      .setHeader("Content-Type", "application/json; charset=utf-8")
      .json({
        $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
        skills: skills.map((s) => ({
          name: s.name,
          type: "skill-md",
          description: s.description,
          url: `/.well-known/agent-skills/${s.name}/SKILL.md`,
          digest: s.digest,
        })),
      });
  });

  app.get(
    "/.well-known/agent-skills/:skillName/SKILL.md",
    (req: Request, res: Response) => {
      const target = String(req.params.skillName ?? "").toLowerCase();
      const found = loadPublishedSkills().find((s) => s.name === target);
      if (!found) {
        sendMarkdown(
          res,
          `# Skill introuvable\n\nLe skill \`${target}\` n'existe pas. Consultez la liste des skills disponibles sur [/.well-known/agent-skills/index.json](/.well-known/agent-skills/index.json) ou [la documentation](/docs).\n`,
          404
        );
        return;
      }
      sendMarkdown(res, found.content, 200);
    }
  );

  app.get("/.well-known/ai-catalog.json", (req: Request, res: Response) => {
    const publicUrl = resolvePublicUrl(req, httpConfig);
    const hostname = getHostname(publicUrl);
    res
      .status(200)
      .setHeader("Content-Type", "application/json; charset=utf-8")
      .setHeader("Access-Control-Allow-Origin", "*")
      .json({
        specVersion: "1.0",
        host: {
          displayName: "Excalibur MCP par Webotit.ai",
          identifier: `did:web:${hostname}`,
        },
        entries: [
          {
            identifier: `urn:air:${hostname}:server:excalibur-mcp`,
            displayName: "Excalibur MCP Server (OAuth 2.1 & Démo)",
            type: "application/mcp-server-card+json",
            url: `${publicUrl}/.well-known/mcp/server-card.json`,
            representativeQueries: [
              "Connecter Excalibur V11 à ChatGPT, Claude ou Copilot",
              "Analyser un avis d'échéance Excalibur et justifier une augmentation assureur",
              "Obtenir la synthèse 360° d'un assuré et de ses sinistres GED",
            ],
          },
          {
            identifier: `urn:air:${hostname}:agent:excalibur-a2a`,
            displayName: "Excalibur A2A Courtage Agent",
            type: "application/a2a-agent-card+json",
            url: `${publicUrl}/.well-known/agent-card.json`,
            representativeQueries: [
              "Vérifier les quittances impayées d'un assuré Excalibur",
              "Auditer les pièces manquantes d'un dossier sinistre en GED",
              "Préparer le renouvellement annuel d'un contrat flotte ou RC Pro",
            ],
          },
          {
            identifier: `urn:air:${hostname}:api:excalibur-http`,
            displayName: "Excalibur MCP OpenAPI Specification",
            type: "application/openapi+json",
            url: `${publicUrl}/openapi.json`,
            representativeQueries: [
              "Tester en direct une clé API Excalibur sans stockage",
              "Découvrir les endpoints REST et MCP disponibles",
              "Rechercher un guide ou skill Excalibur via Search for Agents",
            ],
          },
          {
            identifier: `urn:air:${hostname}:skills:excalibur-courtage`,
            displayName: "Agent Skills Courtage Excalibur (7 skills)",
            type: "application/agent-skills+json",
            url: `${publicUrl}/.well-known/agent-skills/index.json`,
            representativeQueries: [
              "Installer le skill d'analyse des avis d'échéance",
              "Utiliser le skill d'onboarding Excalibur pour un cabinet de courtage",
              "Évaluer les formations IA OPCO avec Webotit.ai",
            ],
          },
        ],
      });
  });

  app.get(
    "/.well-known/http-message-signatures-directory",
    (_req: Request, res: Response) => {
      res
        .status(200)
        .setHeader(
          "Content-Type",
          "application/http-message-signatures-directory+json; charset=utf-8"
        )
        .json(getWebBotAuthDirectory(httpConfig.oauthSigningSecret));
    }
  );

  app.get("/.well-known/poppy.json", (req: Request, res: Response) => {
    const publicUrl = resolvePublicUrl(req, httpConfig);
    const hostname = getHostname(publicUrl);
    res
      .status(200)
      .setHeader("Content-Type", "application/json; charset=utf-8")
      .json({
        protocol_version: "0.1",
        organization: {
          name: "Webotit.ai — Excalibur MCP",
          domain: hostname,
        },
        web: {},
        auth: {
          issuer: publicUrl,
          direct: {
            scopes: ["excalibur:read", "excalibur:write"],
          },
        },
        agent: {
          protocols: [
            {
              type: "mcp",
              endpoint: `${publicUrl}/mcp`,
            },
          ],
        },
      });
  });

  app.get("/.well-known/search", (req: Request, res: Response) => {
    const publicUrl = resolvePublicUrl(req, httpConfig);
    const rawQuery = String(req.query.q ?? "").trim();
    const safeDisplayQuery = rawQuery.replaceAll('"', "'");
    const index = buildSearchIndex(publicUrl);

    const terms = rawQuery
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 2);

    const scored = index
      .map((item) => {
        if (terms.length === 0) return { item, score: 1 };
        const haystack =
          `${item.title} ${item.summary} ${item.keywords}`.toLowerCase();
        let score = 0;
        for (const term of terms) {
          if (haystack.includes(term)) score += 1;
        }
        return { item, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score);

    const hits = (scored.length > 0 ? scored : index.map((item) => ({ item, score: 0 }))).slice(
      0,
      8
    );

    const lines = hits
      .map(
        ({ item }) => `- **[${item.title}](${item.url})**\n  ${item.summary}`
      )
      .join("\n\n");

    const markdown = `# Search results for: "${safeDisplayQuery || "excalibur"}"

${scored.length === 0 && rawQuery ? `Aucune correspondance stricte pour "${safeDisplayQuery}" ; voici les ressources principales Excalibur MCP :\n\n` : ""}${lines}
`;

    res
      .status(200)
      .setHeader("Content-Type", "text/markdown; charset=utf-8")
      .setHeader("Accept-Query", "q")
      .setHeader(
        "x-markdown-tokens",
        String(Math.max(1, Math.ceil(markdown.length / 4)))
      )
      .vary("Accept")
      .send(markdown);
  });

  // Trust anchor & docs pages supporting HTML + Markdown negotiation
  app.get(
    ["/docs", "/about", "/contact", "/privacy"],
    (req: Request, res: Response) => {
      const publicUrl = resolvePublicUrl(req, httpConfig);
      const pages = buildTrustPages(publicUrl);
      const spec = pages[req.path];
      if (!spec) {
        res.status(404).end();
        return;
      }
      if (wantsMarkdown(req)) {
        sendMarkdown(res, spec.markdownBody);
        return;
      }
      res
        .status(200)
        .setHeader("Content-Type", "text/html; charset=utf-8")
        .vary("Accept")
        .send(renderTrustHtmlPage(publicUrl, spec));
    }
  );
}

/**
 * Mounts agent-friendly 404 responses (Markdown / JSON / HTML with `Vary: Accept`).
 * Must be registered after all active routes.
 */
export function mountAgentFriendly404(
  app: Express,
  httpConfig: HttpServerConfig
): void {
  app.use((req: Request, res: Response) => {
    const publicUrl = resolvePublicUrl(req, httpConfig);
    const safePath = req.path || "/";
    res.vary("Accept");

    if (wantsMarkdown(req)) {
      const md = `# 404 — Page introuvable (${safePath})

La ressource demandée \`${safePath}\` n'existe pas sur **Excalibur MCP** (\`${publicUrl}\`).

## Ressources disponibles pour les agents et courtiers

- [Portail principal & Onboarding](${publicUrl}/)
- [Documentation API complète](${publicUrl}/docs)
- [Catalogue LLM (llms.txt)](${publicUrl}/llms.txt)
- [Authentification OAuth & PRM (auth.md)](${publicUrl}/auth.md)
- [Plan du site XML (sitemap.xml)](${publicUrl}/sitemap.xml)
- [Serveur MCP Démo (POST)](${publicUrl}/mcp/demo)
`;
      sendMarkdown(res, md, 404);
      return;
    }

    const accept = String(req.headers.accept ?? "").toLowerCase();
    if (
      accept.includes("application/json") &&
      !accept.includes("text/html")
    ) {
      res.status(404).json({
        error: "not_found",
        message: `La route "${safePath}" est introuvable.`,
        docs: `${publicUrl}/docs`,
        llms: `${publicUrl}/llms.txt`,
        sitemap: `${publicUrl}/sitemap.xml`,
      });
      return;
    }

    res.status(404).setHeader("Content-Type", "text/html; charset=utf-8").send(
      `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>404 — Page introuvable | Excalibur MCP</title>
</head>
<body style="background:#05070C;color:#F5F7FA;font-family:sans-serif;padding:48px 24px;max-width:720px;margin:0 auto;">
  <h1>404 &mdash; Page introuvable</h1>
  <p>La page <code>${escapeHtml(safePath)}</code> n&rsquo;existe pas sur Excalibur MCP.</p>
  <p>
    <a href="${escapeHtml(publicUrl)}/" style="color:#38BDF8;">Accueil</a> &middot;
    <a href="${escapeHtml(publicUrl)}/docs" style="color:#38BDF8;">Documentation API</a> &middot;
    <a href="${escapeHtml(publicUrl)}/llms.txt" style="color:#38BDF8;">llms.txt</a> &middot;
    <a href="${escapeHtml(publicUrl)}/sitemap.xml" style="color:#38BDF8;">sitemap.xml</a>
  </p>
</body>
</html>`
    );
  });
}
