import { createHash } from "node:crypto";
import { loadExcaliburConfig, loadHttpServerConfig } from "../src/config.js";
import { ExcaliburClient } from "../src/excalibur/client.js";
import { createHttpApp } from "../src/http/app.js";

const previewFallbackSecret = createHash("sha256")
  .update(
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
      process.env.VERCEL_URL ||
      "mcp-excalibur-vercel-preview"
  )
  .digest("hex");

const envWithDefaults: NodeJS.ProcessEnv = {
  ...process.env,
  EXCALIBUR_MOCK_MODE:
    process.env.EXCALIBUR_MOCK_MODE ??
    (process.env.EXCALIBUR_BASE_URL ? "false" : "true"),
  MCP_AUTH_MODE: process.env.MCP_AUTH_MODE || "oauth",
  MCP_PUBLIC_URL: process.env.MCP_PUBLIC_URL || "auto",
  MCP_OAUTH_SIGNING_SECRET:
    process.env.MCP_OAUTH_SIGNING_SECRET || previewFallbackSecret,
  MCP_CREDENTIAL_SECRET:
    process.env.MCP_CREDENTIAL_SECRET ||
    process.env.MCP_OAUTH_SIGNING_SECRET ||
    previewFallbackSecret,
};

const excaliburConfig = loadExcaliburConfig(envWithDefaults);
const httpConfig = loadHttpServerConfig(envWithDefaults);
const client = new ExcaliburClient(excaliburConfig);
const app = createHttpApp(client, httpConfig);

export default app;
