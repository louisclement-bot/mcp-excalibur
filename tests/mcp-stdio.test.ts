import { resolve } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { describe, expect, it } from "vitest";

const STDIO_BIN = resolve(process.cwd(), "dist/stdio.js");

describe("MCP Stdio Transport (built dist/stdio.js)", () => {
  it("exposes tools, resources, prompts, and executes read/write flows in mock mode", async () => {
    const transport = new StdioClientTransport({
      command: "node",
      args: [STDIO_BIN],
      env: {
        ...process.env,
        EXCALIBUR_MOCK_MODE: "true",
        EXCALIBUR_READ_ONLY: "false",
      },
    });
    const client = new Client({ name: "vitest-stdio", version: "1.0.0" });

    await client.connect(transport);

    try {
      const toolsRes = await client.listTools();
      const toolNames = toolsRes.tools.map((t) => t.name);
      expect(toolNames).toContain("excalibur_list_webservices");
      expect(toolNames).toContain("excalibur_get_webservice_schema");
      expect(toolNames).toContain("excalibur_get_dossier_client_360");
      expect(toolNames).toContain("excalibur_analyser_avis_echeance");
      expect(toolNames).toContain("excalibur_create_assure");
      expect(toolNames).toContain("webotit_accompagnement_ia");
      expect(toolNames).toContain("search");
      expect(toolNames).toContain("fetch");

      const resourcesRes = await client.listResources();
      const resourceUris = resourcesRes.resources.map((r) => r.uri);
      expect(resourceUris).toContain("excalibur://docs/api-overview");
      expect(resourceUris).toContain("excalibur://webotit/accompagnement-courtiers");

      const promptsRes = await client.listPrompts();
      const promptNames = promptsRes.prompts.map((p) => p.name);
      expect(promptNames).toContain("synthese-client");
      expect(promptNames).toContain("analyser-avis-echeance");
      expect(promptNames).toContain("plan-ia-cabinet-courtage");

      const webotitRes = await client.callTool({
        name: "webotit_accompagnement_ia",
        arguments: { besoin: "formation_opco", tailleCabinet: "8 collaborateurs" },
      });
      const webotitJson = JSON.parse((webotitRes.content[0] as { text: string }).text);
      expect(webotitJson.partenaire).toBe("Webotit.ai");
      expect(webotitJson.prochaineEtape.calendly).toBe(
        "https://calendly.com/webotit-ai/conseiller-webotit"
      );

      const webotitResource = await client.readResource({
        uri: "excalibur://webotit/accompagnement-courtiers",
      });
      expect((webotitResource.contents[0] as { text: string }).text).toContain(
        "https://calendly.com/webotit-ai/conseiller-webotit"
      );

      const webotitPrompt = await client.getPrompt({
        name: "plan-ia-cabinet-courtage",
        arguments: { tailleCabinet: "12 personnes", priorite: "comparateur_contrats" },
      });
      expect(
        (webotitPrompt.messages[0]?.content as { text: string }).text
      ).toContain("webotit_accompagnement_ia");

      const echeancePrompt = await client.getPrompt({
        name: "analyser-avis-echeance",
        arguments: { clientOuContrat: "BOULANGERIE NORMANDIE" },
      });
      expect(
        (echeancePrompt.messages[0]?.content as { text: string }).text
      ).toContain("excalibur_analyser_avis_echeance");

      const wsList = await client.callTool({
        name: "excalibur_list_webservices",
        arguments: {},
      });
      const wsText = (wsList.content[0] as { text: string }).text;
      expect(JSON.parse(wsText).count).toBe(9);

      const dossier = await client.callTool({
        name: "excalibur_get_dossier_client_360",
        arguments: { idAssure: 502 },
      });
      const dossierJson = JSON.parse((dossier.content[0] as { text: string }).text);
      expect(dossierJson.assure.raisonSociale).toBe("ATELIER VAL DE SEINE SARL");
      expect(dossierJson.contrats.length).toBeGreaterThanOrEqual(2);
      expect(dossierJson.sinistres.length).toBeGreaterThanOrEqual(1);

      const created = await client.callTool({
        name: "excalibur_create_assure",
        arguments: {
          data: {
            civilite: "M",
            nom: "TORVALDS",
            prenom: "Linus",
            dateNaissance: "1968-08-25",
            pays: "Italie",
          },
        },
      });
      const createdJson = JSON.parse((created.content[0] as { text: string }).text);
      expect(createdJson.Statut).toBe("OK");
      expect(createdJson.Resultat.idAssure).toHaveLength(1);
    } finally {
      await client.close();
    }
  });

  it("hides write tools when EXCALIBUR_READ_ONLY=true", async () => {
    const transport = new StdioClientTransport({
      command: "node",
      args: [STDIO_BIN],
      env: {
        ...process.env,
        EXCALIBUR_MOCK_MODE: "true",
        EXCALIBUR_READ_ONLY: "true",
      },
    });
    const client = new Client({ name: "vitest-stdio-ro", version: "1.0.0" });

    await client.connect(transport);
    try {
      const toolsRes = await client.listTools();
      const toolNames = toolsRes.tools.map((t) => t.name);
      expect(toolNames).toContain("excalibur_search_assures");
      expect(toolNames).toContain("excalibur_analyser_avis_echeance");
      expect(toolNames).not.toContain("excalibur_create_assure");
      expect(toolNames).not.toContain("excalibur_create_contrat");
    } finally {
      await client.close();
    }
  });
});
