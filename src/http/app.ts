import { createHash, timingSafeEqual } from "node:crypto";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import cors from "cors";
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import type { ExcaliburConfig, HttpServerConfig } from "../config.js";
import { ExcaliburClient } from "../excalibur/client.js";
import { createExcaliburMcpServer } from "../mcp/server.js";
import { renderLandingPage } from "./landing.js";
import { McpOAuthProvider, resolvePublicUrl } from "./oauth.js";

const GITHUB_URL = "https://github.com/louisclement-bot/mcp-excalibur";

function safeTokenMatch(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

async function handleStreamableMcpRequest(
  mcpClient: ExcaliburClient,
  req: Request,
  res: Response
): Promise<void> {
  const server = createExcaliburMcpServer(mcpClient);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  res.on("close", () => {
    void transport.close();
    void server.close();
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error("[mcp-excalibur] Erreur HTTP MCP:", err);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: {
          code: -32603,
          message: "Internal server error",
        },
        id: null,
      });
    }
  }
}

/**
 * Builds the Express application exposing the landing page (`/`),
 * Streamable HTTP (`/mcp` and zero-auth `/mcp/demo`), `/health`,
 * and stateless OAuth 2.1 endpoints for Claude.ai and ChatGPT connectors.
 */
export function createHttpApp(
  client: ExcaliburClient,
  httpConfig: HttpServerConfig
): Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use(
    cors({
      origin: httpConfig.allowedOrigins.includes("*")
        ? true
        : httpConfig.allowedOrigins,
      exposedHeaders: ["Mcp-Session-Id", "WWW-Authenticate"],
    })
  );
  app.use(express.json({ limit: "4mb" }));
  app.use(express.urlencoded({ extended: false }));

  // DNS rebinding protection: validate Origin header when present
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (!origin || httpConfig.allowedOrigins.includes("*")) {
      next();
      return;
    }
    if (!httpConfig.allowedOrigins.includes(origin)) {
      res.status(403).json({
        jsonrpc: "2.0",
        error: {
          code: -32000,
          message: `Origin "${origin}" non autorisée.`,
        },
        id: null,
      });
      return;
    }
    next();
  });

  app.get("/", (req, res) => {
    const publicUrl = resolvePublicUrl(req, httpConfig);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(
      renderLandingPage({
        publicUrl,
        githubUrl: GITHUB_URL,
        demoMode: client.config.mockMode,
      })
    );
  });

  app.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "mcp-excalibur",
      mockMode: client.config.mockMode,
      readOnly: client.config.readOnly,
      authMode: httpConfig.authMode,
    });
  });

  let oauthProvider: McpOAuthProvider | undefined;
  if (httpConfig.authMode === "oauth") {
    oauthProvider = new McpOAuthProvider(httpConfig);
    oauthProvider.mountRoutes(app);
  }

  const authenticateMcp = (req: Request, res: Response, next: NextFunction) => {
    if (httpConfig.authMode === "none") {
      next();
      return;
    }

    const authHeader = req.headers.authorization ?? "";
    const match = /^Bearer\s+(.+)$/i.exec(authHeader);
    const token = match?.[1]?.trim();

    if (httpConfig.authMode === "bearer") {
      if (!token || !httpConfig.authToken || !safeTokenMatch(token, httpConfig.authToken)) {
        res
          .status(401)
          .setHeader("WWW-Authenticate", 'Bearer realm="mcp-excalibur"')
          .json({ error: "unauthorized", message: "Jeton Bearer invalide ou manquant." });
        return;
      }
      next();
      return;
    }

    if (httpConfig.authMode === "oauth") {
      const publicUrl = resolvePublicUrl(req, httpConfig);
      const verified = token ? oauthProvider?.verifyAccessToken(token, publicUrl) : null;
      if (!verified) {
        res
          .status(401)
          .setHeader(
            "WWW-Authenticate",
            `Bearer resource_metadata="${publicUrl}/.well-known/oauth-protected-resource"`
          )
          .json({ error: "unauthorized", message: "Jeton OAuth manquant ou expiré." });
        return;
      }
      res.locals.tenantConfig = verified.tenantConfig;
      next();
    }
  };

  const demoClient = new ExcaliburClient({
    mockMode: true,
    baseUrl: "https://mock.excalibur-cloud.fr/excalibur/ws",
    apiKeyHeader: "X-API-Key",
    apiKeyPrefix: "",
    idCloud: "DEMO1",
    entite: "DEMO",
    callMode: "endpoint",
    readOnly: false,
    timeoutMs: 30000,
  });

  app.post("/mcp/demo", async (req: Request, res: Response) => {
    await handleStreamableMcpRequest(demoClient, req, res);
  });

  const methodNotAllowedDemo = (_req: Request, res: Response) => {
    res
      .status(405)
      .setHeader("Allow", "POST")
      .json({
        jsonrpc: "2.0",
        error: {
          code: -32000,
          message: "Method not allowed. Ce serveur MCP Streamable HTTP fonctionne en mode stateless (POST /mcp/demo).",
        },
        id: null,
      });
  };

  app.get("/mcp/demo", methodNotAllowedDemo);
  app.delete("/mcp/demo", methodNotAllowedDemo);

  app.post("/mcp", authenticateMcp, async (req: Request, res: Response) => {
    const tenantConfig = res.locals.tenantConfig as ExcaliburConfig | undefined;
    const requestClient = tenantConfig ? new ExcaliburClient(tenantConfig) : client;
    await handleStreamableMcpRequest(requestClient, req, res);
  });

  const methodNotAllowedMcp = (_req: Request, res: Response) => {
    res
      .status(405)
      .setHeader("Allow", "POST")
      .json({
        jsonrpc: "2.0",
        error: {
          code: -32000,
          message: "Method not allowed. Ce serveur MCP Streamable HTTP fonctionne en mode stateless (POST /mcp).",
        },
        id: null,
      });
  };

  app.get("/mcp", authenticateMcp, methodNotAllowedMcp);
  app.delete("/mcp", authenticateMcp, methodNotAllowedMcp);

  return app;
}
