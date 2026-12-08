#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadExcaliburConfig } from "./config.js";
import { ExcaliburClient } from "./excalibur/client.js";
import { createExcaliburMcpServer } from "./mcp/server.js";

async function main(): Promise<void> {
  const config = loadExcaliburConfig();
  const client = new ExcaliburClient(config);
  const server = createExcaliburMcpServer(client);
  const transport = new StdioServerTransport();

  await server.connect(transport);
  console.error(
    `[mcp-excalibur] Serveur stdio démarré (mockMode=${config.mockMode}, readOnly=${config.readOnly}, entite=${config.entite})`
  );
}

main().catch((err) => {
  console.error("[mcp-excalibur] Erreur fatale stdio:", err);
  process.exit(1);
});
