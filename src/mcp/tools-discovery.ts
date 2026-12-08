import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { ExcaliburClient } from "../excalibur/client.js";
import {
  EXCALIBUR_ACTIONS,
  type ExcaliburActionCode,
} from "../excalibur/types.js";
import { withToolResult } from "./helpers.js";

const READ_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
} as const;

export function registerDiscoveryTools(
  server: McpServer,
  client: ExcaliburClient
): void {
  server.registerTool(
    "excalibur_list_webservices",
    {
      title: "Lister les webservices Excalibur disponibles",
      description:
        "Interroge l'endpoint liste_ws_standards d'Excalibur pour obtenir la liste à jour des webservices standard déployés sur le tenant (assurés, contrats, flottes, quittances, sinistres, GED).",
      inputSchema: {},
      annotations: READ_ANNOTATIONS,
    },
    async () =>
      withToolResult(async () => {
        const webservices = await client.listWebServices();
        return {
          count: webservices.length,
          mockMode: client.config.mockMode,
          webservices,
        };
      })
  );

  server.registerTool(
    "excalibur_get_webservice_schema",
    {
      title: "Obtenir la documentation dynamique d'un webservice Excalibur",
      description:
        "Appelle un webservice Excalibur avec action=51 (Documentation) et parse les 3 tableaux HTML officiels : clés de recherche, critères de recherche et champs manipulables (avec indicateur de référentiel).",
      inputSchema: {
        webservice: z
          .string()
          .min(1)
          .describe("Nom du webservice, ex: STD_ASSURE, STD_CONTRAT, STD_QUITTANCE"),
        entite: z
          .string()
          .optional()
          .describe("Base de données cible (optionnel, défaut = EXCALIBUR_ENTITE)"),
        includeRawHtml: z
          .boolean()
          .optional()
          .describe("Inclure le HTML brut en plus des tableaux structurés (défaut false)"),
      },
      annotations: READ_ANNOTATIONS,
    },
    async ({ webservice, entite, includeRawHtml }) =>
      withToolResult(async () =>
        client.getDocumentation(webservice, entite, Boolean(includeRawHtml))
      )
  );

  server.registerTool(
    "excalibur_get_referentiel",
    {
      title: "Consulter un référentiel de valeurs Excalibur",
      description:
        "Appelle un webservice Excalibur avec action=52 (Référentiel) pour récupérer la liste des valeurs autorisées d'une balise (ex: pays, compagnie, fractionnement, typeContrat, etat).",
      inputSchema: {
        webservice: z
          .string()
          .min(1)
          .describe("Nom du webservice, ex: STD_ASSURE ou STD_CONTRAT"),
        balise: z
          .string()
          .min(1)
          .describe("Nom de la balise référentielle, ex: pays, compagnie, fractionnement"),
        entite: z
          .string()
          .optional()
          .describe("Base de données cible (optionnel)"),
      },
      annotations: READ_ANNOTATIONS,
    },
    async ({ webservice, balise, entite }) =>
      withToolResult(async () => {
        const values = await client.getReferentiel(webservice, balise, entite);
        return {
          webservice,
          balise,
          count: values.length,
          values,
        };
      })
  );

  const allowedActionsDesc = client.config.readOnly
    ? "Code action autorisé en mode lecture seule : 1 (Lire), 51 (Documentation), 52 (Référentiel)."
    : "Code action : 1 (Lire), 2 (Créer), 3 (Modifier), 51 (Documentation), 52 (Référentiel).";

  const actionSchema = client.config.readOnly
    ? z
        .union([
          z.literal(EXCALIBUR_ACTIONS.READ),
          z.literal(EXCALIBUR_ACTIONS.DOCUMENTATION),
          z.literal(EXCALIBUR_ACTIONS.REFERENTIEL),
        ])
        .describe(allowedActionsDesc)
    : z
        .union([
          z.literal(EXCALIBUR_ACTIONS.READ),
          z.literal(EXCALIBUR_ACTIONS.CREATE),
          z.literal(EXCALIBUR_ACTIONS.UPDATE),
          z.literal(EXCALIBUR_ACTIONS.DOCUMENTATION),
          z.literal(EXCALIBUR_ACTIONS.REFERENTIEL),
        ])
        .describe(allowedActionsDesc);

  server.registerTool(
    "excalibur_call_webservice",
    {
      title: "Appeler un webservice Excalibur générique",
      description:
        "Outil générique permettant d'appeler n'importe quel webservice Excalibur (y compris de nouveaux webservices non couverts par les outils spécialisés). Les clés pointées dans `datas` sont automatiquement converties en objets JSON imbriqués.",
      inputSchema: {
        webservice: z
          .string()
          .min(1)
          .describe("Nom du webservice Excalibur (ex: STD_ASSURE, STD_CONTRAT)"),
        action: actionSchema,
        entite: z.string().optional().describe("Base de données cible (optionnel)"),
        params: z
          .record(z.unknown())
          .optional()
          .describe(
            "Paramètres additionnels dans `parametres` (ex: idAssure, idContrat, recherche, balise, typeContrat)"
          ),
        datas: z
          .array(z.record(z.unknown()))
          .optional()
          .describe(
            "Tableau d'objets pour action 2 (Créer) ou 3 (Modifier). Les clés pointées comme 'general.contrat.compagnie' sont automatiquement imbriquées."
          ),
      },
      annotations: {
        readOnlyHint: client.config.readOnly,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async ({ webservice, action, entite, params, datas }) =>
      withToolResult(async () =>
        client.call(webservice, action as ExcaliburActionCode, {
          entite,
          params,
          datas,
        })
      )
  );
}
