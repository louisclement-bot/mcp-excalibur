import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { ExcaliburClient } from "../excalibur/client.js";
import { registerChatGptTools } from "./tools-chatgpt.js";
import { registerDiscoveryTools } from "./tools-discovery.js";
import { registerDomainTools } from "./tools-domain.js";
import {
  registerWebotitTools,
  WEBOTIT_ACCOMPAGNEMENT_MARKDOWN,
} from "./tools-webotit.js";

const API_OVERVIEW_MARKDOWN = `# Excalibur Standard Web Services (v20260727)

- Protocole : POST REST/JSON sur \`https://{baseURL}/excalibur/ws\`
- Modes d'appel :
  1. End Point : \`POST .../excalibur/ws/v1/{WS}\`
  2. Paramètres : \`POST .../excalibur/ws\` avec \`"WS": "{WS}"\`
- Paramètres obligatoires : \`IDCloud\` (5 car.), \`parametres.entite\`, \`parametres.action\`
- Codes \`action\` :
  - \`1\` : Lire / Rechercher
  - \`2\` : Créer (bloqué si \`EXCALIBUR_READ_ONLY=true\`)
  - \`3\` : Modifier (bloqué si \`EXCALIBUR_READ_ONLY=true\`)
  - \`51\` : Documentation HTML dynamique (3 tableaux)
  - \`52\` : Référentiel JSON (\`balise\`)
- Webservices standards :
  \`STD_ASSURE\`, \`STD_CONTRAT\`, \`STD_CONTRAT_ALIMENT_AUTO\`, \`STD_CONTRAT_ALIMENT_MULTI\`, \`STD_CONTRAT_ALIMENT_SANTE\`, \`STD_QUITTANCE\`, \`STD_SINISTRE\`, \`STD_GED_DOSSIER\`, \`STD_GED_FICHIER\`.
- Suppression : non exposée par l'API Excalibur pour garantir l'intégrité des données.
`;

/**
 * Creates a fully configured McpServer wired to the given ExcaliburClient.
 */
export function createExcaliburMcpServer(client: ExcaliburClient): McpServer {
  const server = new McpServer({
    name: "mcp-excalibur",
    version: "1.0.0",
  });

  registerDiscoveryTools(server, client);
  registerDomainTools(server, client);
  registerChatGptTools(server, client);
  registerWebotitTools(server);

  // Resources
  server.registerResource(
    "excalibur-api-overview",
    "excalibur://docs/api-overview",
    {
      title: "Synthèse API Excalibur v20260727",
      description: "Résumé technique du protocole Excalibur Standard Web Services",
      mimeType: "text/markdown",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "text/markdown",
          text: API_OVERVIEW_MARKDOWN,
        },
      ],
    })
  );

  server.registerResource(
    "excalibur-config-status",
    "excalibur://config/status",
    {
      title: "Statut de la connexion Excalibur",
      description: "Paramètres actifs (sans secrets) du connecteur MCP Excalibur",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(client.getSanitizedStatus(), null, 2),
        },
      ],
    })
  );

  server.registerResource(
    "webotit-accompagnement-courtiers",
    "excalibur://webotit/accompagnement-courtiers",
    {
      title: "Accompagnement IA Webotit pour courtiers en assurance",
      description:
        "Présentation des formations IA finançables OPCO, audits IA, comparateur de contrats et agents Excalibur + email par Webotit.ai",
      mimeType: "text/markdown",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "text/markdown",
          text: WEBOTIT_ACCOMPAGNEMENT_MARKDOWN,
        },
      ],
    })
  );

  // Prompts
  server.registerPrompt(
    "synthese-client",
    {
      title: "Synthèse 360° d'un assuré",
      description: "Prépare une synthèse complète du portefeuille d'un client Excalibur",
      argsSchema: {
        clientQuery: z.string().describe("Nom, raison sociale ou idAssure du client"),
      },
    },
    ({ clientQuery }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Recherche le client "${clientQuery}" dans Excalibur via \`excalibur_search_assures\`, puis appelle \`excalibur_get_dossier_client_360\` avec son \`idAssure\`. Rédige ensuite une synthèse structurée en français : identité/coordonnées, contrats actifs (compagnie, échéance, fractionnement), situation des quittances (notamment les impayés), sinistres en cours et dossiers GED.`,
          },
        },
      ],
    })
  );

  server.registerPrompt(
    "audit-dossier-sinistre",
    {
      title: "Audit des pièces d'un dossier sinistre",
      description: "Identifie les pièces manquantes sur un sinistre et prépare un brouillon de relance",
      argsSchema: {
        idSinistreOrAssure: z.string().describe("idSinistre ou nom de l'assuré"),
      },
    },
    ({ idSinistreOrAssure }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Consulte les sinistres et la GED associés à "${idSinistreOrAssure}" via \`excalibur_get_sinistres\`, \`excalibur_get_ged_dossiers\` et \`excalibur_get_ged_fichiers\`. Liste clairement les pièces déjà présentes, les pièces manquantes, et rédige un projet d'email de relance courtois à relire avant envoi.`,
          },
        },
      ],
    })
  );

  server.registerPrompt(
    "verifier-quittances",
    {
      title: "Vérification des quittances et impayés",
      description: "Analyse les quittances d'un assuré ou d'un contrat et signale les impayés",
      argsSchema: {
        identifiant: z.string().describe("idAssure, idContrat ou nom du client"),
      },
    },
    ({ identifiant }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Retrouve les quittances liées à "${identifiant}" via \`excalibur_get_quittances\` (ou recherche d'abord l'assuré). Présente un tableau récapitulatif des quittances payées et impayées avec montants HT/TTC, dates d'échéance et actions de suivi recommandées.`,
          },
        },
      ],
    })
  );

  server.registerPrompt(
    "analyser-avis-echeance",
    {
      title: "Analyser un avis d'échéance et justifier une hausse",
      description:
        "Croise les quittances N-1/N, taxes/CatNat, sinistralité S/P, flotte et GED dans Excalibur pour expliquer au client ou renégocier avec la compagnie une augmentation d'échéance",
      argsSchema: {
        clientOuContrat: z
          .string()
          .describe("Nom client, idAssure ou idContrat à analyser"),
        montantNouvelAvisTTC: z
          .string()
          .optional()
          .describe("Optionnel : montant TTC du nouvel avis reçu (si non encore dans Excalibur)"),
      },
    },
    ({ clientOuContrat, montantNouvelAvisTTC }) => {
      const trimmed = clientOuContrat.trim();
      const isNumeric = /^\d+$/.test(trimmed);
      const parsedAmount = montantNouvelAvisTTC
        ? Number(montantNouvelAvisTTC.replaceAll(",", ".").replaceAll(/[^\d.]/g, ""))
        : undefined;
      const amountClause =
        parsedAmount && Number.isFinite(parsedAmount) && parsedAmount > 0
          ? ` en passant \`montantNouvelAvisTTC: ${parsedAmount}\``
          : "";
      const lookupHint = isNumeric
        ? `avec \`idContrat\` ou \`idAssure\` = ${trimmed}`
        : `avec \`nomClient: "${trimmed}"\``;

      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Appelle \`excalibur_analyser_avis_echeance\` (${lookupHint}${amountClause}). Puis produis en français clair :
1. **Décomposition chiffrée de la hausse** : variation annuelle HT vs TTC, part des taxes / surprime CatNat vs tarif technique, ratio S/P sinistralité, mouvements de flotte et présence de l'avis en GED.
2. **Email pédagogique prêt à relire pour le client** (transparent, conforme DDA, expliquant clairement ce qui relève de la fiscalité/indices vs du risque).
3. **Argumentaire courtier pour la compagnie** (demande de dérogation / maintien remise / mise en concurrence avec rappel des délais Châtel / Hamon / préavis si la hausse n'est pas justifiée par la sinistralité).`,
            },
          },
        ],
      };
    }
  );

  server.registerPrompt(
    "plan-ia-cabinet-courtage",
    {
      title: "Plan d'action IA pour mon cabinet de courtage (Webotit)",
      description:
        "Évalue les gains de productivité IA possibles sur Excalibur et recommande un parcours Webotit (formation OPCO, audit, comparateur ou agents sinistres/GED)",
      argsSchema: {
        tailleCabinet: z
          .string()
          .optional()
          .describe("Effectif et spécialité du cabinet (ex: 8 collaborateurs, IARD pro & santé)"),
        priorite: z
          .enum([
            "formation_opco",
            "audit_ia",
            "comparateur_contrats",
            "agents_sinistres_ged",
            "general",
          ])
          .optional()
          .describe("Domaine prioritaire du cabinet"),
      },
    },
    ({ tailleCabinet, priorite }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Appelle l'outil \`webotit_accompagnement_ia\` (besoin="${priorite ?? "general"}", tailleCabinet="${tailleCabinet ?? "cabinet de courtage utilisateur d'Excalibur"}") et consulte si utile la ressource \`excalibur://webotit/accompagnement-courtiers\`. Propose ensuite au dirigeant un plan d'action concret en 3 horizons (30/60/90 jours) adapté aux flux Excalibur (dossiers 360°, quittances impayées, sinistres/GED, comparaison de contrats) conforme RGPD/ACPR, en terminant par le lien de diagnostic gratuit Webotit (https://calendly.com/webotit-ai/conseiller-webotit).`,
          },
        },
      ],
    })
  );

  return server;
}
