import { isIPv4 } from "node:net";
import type { ExcaliburConfig } from "../config.js";
import { ExcaliburApiError, ExcaliburClient } from "../excalibur/client.js";
import type { WebServiceInfo } from "../excalibur/types.js";

export interface TestConnectionInput {
  baseUrl?: string;
  apiKey?: string;
  idCloud?: string;
  entite?: string;
  apiKeyHeader?: string;
  apiKeyPrefix?: string;
  callMode?: string;
}

export interface TestConnectionSuccess {
  ok: true;
  detectedBaseUrl: string;
  detectedHeader: string;
  detectedPrefix: string;
  webservicesCount: number;
  webservices: WebServiceInfo[];
  entiteValid: boolean;
  latencyMs: number;
  message: string;
}

export interface TestConnectionFailure {
  ok: false;
  errorCode: string;
  title: string;
  message: string;
  suggestion: string;
}

export type TestConnectionResult = TestConnectionSuccess | TestConnectionFailure;

export interface ConnectionProbeOutcome {
  httpStatus: number;
  result: TestConnectionResult;
}

interface HeaderCandidate {
  header: string;
  prefix: string;
}

function sanitizeSecret(text: string, apiKey: string | undefined): string {
  if (!apiKey || apiKey.length < 3) return text;
  return text.split(apiKey).join("***");
}

function isForbiddenIpv4(ip: string): boolean {
  const octets = ip.split(".").map((n) => Number.parseInt(n, 10));
  if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = octets;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

function isForbiddenHost(rawHostname: string): boolean {
  const host = rawHostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return true;

  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "::" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    return true;
  }

  if (isIPv4(host)) {
    return isForbiddenIpv4(host);
  }

  if (host.includes(":")) {
    const mappedV4 = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(host);
    if (mappedV4?.[1] && isIPv4(mappedV4[1])) {
      return isForbiddenIpv4(mappedV4[1]);
    }
    if (host.startsWith("fc") || host.startsWith("fd")) return true;
    if (/^fe[89ab]/i.test(host)) return true;
    return false;
  }

  return false;
}

export function validateExcaliburTestUrl(
  rawUrl: string
):
  | { ok: true; parsed: URL; cleanBaseUrl: string }
  | { ok: false; failure: TestConnectionFailure } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      ok: false,
      failure: {
        ok: false,
        errorCode: "MISSING_BASE_URL",
        title: "URL Excalibur manquante",
        message: "Veuillez saisir l'URL de vos webservices Excalibur.",
        suggestion:
          "Exemple attendu : https://moncabinet.excalibur-cloud.fr/excalibur/ws",
      },
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      failure: {
        ok: false,
        errorCode: "INVALID_URL",
        title: "Format d'URL invalide",
        message: "L'adresse saisie n'est pas une URL web valide.",
        suggestion:
          "Vérifiez qu'elle commence bien par https:// sans espace ni caractère superflu.",
      },
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const allowLocalTest = process.env.EXCALIBUR_ALLOW_LOCAL_TEST === "true";
  const isLocalHost = host === "127.0.0.1" || host === "localhost";

  if (
    allowLocalTest &&
    isLocalHost &&
    (parsed.protocol === "http:" || parsed.protocol === "https:")
  ) {
    return {
      ok: true,
      parsed,
      cleanBaseUrl: parsed.toString().replace(/\/+$/, ""),
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      ok: false,
      failure: {
        ok: false,
        errorCode: "HTTPS_REQUIRED",
        title: "Protocole HTTPS obligatoire",
        message:
          "Seules les URL HTTPS sécurisées sont autorisées pour protéger vos accès Excalibur.",
        suggestion:
          "Utilisez une URL en https:// (ex: https://moncabinet.excalibur-cloud.fr/excalibur/ws).",
      },
    };
  }

  if (isForbiddenHost(host)) {
    return {
      ok: false,
      failure: {
        ok: false,
        errorCode: "SSRF_BLOCKED",
        title: "Adresse réseau non autorisée",
        message:
          "Les adresses locales, internes ou privées ne peuvent pas être interrogées depuis ce testeur.",
        suggestion:
          "Saisissez l'URL HTTPS publique de votre serveur Excalibur (fournie par Net-Consult).",
      },
    };
  }

  return {
    ok: true,
    parsed,
    cleanBaseUrl: parsed.toString().replace(/\/+$/, ""),
  };
}

function buildUrlCandidates(parsed: URL, cleanBaseUrl: string): string[] {
  const hasWsPath = parsed.pathname.toLowerCase().includes("/excalibur/ws");
  if (hasWsPath) {
    return [cleanBaseUrl];
  }
  return [cleanBaseUrl, `${cleanBaseUrl}/excalibur/ws`];
}

function buildHeaderCandidates(
  apiKeyHeader: string | undefined,
  apiKeyPrefix: string | undefined
): HeaderCandidate[] {
  const rawHeader = (apiKeyHeader ?? "").trim();
  const rawPrefix = apiKeyPrefix ?? "";

  const candidates: HeaderCandidate[] = [];
  const seen = new Set<string>();
  const add = (header: string, prefix: string) => {
    const key = `${header.toLowerCase()}|${prefix}`;
    if (!seen.has(key)) {
      seen.add(key);
      candidates.push({ header, prefix });
    }
  };

  if (rawHeader && rawHeader.toLowerCase() !== "auto") {
    add(rawHeader, rawPrefix);
  } else {
    add("X-API-Key", rawPrefix);
  }

  add("X-API-Key", "");
  add("Authorization", "Bearer ");
  add("apikey", "");

  return candidates;
}

function isAuthError(err: ExcaliburApiError): boolean {
  if (err.statusCode === 401 || err.statusCode === 403) return true;
  const msg = err.message.toLowerCase();
  return (
    msg.includes("401") ||
    msg.includes("403") ||
    msg.includes("unauthorized") ||
    msg.includes("forbidden") ||
    msg.includes("api key") ||
    msg.includes("apikey") ||
    msg.includes("clé api")
  );
}

/**
 * Tests a broker's Excalibur connection without persisting any credentials.
 * Validates URL against SSRF, normalizes `/excalibur/ws`, auto-detects API key headers,
 * and verifies `listWebServices()` + `STD_ASSURE` (`action: 51`) for `IDCloud` & `entite`.
 */
export async function testExcaliburConnection(
  input: TestConnectionInput
): Promise<ConnectionProbeOutcome> {
  const startedAt = Date.now();
  const rawBaseUrl = String(input.baseUrl ?? "").trim();
  const idCloud = String(input.idCloud ?? "").trim();
  const entite = String(input.entite ?? "").trim();
  const apiKey = String(input.apiKey ?? "").trim() || undefined;
  const callMode: "endpoint" | "parameter" =
    String(input.callMode ?? "").trim().toLowerCase() === "parameter"
      ? "parameter"
      : "endpoint";

  const urlCheck = validateExcaliburTestUrl(rawBaseUrl);
  if (!urlCheck.ok) {
    return { httpStatus: 400, result: urlCheck.failure };
  }

  if (!idCloud) {
    return {
      httpStatus: 400,
      result: {
        ok: false,
        errorCode: "MISSING_ID_CLOUD",
        title: "IDCloud manquant",
        message: "Le paramètre IDCloud (5 caractères) est obligatoire.",
        suggestion:
          "Vérifiez votre licence Cloud Excalibur ou demandez l'IDCloud à Net-Consult.",
      },
    };
  }

  if (!entite) {
    return {
      httpStatus: 400,
      result: {
        ok: false,
        errorCode: "MISSING_ENTITE",
        title: "Entité Excalibur manquante",
        message: "Le nom de l'entité (base de données Excalibur) est obligatoire.",
        suggestion:
          "Saisissez le code entité de votre cabinet (ex : CABINET ou TARIFICATEUR).",
      },
    };
  }

  const urlCandidates = buildUrlCandidates(urlCheck.parsed, urlCheck.cleanBaseUrl);
  const headerCandidates = buildHeaderCandidates(
    input.apiKeyHeader,
    input.apiKeyPrefix
  );

  let lastFailure: TestConnectionFailure | undefined;

  for (const candidateUrl of urlCandidates) {
    for (const candidateHeader of headerCandidates) {
      const cfg: ExcaliburConfig = {
        mockMode: false,
        baseUrl: candidateUrl,
        apiKey,
        apiKeyHeader: candidateHeader.header,
        apiKeyPrefix: candidateHeader.prefix,
        idCloud,
        entite,
        callMode,
        readOnly: true,
        timeoutMs: 8000,
      };

      const client = new ExcaliburClient(cfg);

      let webservices: WebServiceInfo[];
      try {
        webservices = await client.listWebServices();
      } catch (err) {
        if (err instanceof ExcaliburApiError) {
          const safeMsg = sanitizeSecret(err.message, apiKey);
          if (isAuthError(err)) {
            lastFailure = {
              ok: false,
              errorCode: "AUTH_FAILED",
              title: "Clé API ou authentification refusée",
              message: `Le serveur Excalibur a refusé l'accès (${safeMsg}).`,
              suggestion:
                "Vérifiez la clé dans Excalibur (Configuration → Paramétrage global → Global → Paramétrage registre → WEBSERVICE.EXCALIBUR.APIKEY).",
            };
            continue;
          }
          if (err.statusCode === 404) {
            lastFailure = {
              ok: false,
              errorCode: "ENDPOINT_NOT_FOUND",
              title: "Webservices Excalibur introuvables sur cette URL",
              message: `L'adresse testée a répondu HTTP 404 (${safeMsg}).`,
              suggestion:
                "Vérifiez que l'URL pointe bien vers .../excalibur/ws et que les webservices standards sont activés.",
            };
            break;
          }
          lastFailure = {
            ok: false,
            errorCode: "EXCALIBUR_UNREACHABLE",
            title: "Impossible de joindre le serveur Excalibur",
            message: safeMsg,
            suggestion:
              "Vérifiez l'URL HTTPS, les pare-feux éventuels ou demandez à Net-Consult de confirmer l'accès.",
          };
          break;
        }

        lastFailure = {
          ok: false,
          errorCode: "UNKNOWN_ERROR",
          title: "Erreur lors du test de connexion",
          message: sanitizeSecret(
            err instanceof Error ? err.message : String(err),
            apiKey
          ),
          suggestion: "Vérifiez les informations saisies et réessayez.",
        };
        break;
      }

      // listWebServices succeeded; verify IDCloud + entite using read-only action 51 on STD_ASSURE
      try {
        await client.getDocumentation("STD_ASSURE", entite);
      } catch (err) {
        const safeMsg = sanitizeSecret(
          err instanceof Error ? err.message : String(err),
          apiKey
        );
        return {
          httpStatus: 200,
          result: {
            ok: false,
            errorCode: "INVALID_ENTITE_OR_IDCLOUD",
            title: "Entité ou IDCloud non reconnu par Excalibur",
            message: `Les webservices répondent, mais l'appel de contrôle STD_ASSURE a échoué : ${safeMsg}`,
            suggestion:
              "Vérifiez l'orthographe exacte de votre Entité et de votre IDCloud (5 caractères).",
          },
        };
      }

      const latencyMs = Date.now() - startedAt;
      return {
        httpStatus: 200,
        result: {
          ok: true,
          detectedBaseUrl: candidateUrl,
          detectedHeader: candidateHeader.header,
          detectedPrefix: candidateHeader.prefix,
          webservicesCount: webservices.length,
          webservices,
          entiteValid: true,
          latencyMs,
          message: `Connexion validée en ${latencyMs} ms : ${webservices.length} webservices détectés, entité "${entite}" confirmée.`,
        },
      };
    }
  }

  return {
    httpStatus: 200,
    result: lastFailure ?? {
      ok: false,
      errorCode: "CONNECTION_FAILED",
      title: "Connexion Excalibur impossible",
      message: "Aucune combinaison d'URL et de header n'a permis d'établir la connexion.",
      suggestion:
        "Vérifiez votre URL, votre clé API (WEBSERVICE.EXCALIBUR.APIKEY), votre IDCloud et votre Entité.",
    },
  };
}
