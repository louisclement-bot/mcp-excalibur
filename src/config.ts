import { existsSync } from "node:fs";
import { resolve } from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

let envLoaded = false;

/**
 * Loads `.env` once without writing anything to stdout (critical for stdio MCP).
 */
export function ensureEnvLoaded(): void {
  if (envLoaded) return;
  envLoaded = true;
  const envPath = resolve(process.cwd(), ".env");
  if (existsSync(envPath)) {
    dotenv.config({ path: envPath, quiet: true });
  }
}

function parseBool(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined || value.trim() === "") return defaultValue;
  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}

export interface ExcaliburConfig {
  mockMode: boolean;
  baseUrl: string;
  apiKey?: string;
  apiKeyHeader: string;
  apiKeyPrefix: string;
  userToken?: string;
  serviceToken?: string;
  idCloud: string;
  entite: string;
  callMode: "endpoint" | "parameter";
  readOnly: boolean;
  timeoutMs: number;
}

export interface HttpServerConfig {
  port: number;
  host: string;
  publicUrl: string;
  authMode: "none" | "bearer" | "oauth";
  authToken?: string;
  oauthAccessPassword?: string;
  oauthSigningSecret: string;
  credentialSecret?: string;
  allowedOrigins: string[];
}

const ExcaliburSchema = z
  .object({
    mockMode: z.boolean(),
    baseUrl: z.string(),
    apiKey: z.string().optional(),
    apiKeyHeader: z.string().min(1),
    apiKeyPrefix: z.string(),
    userToken: z.string().optional(),
    serviceToken: z.string().optional(),
    idCloud: z.string(),
    entite: z.string(),
    callMode: z.enum(["endpoint", "parameter"]),
    readOnly: z.boolean(),
    timeoutMs: z.number().int().positive(),
  })
  .superRefine((cfg, ctx) => {
    if (!cfg.mockMode) {
      if (!cfg.baseUrl || !/^https?:\/\//i.test(cfg.baseUrl)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["baseUrl"],
          message:
            "EXCALIBUR_BASE_URL must be a valid http(s) URL (e.g. https://host/excalibur/ws) when EXCALIBUR_MOCK_MODE is false.",
        });
      }
      if (!cfg.idCloud) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["idCloud"],
          message: "EXCALIBUR_ID_CLOUD is required when EXCALIBUR_MOCK_MODE is false.",
        });
      }
      if (!cfg.entite) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["entite"],
          message: "EXCALIBUR_ENTITE is required when EXCALIBUR_MOCK_MODE is false.",
        });
      }
    }
  });

/**
 * Reads and validates Excalibur API configuration from environment variables.
 */
export function loadExcaliburConfig(
  env: NodeJS.ProcessEnv = process.env
): ExcaliburConfig {
  if (env === process.env) {
    ensureEnvLoaded();
  }

  const mockMode = parseBool(env.EXCALIBUR_MOCK_MODE, false);
  const rawBaseUrl = (env.EXCALIBUR_BASE_URL ?? "").trim().replace(/\/+$/, "");
  const baseUrl =
    rawBaseUrl || (mockMode ? "https://mock.excalibur-cloud.fr/excalibur/ws" : "");

  const timeoutRaw = Number.parseInt(env.EXCALIBUR_TIMEOUT_MS ?? "30000", 10);
  const timeoutMs = Number.isFinite(timeoutRaw) && timeoutRaw > 0 ? timeoutRaw : 30000;

  const callModeRaw = (env.EXCALIBUR_CALL_MODE ?? "endpoint").trim().toLowerCase();
  const callMode = callModeRaw === "parameter" ? "parameter" : "endpoint";

  return ExcaliburSchema.parse({
    mockMode,
    baseUrl,
    apiKey: env.EXCALIBUR_API_KEY?.trim() || undefined,
    apiKeyHeader: env.EXCALIBUR_API_KEY_HEADER?.trim() || "X-API-Key",
    apiKeyPrefix: env.EXCALIBUR_API_KEY_PREFIX ?? "",
    userToken: env.EXCALIBUR_USER_TOKEN?.trim() || undefined,
    serviceToken: env.EXCALIBUR_SERVICE_TOKEN?.trim() || undefined,
    idCloud: env.EXCALIBUR_ID_CLOUD?.trim() || (mockMode ? "DEMO1" : ""),
    entite: env.EXCALIBUR_ENTITE?.trim() || (mockMode ? "DEMO" : ""),
    callMode,
    readOnly: parseBool(env.EXCALIBUR_READ_ONLY, false),
    timeoutMs,
  });
}

/**
 * Reads and validates HTTP / Streamable HTTP & OAuth server configuration.
 */
export function loadHttpServerConfig(
  env: NodeJS.ProcessEnv = process.env
): HttpServerConfig {
  if (env === process.env) {
    ensureEnvLoaded();
  }

  const portRaw = Number.parseInt(env.PORT ?? "3000", 10);
  const port = Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 3000;
  const host = env.HOST?.trim() || "127.0.0.1";
  const publicUrl = (
    env.MCP_PUBLIC_URL?.trim() || `http://${host === "0.0.0.0" ? "127.0.0.1" : host}:${port}`
  ).replace(/\/+$/, "");

  const authModeRaw = (env.MCP_AUTH_MODE ?? "none").trim().toLowerCase();
  const authMode =
    authModeRaw === "bearer" || authModeRaw === "oauth" ? authModeRaw : "none";

  const authToken = env.MCP_AUTH_TOKEN?.trim() || undefined;
  const oauthAccessPassword = env.MCP_OAUTH_ACCESS_PASSWORD?.trim() || undefined;

  if (authMode === "bearer" && !authToken) {
    throw new Error("MCP_AUTH_TOKEN is required when MCP_AUTH_MODE=bearer.");
  }

  const allowedOriginsRaw = (env.MCP_ALLOWED_ORIGINS ?? "*").trim();
  const allowedOrigins =
    allowedOriginsRaw === "*"
      ? ["*"]
      : allowedOriginsRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

  const oauthSigningSecret =
    env.MCP_OAUTH_SIGNING_SECRET?.trim() ||
    `ephemeral-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const credentialSecret =
    env.MCP_CREDENTIAL_SECRET?.trim() || oauthSigningSecret;

  return {
    port,
    host,
    publicUrl,
    authMode,
    authToken,
    oauthAccessPassword,
    oauthSigningSecret,
    credentialSecret,
    allowedOrigins,
  };
}
