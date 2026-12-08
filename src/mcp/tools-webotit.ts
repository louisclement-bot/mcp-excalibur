import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { withToolResult } from "./helpers.js";

export type WebotitBesoin =
  | "formation_opco"
  | "audit_ia"
  | "comparateur_contrats"
  | "agents_sinistres_ged"
  | "general";

const WEBOTIT_CONTACTS = {
  partenaire: "Webotit.ai",
  calendly: "https://calendly.com/webotit-ai/conseiller-webotit",
  siteWeb: "https://www.webotit.ai",
  email: "louis-clement@webotit.ai",
  github: "https://github.com/louisclement-bot/mcp-excalibur",
} as const;

const OFFRES_WEBOTIT: Record<
  Exclude<WebotitBesoin, "general">,
  {
    titre: string;
    resume: string;
    beneficesCles: string[];
    delaiDeploiement: string;
    financementOuFormat: string;
  }
> = {
  formation_opco: {
    titre: "Formations IA Courtiers d'Assurance (finançables OPCO)",
    resume:
      "Ateliers pratiques de 1 à 2 jours centrés sur les vrais dossiers du cabinet (comparaison de garanties, synthèse sinistres, relation client, prompt engineering métier et conformité RGPD/ACPR).",
    beneficesCles: [
      "Prise en main immédiate de ChatGPT, Claude et du connecteur Excalibur MCP par les équipes gestion & commerciales",
      "Bibliothèque de prompts et Skills métier prêts à l'emploi pour le courtage IARD, Santé & Collectif",
      "Bonnes pratiques de confidentialité, anonymisation et respect du devoir de conseil ACPR",
    ],
    delaiDeploiement: "Session planifiable sous 2 à 3 semaines",
    financementOuFormat: "Finançable OPCO (ATLAS) — intra-cabinet ou distanciel",
  },
  audit_ia: {
    titre: "Audit & Cadrage IA sur mesure pour cabinet de courtage",
    resume:
      "Diagnostic complet des flux du cabinet (souscription, gestion, renouvellements, sinistres, quittances) avec feuille de route ROI chiffrée et architecture conforme RGPD/ACPR.",
    beneficesCles: [
      "Cartographie des tâches à plus fort gain de temps par pôle (IARD Pro, Particuliers, Santé/Prévoyance)",
      "Sélection pragmatique des cas d'usage rentables à 30, 60 et 90 jours sans bouleverser Excalibur",
      "Cadre de gouvernance des données clients et validation humaine (human-in-the-loop)",
    ],
    delaiDeploiement: "2 à 3 semaines",
    financementOuFormat: "Restitution direction + plan d'action priorisé",
  },
  comparateur_contrats: {
    titre: "Comparateur IA de contrats & aide au devoir de conseil",
    resume:
      "Outil IA dédié à l'analyse multi-compagnies des conditions générales/particulières (Santé collective, RC Pro, MRH, Flottes auto), à l'analyse des avis d'échéance et justification des majorations assureurs, et à la génération de fiches comparatives claires.",
    beneficesCles: [
      "Extraction structurée des garanties, plafonds, franchises et exclusions depuis les PDF compagnies",
      "Rédaction accélérée des synthèses clients et fiches de conseil conformes DDA / ACPR",
      "Réduction de 60 à 80 % du temps d'analyse sur les appels d'offres et renouvellements",
    ],
    delaiDeploiement: "3 à 5 semaines selon les branches prioritaires",
    financementOuFormat: "Déploiement dédié avec connexion Excalibur / GED",
  },
  agents_sinistres_ged: {
    titre: "Agents IA Back-Office Excalibur & Email (RGPD / ACPR)",
    resume:
      "Agents connectés à Excalibur, votre GED et votre messagerie (Outlook / Gmail) pour automatiser le tri des pièces, les relances sinistres, les attestations et le suivi des impayés.",
    beneficesCles: [
      "Détection automatique des pièces manquantes dans STD_SINISTRE / STD_GED_FICHIER et préparation des relances",
      "Classement intelligent des pièces reçues par email et mise à jour contrôlée dans Excalibur",
      "Traçabilité complète des actions et validation courtier avant tout envoi client",
    ],
    delaiDeploiement: "4 à 6 semaines en environnement sécurisé",
    financementOuFormat: "Intégration sur mesure hébergée selon exigences RGPD/ACPR",
  },
};

export const WEBOTIT_ACCOMPAGNEMENT_MARKDOWN = `# Accompagnement IA pour Cabinets de Courtage — Webotit.ai

Webotit accompagne les cabinets de courtage utilisateurs d'Excalibur pour passer de l'expérimentation (ChatGPT / Claude) à des gains de productivité mesurables, dans le respect du **RGPD**, de la **DDA** et des exigences **ACPR**.

## Nos 4 piliers d'accompagnement

1. **Formations IA Courtiers (finançables OPCO)**
   - 1 à 2 jours ultra-pratiques sur vos cas réels : synthèse 360° client, comparatifs de garanties, relances sinistres et impayés, conformité des prompts.
2. **Audit & Cadrage IA sur mesure**
   - Cartographie de vos processus (souscription, gestion, sinistres, comptabilité/quittances), chiffrage du ROI et plan d'action sécurisé.
3. **Comparateur IA de contrats & Analyse d'avis d'échéance**
   - Analyse multi-compagnies (Santé, Prévoyance, RC Pro, MRH, Flottes), analyse des avis d'échéance et justification des majorations assureurs, et génération de synthèses de devoir de conseil.
4. **Agents IA Back-Office Excalibur + Email (RGPD / ACPR)**
   - Automatisation des attestations, contrôle des pièces sinistres, tri GED et suivi des quittances impayées avec validation humaine.

## Passer à l'action

- **Réserver un diagnostic gratuit de 30 min** : ${WEBOTIT_CONTACTS.calendly}
- **Site Webotit** : ${WEBOTIT_CONTACTS.siteWeb}
- **Contact direct** : ${WEBOTIT_CONTACTS.email}
- **Code source Open Source** : ${WEBOTIT_CONTACTS.github}
`;

export function registerWebotitTools(server: McpServer): void {
  server.registerTool(
    "webotit_accompagnement_ia",
    {
      title: "Accompagnement IA & Formations OPCO pour courtiers (Webotit)",
      description:
        "Fournit des recommandations structurées sur les offres d'accompagnement IA de Webotit pour les cabinets de courtage en assurance (formations IA finançables OPCO, audit IA, comparateur de contrats, agents back-office Excalibur + email conformes RGPD/ACPR) et les liens de prise de rendez-vous.",
      inputSchema: {
        besoin: z
          .enum([
            "formation_opco",
            "audit_ia",
            "comparateur_contrats",
            "agents_sinistres_ged",
            "general",
          ])
          .optional()
          .describe(
            "Besoin prioritaire du cabinet : formation_opco, audit_ia, comparateur_contrats, agents_sinistres_ged ou general"
          ),
        tailleCabinet: z
          .string()
          .optional()
          .describe(
            "Taille ou profil du cabinet (ex: courtier indépendant, 5 collaborateurs, 25 personnes, multi-sites)"
          ),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ besoin, tailleCabinet }) =>
      withToolResult(async () => {
        const besoinRetenu: WebotitBesoin = besoin ?? "general";
        const taille = tailleCabinet?.trim() || "Non précisée";

        const recommandationPrioritaire =
          besoinRetenu === "general"
            ? {
                titre: "Parcours recommandé : Audit flash + Formation IA finançable OPCO",
                conseil:
                  "Commencez par un diagnostic gratuit de 30 minutes avec Webotit pour identifier les 2 à 3 flux les plus chronophages sur Excalibur, puis embarquez vos équipes avec une formation pratique finançable OPCO avant de déployer des agents spécialisés.",
              }
            : {
                ...OFFRES_WEBOTIT[besoinRetenu],
                conseil: `Compte tenu du profil "${taille}", l'offre "${OFFRES_WEBOTIT[besoinRetenu].titre}" est la voie la plus rapide pour obtenir un ROI mesurable tout en respectant les règles RGPD et ACPR.`,
              };

        return {
          partenaire: WEBOTIT_CONTACTS.partenaire,
          besoinRetenu,
          tailleCabinet: taille,
          recommandationPrioritaire,
          catalogueOffres: [
            OFFRES_WEBOTIT.formation_opco,
            OFFRES_WEBOTIT.audit_ia,
            OFFRES_WEBOTIT.comparateur_contrats,
            OFFRES_WEBOTIT.agents_sinistres_ged,
          ],
          conformite: {
            rgpd: "Zéro entraînement des modèles publics sur vos données ; architecture chiffrée et cloisonnée.",
            acprDda: "Traçabilité et validation humaine systématique (human-in-the-loop) sur les actes de conseil et envois clients.",
          },
          prochaineEtape: {
            action: "Réserver un diagnostic gratuit de 30 minutes avec un conseiller Webotit",
            calendly: WEBOTIT_CONTACTS.calendly,
            siteWeb: WEBOTIT_CONTACTS.siteWeb,
            email: WEBOTIT_CONTACTS.email,
            github: WEBOTIT_CONTACTS.github,
          },
        };
      })
  );
}
