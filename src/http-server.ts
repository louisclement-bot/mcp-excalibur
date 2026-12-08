#!/usr/bin/env node
import { loadExcaliburConfig, loadHttpServerConfig } from "./config.js";
import { ExcaliburClient } from "./excalibur/client.js";
import { createHttpApp } from "./http/app.js";

async function main(): Promise<void> {
  const excaliburConfig = loadExcaliburConfig();
  const httpConfig = loadHttpServerConfig();
  const client = new ExcaliburClient(excaliburConfig);
  const app = createHttpApp(client, httpConfig);

  app.listen(httpConfig.port, httpConfig.host, () => {
    console.error(
      `[mcp-excalibur] Serveur Streamable HTTP actif sur http://${httpConfig.host}:${httpConfig.port}/mcp (publicUrl=${httpConfig.publicUrl}, authMode=${httpConfig.authMode}, mockMode=${excaliburConfig.mockMode}, readOnly=${excaliburConfig.readOnly})`
    );
  });
}

main().catch((err) => {
  console.error("[mcp-excalibur] Erreur fatale HTTP:", err);
  process.exit(1);
});
