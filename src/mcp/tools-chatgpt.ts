import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { ExcaliburClient } from "../excalibur/client.js";
import { EXCALIBUR_ACTIONS } from "../excalibur/types.js";
import { extractDatas, withToolResult } from "./helpers.js";

const READ_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
} as const;

/**
 * Registers ChatGPT Connectors / Deep Research compatibility tools (`search` and `fetch`).
 */
export function registerChatGptTools(
  server: McpServer,
  client: ExcaliburClient
): void {
  server.registerTool(
    "search",
    {
      title: "Recherche unifiée Excalibur (compatible ChatGPT Connectors)",
      description:
        "Recherche transversale dans Excalibur (assurés, contrats, sinistres, quittances) retournant des résultats normalisés { id, title, url } exploitables par `fetch`.",
      inputSchema: {
        query: z
          .string()
          .min(1)
          .describe("Terme de recherche (nom client, n° police, compagnie, n° sinistre, quittance...)"),
      },
      annotations: READ_ANNOTATIONS,
    },
    async ({ query }) =>
      withToolResult(async () => {
        const q = query.trim();
        const qLower = q.toLowerCase();
        const results: Array<{ id: string; title: string; url: string }> = [];

        const [assuresRes, contratsRes, sinistresRes, quittancesRes, gedFichiersRes] =
          await Promise.allSettled([
            client.call("STD_ASSURE", EXCALIBUR_ACTIONS.READ, {
              params: { recherche: { type: "nom", nom: q } },
            }),
            client.call("STD_CONTRAT", EXCALIBUR_ACTIONS.READ, {}),
            client.call("STD_SINISTRE", EXCALIBUR_ACTIONS.READ, {}),
            client.call("STD_QUITTANCE", EXCALIBUR_ACTIONS.READ, {}),
            client.call("STD_GED_FICHIER", EXCALIBUR_ACTIONS.READ, {}),
          ]);

        if (assuresRes.status === "fulfilled") {
          for (const a of extractDatas(assuresRes.value.Resultat)) {
            const id = a.idAssure;
            const label =
              (a.raisonSociale as string) ||
              `${a.prenom ?? ""} ${a.nom ?? ""}`.trim() ||
              `Assuré #${id}`;
            results.push({
              id: `assure:${id}`,
              title: `Assuré #${id} — ${label} (${a.ville ?? ""})`,
              url: `excalibur://assure/${id}`,
            });
          }
        }

        if (contratsRes.status === "fulfilled") {
          for (const c of extractDatas(contratsRes.value.Resultat)) {
            if (JSON.stringify(c).toLowerCase().includes(qLower)) {
              const id = c.idContrat;
              const general = (c.general as Record<string, unknown> | undefined)
                ?.contrat as Record<string, unknown> | undefined;
              results.push({
                id: `contrat:${id}`,
                title: `Contrat #${id} — ${c.typeContrat ?? ""} (${general?.compagnie ?? ""} ${general?.numeroCompagnie ?? ""})`,
                url: `excalibur://contrat/${id}`,
              });
            }
          }
        }

        if (sinistresRes.status === "fulfilled") {
          for (const s of extractDatas(sinistresRes.value.Resultat)) {
            if (JSON.stringify(s).toLowerCase().includes(qLower)) {
              const id = s.idSinistre;
              results.push({
                id: `sinistre:${id}`,
                title: `Sinistre #${id} — ${s.numeroSinistre ?? ""} (${s.statut ?? ""})`,
                url: `excalibur://sinistre/${id}`,
              });
            }
          }
        }

        if (quittancesRes.status === "fulfilled") {
          for (const qt of extractDatas(quittancesRes.value.Resultat)) {
            if (JSON.stringify(qt).toLowerCase().includes(qLower)) {
              const id = qt.idQuittance;
              results.push({
                id: `quittance:${id}`,
                title: `Quittance #${id} — ${qt.numeroQuittance ?? ""} (${qt.statutReglement ?? ""} ${qt.montantTTC ?? ""}€)`,
                url: `excalibur://quittance/${id}`,
              });
            }
          }
        }

        if (gedFichiersRes.status === "fulfilled") {
          for (const f of extractDatas(gedFichiersRes.value.Resultat)) {
            if (JSON.stringify(f).toLowerCase().includes(qLower)) {
              const id = f.idFichier;
              results.push({
                id: `ged_fichier:${id}`,
                title: `Fichier GED #${id} — ${f.nomFichier ?? ""} (${f.categorie ?? ""})`,
                url: `excalibur://ged_fichier/${id}`,
              });
            }
          }
        }

        return { results: results.slice(0, 25) };
      })
  );

  server.registerTool(
    "fetch",
    {
      title: "Récupérer un dossier Excalibur par identifiant (compatible ChatGPT Connectors)",
      description:
        "Récupère le détail complet d'une fiche retournée par `search`. Format attendu : assure:<id>, contrat:<id>, quittance:<id>, sinistre:<id>, ged_dossier:<id> ou ged_fichier:<id>.",
      inputSchema: {
        id: z
          .string()
          .min(3)
          .describe("Identifiant préfixé, ex: assure:152, contrat:1001, sinistre:6001"),
      },
      annotations: READ_ANNOTATIONS,
    },
    async ({ id }) =>
      withToolResult(async () => {
        const [kind, rawNum] = id.split(":");
        const numericId = Number(rawNum);
        if (!kind || !Number.isFinite(numericId)) {
          throw new Error(
            `Identifiant invalide "${id}". Format attendu : assure:<id>, contrat:<id>, quittance:<id>, sinistre:<id>, ged_dossier:<id> ou ged_fichier:<id>.`
          );
        }

        const mapping: Record<
          string,
          { ws: string; paramKey: string; label: string }
        > = {
          assure: { ws: "STD_ASSURE", paramKey: "idAssure", label: "Assuré" },
          contrat: { ws: "STD_CONTRAT", paramKey: "idContrat", label: "Contrat" },
          quittance: { ws: "STD_QUITTANCE", paramKey: "idQuittance", label: "Quittance" },
          sinistre: { ws: "STD_SINISTRE", paramKey: "idSinistre", label: "Sinistre" },
          ged_dossier: { ws: "STD_GED_DOSSIER", paramKey: "idDossier", label: "Dossier GED" },
          ged_fichier: { ws: "STD_GED_FICHIER", paramKey: "idFichier", label: "Fichier GED" },
        };

        const target = mapping[kind];
        if (!target) {
          throw new Error(`Type d'entité inconnu "${kind}".`);
        }

        const res = await client.call(target.ws, EXCALIBUR_ACTIONS.READ, {
          params: { [target.paramKey]: numericId },
        });
        const items = extractDatas(res.Resultat);
        const record = items[0] ?? null;
        if (!record) {
          throw new Error(`${target.label} #${numericId} introuvable dans Excalibur.`);
        }

        return {
          id,
          title: `${target.label} #${numericId}`,
          text: JSON.stringify(record, null, 2),
          url: `excalibur://${kind}/${numericId}`,
          metadata: {
            webservice: target.ws,
            entityId: numericId,
          },
        };
      })
  );
}
