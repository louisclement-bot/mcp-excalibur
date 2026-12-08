import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { ExcaliburClient } from "../excalibur/client.js";
import {
  analyzeContractEcheance,
  type AnalyzeEcheanceResult,
} from "../excalibur/echeance-analyzer.js";
import {
  EXCALIBUR_ACTIONS,
  type ExcaliburAssureRecord,
  type ExcaliburContratRecord,
  type ExcaliburGedDossierRecord,
  type ExcaliburGedFichierRecord,
  type ExcaliburQuittanceRecord,
  type ExcaliburSinistreRecord,
} from "../excalibur/types.js";
import { normalizeExcaliburDate } from "../excalibur/utils.js";
import { extractDatas, withToolResult } from "./helpers.js";

const READ_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
} as const;

const WRITE_CREATE_ANNOTATIONS = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: true,
} as const;

const WRITE_UPDATE_ANNOTATIONS = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
} as const;

function buildAssureSearchParams(args: {
  idAssure?: number;
  idApporteur?: number;
  nom?: string;
  ville?: string;
  numeroClient?: string;
  dateCreation?: string;
}): Record<string, unknown> {
  if (args.idAssure !== undefined) {
    return { idAssure: args.idAssure };
  }
  if (args.idApporteur !== undefined) {
    return { idApporteur: args.idApporteur };
  }
  if (args.numeroClient && args.dateCreation) {
    return {
      recherche: {
        type: "numero_datecreation",
        numeroClient: args.numeroClient,
        dateCreation: normalizeExcaliburDate(args.dateCreation),
      },
    };
  }
  if (args.numeroClient) {
    return {
      recherche: {
        type: "numero",
        numeroClient: args.numeroClient,
      },
    };
  }
  if (args.nom) {
    return {
      recherche: {
        type: "nom",
        nom: args.nom,
      },
    };
  }
  if (args.ville) {
    return {
      recherche: {
        type: "ville",
        ville: args.ville,
      },
    };
  }
  return {};
}

export function registerDomainTools(
  server: McpServer,
  client: ExcaliburClient
): void {
  // ---------------------------------------------------------------------------
  // READ TOOLS
  // ---------------------------------------------------------------------------

  server.registerTool(
    "excalibur_search_assures",
    {
      title: "Rechercher ou lire des assurés (STD_ASSURE)",
      description:
        "Recherche un ou plusieurs assurés/clients dans Excalibur par identifiant (idAssure, idApporteur), nom ou raison sociale (commence par), ville (commence par), ou numéro client (strict).",
      inputSchema: {
        idAssure: z.number().int().optional().describe("Identifiant numérique Excalibur de l'assuré"),
        idApporteur: z.number().int().optional().describe("Identifiant apporteur"),
        nom: z.string().optional().describe("Début du nom ou de la raison sociale"),
        ville: z.string().optional().describe("Début du nom de la ville"),
        numeroClient: z.string().optional().describe("Numéro client exact"),
        dateCreation: z
          .string()
          .optional()
          .describe("Date de création minimale (AAAAMMJJ ou YYYY-MM-DD), utilisée avec numeroClient"),
        entite: z.string().optional().describe("Base de données cible (optionnel)"),
      },
      annotations: READ_ANNOTATIONS,
    },
    async (args) =>
      withToolResult(async () => {
        const params = buildAssureSearchParams(args);
        const res = await client.call("STD_ASSURE", EXCALIBUR_ACTIONS.READ, {
          entite: args.entite,
          params,
        });
        const items = extractDatas(res.Resultat);
        return {
          count: items.length,
          message: res.Resultat?.message,
          assures: items,
        };
      })
  );

  server.registerTool(
    "excalibur_get_contrats",
    {
      title: "Consulter des contrats (STD_CONTRAT)",
      description:
        "Récupère les contrats dans Excalibur par idContrat, idAssure, typeContrat ou critères de recherche (numéro de police compagnie, nom de compagnie).",
      inputSchema: {
        idContrat: z.number().int().optional().describe("Identifiant numérique du contrat"),
        idAssure: z.number().int().optional().describe("Identifiant numérique de l'assuré"),
        idApporteur: z.number().int().optional().describe("Identifiant apporteur"),
        typeContrat: z.string().optional().describe("Code type de contrat (ex: AUTO2, RC_PRO)"),
        numeroCompagnie: z.string().optional().describe("Numéro de police compagnie"),
        compagnie: z.string().optional().describe("Nom de la compagnie (ex: AXA, SWISSLIFE)"),
        entite: z.string().optional(),
      },
      annotations: READ_ANNOTATIONS,
    },
    async ({
      idContrat,
      idAssure,
      idApporteur,
      typeContrat,
      numeroCompagnie,
      compagnie,
      entite,
    }) =>
      withToolResult(async () => {
        const params: Record<string, unknown> = {};
        if (idContrat !== undefined) params.idContrat = idContrat;
        if (idAssure !== undefined) params.idAssure = idAssure;
        if (idApporteur !== undefined) params.idApporteur = idApporteur;
        if (typeContrat) params.typeContrat = typeContrat;
        if (numeroCompagnie || compagnie) {
          params.recherche = {
            ...(numeroCompagnie ? { numeroCompagnie } : {}),
            ...(compagnie ? { compagnie } : {}),
          };
        }
        const res = await client.call("STD_CONTRAT", EXCALIBUR_ACTIONS.READ, {
          entite,
          params,
        });
        const items = extractDatas(res.Resultat);
        return { count: items.length, message: res.Resultat?.message, contrats: items };
      })
  );

  server.registerTool(
    "excalibur_get_flotte_aliments",
    {
      title: "Consulter les aliments d'un contrat flotte",
      description:
        "Consulte les aliments (véhicules, sites/risques ou bénéficiaires) d'un contrat flotte automobile, multirisque ou santé.",
      inputSchema: {
        flotteType: z
          .enum(["auto", "multi", "sante"])
          .describe("Type de flotte : auto, multi ou sante"),
        idContrat: z.number().int().optional().describe("Identifiant du contrat flotte"),
        idAliment: z.number().int().optional().describe("Identifiant d'un aliment précis"),
        recherche: z.record(z.unknown()).optional().describe("Critères complémentaires"),
        entite: z.string().optional(),
      },
      annotations: READ_ANNOTATIONS,
    },
    async ({ flotteType, idContrat, idAliment, recherche, entite }) =>
      withToolResult(async () => {
        const wsMap = {
          auto: "STD_CONTRAT_ALIMENT_AUTO",
          multi: "STD_CONTRAT_ALIMENT_MULTI",
          sante: "STD_CONTRAT_ALIMENT_SANTE",
        } as const;
        const ws = wsMap[flotteType];
        const params: Record<string, unknown> = {};
        if (idContrat !== undefined) params.idContrat = idContrat;
        if (idAliment !== undefined) params.idAliment = idAliment;
        if (recherche) params.recherche = recherche;
        const res = await client.call(ws, EXCALIBUR_ACTIONS.READ, { entite, params });
        const items = extractDatas(res.Resultat);
        return { webservice: ws, count: items.length, aliments: items };
      })
  );

  server.registerTool(
    "excalibur_get_quittances",
    {
      title: "Consulter les quittances (STD_QUITTANCE)",
      description:
        "Récupère les quittances et informations de facturation / règlement (payées, impayées) par idQuittance, idContrat, idAssure ou filtre.",
      inputSchema: {
        idQuittance: z.number().int().optional(),
        idContrat: z.number().int().optional(),
        idAssure: z.number().int().optional(),
        statutReglement: z.string().optional().describe("Ex: Payée, Impayée"),
        recherche: z.record(z.unknown()).optional(),
        entite: z.string().optional(),
      },
      annotations: READ_ANNOTATIONS,
    },
    async ({ idQuittance, idContrat, idAssure, statutReglement, recherche, entite }) =>
      withToolResult(async () => {
        const params: Record<string, unknown> = {};
        if (idQuittance !== undefined) params.idQuittance = idQuittance;
        if (idContrat !== undefined) params.idContrat = idContrat;
        if (idAssure !== undefined) params.idAssure = idAssure;
        const mergedSearch = {
          ...(recherche ?? {}),
          ...(statutReglement ? { statutReglement } : {}),
        };
        if (Object.keys(mergedSearch).length > 0) {
          params.recherche = mergedSearch;
        }
        const res = await client.call("STD_QUITTANCE", EXCALIBUR_ACTIONS.READ, {
          entite,
          params,
        });
        const items = extractDatas(res.Resultat);
        return { count: items.length, message: res.Resultat?.message, quittances: items };
      })
  );

  server.registerTool(
    "excalibur_get_sinistres",
    {
      title: "Consulter les sinistres (STD_SINISTRE)",
      description:
        "Récupère les dossiers de sinistres (statut, montants, pièces manquantes) par idSinistre, idContrat, idAssure ou critère.",
      inputSchema: {
        idSinistre: z.number().int().optional(),
        idContrat: z.number().int().optional(),
        idAssure: z.number().int().optional(),
        recherche: z.record(z.unknown()).optional(),
        entite: z.string().optional(),
      },
      annotations: READ_ANNOTATIONS,
    },
    async ({ idSinistre, idContrat, idAssure, recherche, entite }) =>
      withToolResult(async () => {
        const params: Record<string, unknown> = {};
        if (idSinistre !== undefined) params.idSinistre = idSinistre;
        if (idContrat !== undefined) params.idContrat = idContrat;
        if (idAssure !== undefined) params.idAssure = idAssure;
        if (recherche) params.recherche = recherche;
        const res = await client.call("STD_SINISTRE", EXCALIBUR_ACTIONS.READ, {
          entite,
          params,
        });
        const items = extractDatas(res.Resultat);
        return { count: items.length, message: res.Resultat?.message, sinistres: items };
      })
  );

  server.registerTool(
    "excalibur_get_ged_dossiers",
    {
      title: "Consulter les dossiers GED (STD_GED_DOSSIER)",
      description:
        "Récupère les dossiers documentaires GED/GEIDE liés à un assuré, un contrat ou un sinistre.",
      inputSchema: {
        idDossier: z.number().int().optional(),
        idAssure: z.number().int().optional(),
        idContrat: z.number().int().optional(),
        idSinistre: z.number().int().optional(),
        recherche: z.record(z.unknown()).optional(),
        entite: z.string().optional(),
      },
      annotations: READ_ANNOTATIONS,
    },
    async ({ idDossier, idAssure, idContrat, idSinistre, recherche, entite }) =>
      withToolResult(async () => {
        const params: Record<string, unknown> = {};
        if (idDossier !== undefined) params.idDossier = idDossier;
        if (idAssure !== undefined) params.idAssure = idAssure;
        if (idContrat !== undefined) params.idContrat = idContrat;
        if (idSinistre !== undefined) params.idSinistre = idSinistre;
        if (recherche) params.recherche = recherche;
        const res = await client.call("STD_GED_DOSSIER", EXCALIBUR_ACTIONS.READ, {
          entite,
          params,
        });
        const items = extractDatas(res.Resultat);
        return { count: items.length, dossiers: items };
      })
  );

  server.registerTool(
    "excalibur_get_ged_fichiers",
    {
      title: "Consulter les fichiers GED (STD_GED_FICHIER)",
      description:
        "Récupère les fichiers GED/GEIDE (conditions particulières, déclarations, attestations, pièces jointes) d'un dossier, assuré ou contrat.",
      inputSchema: {
        idFichier: z.number().int().optional(),
        idDossier: z.number().int().optional(),
        idAssure: z.number().int().optional(),
        idContrat: z.number().int().optional(),
        recherche: z.record(z.unknown()).optional(),
        entite: z.string().optional(),
      },
      annotations: READ_ANNOTATIONS,
    },
    async ({ idFichier, idDossier, idAssure, idContrat, recherche, entite }) =>
      withToolResult(async () => {
        const params: Record<string, unknown> = {};
        if (idFichier !== undefined) params.idFichier = idFichier;
        if (idDossier !== undefined) params.idDossier = idDossier;
        if (idAssure !== undefined) params.idAssure = idAssure;
        if (idContrat !== undefined) params.idContrat = idContrat;
        if (recherche) params.recherche = recherche;
        const res = await client.call("STD_GED_FICHIER", EXCALIBUR_ACTIONS.READ, {
          entite,
          params,
        });
        const items = extractDatas(res.Resultat);
        return { count: items.length, fichiers: items };
      })
  );

  server.registerTool(
    "excalibur_get_dossier_client_360",
    {
      title: "Vue 360° complète d'un assuré",
      description:
        "Agrège en parallèle la fiche assuré, ses contrats, ses quittances, ses sinistres et ses dossiers GED pour obtenir une synthèse complète en un seul appel.",
      inputSchema: {
        idAssure: z
          .number()
          .int()
          .describe("Identifiant numérique de l'assuré dans Excalibur"),
        entite: z.string().optional(),
      },
      annotations: READ_ANNOTATIONS,
    },
    async ({ idAssure, entite }) =>
      withToolResult(async () => {
        const safeSection = async (ws: string) => {
          try {
            const res = await client.call(ws, EXCALIBUR_ACTIONS.READ, {
              entite,
              params: { idAssure },
            });
            return { ok: true, items: extractDatas(res.Resultat) };
          } catch (err) {
            return {
              ok: false,
              items: [],
              error: err instanceof Error ? err.message : String(err),
            };
          }
        };

        const [assureRes, contratsRes, quittancesRes, sinistresRes, gedRes] =
          await Promise.all([
            safeSection("STD_ASSURE"),
            safeSection("STD_CONTRAT"),
            safeSection("STD_QUITTANCE"),
            safeSection("STD_SINISTRE"),
            safeSection("STD_GED_DOSSIER"),
          ]);

        return {
          idAssure,
          assure: assureRes.items[0] ?? null,
          contrats: contratsRes.items,
          quittances: quittancesRes.items,
          sinistres: sinistresRes.items,
          gedDossiers: gedRes.items,
          sectionErrors: {
            ...(assureRes.ok ? {} : { STD_ASSURE: assureRes.error }),
            ...(contratsRes.ok ? {} : { STD_CONTRAT: contratsRes.error }),
            ...(quittancesRes.ok ? {} : { STD_QUITTANCE: quittancesRes.error }),
            ...(sinistresRes.ok ? {} : { STD_SINISTRE: sinistresRes.error }),
            ...(gedRes.ok ? {} : { STD_GED_DOSSIER: gedRes.error }),
          },
        };
      })
  );

  server.registerTool(
    "excalibur_analyser_avis_echeance",
    {
      title: "Analyser les avis d'échéance et justifier les augmentations",
      description:
        "Croise les quittances N-1/N (HT, TTC, taxes), la sinistralité (ratio S/P), les mouvements de flotte, les repères de branche (CatNat, FFB/RI, PMSS) et les avis d'échéance en GED pour expliquer ou contester une hausse assureur.",
      inputSchema: {
        idContrat: z.number().int().optional().describe("Identifiant numérique du contrat cible"),
        idAssure: z.number().int().optional().describe("Identifiant numérique de l'assuré"),
        nomClient: z.string().optional().describe("Nom ou raison sociale du client (si idAssure inconnu)"),
        seuilAlertePourcent: z
          .number()
          .min(0)
          .max(100)
          .optional()
          .describe("Seuil de variation en % déclenchant l'alerte (défaut : 5)"),
        montantNouvelAvisTTC: z
          .number()
          .positive()
          .optional()
          .describe("Montant TTC du nouvel avis reçu (si non encore saisi en quittance Excalibur)"),
        montantNouvelAvisHT: z
          .number()
          .positive()
          .optional()
          .describe("Montant HT du nouvel avis reçu (optionnel)"),
        periodeMoisNouvelAvis: z
          .number()
          .min(1)
          .max(24)
          .optional()
          .describe("Durée en mois couverte par le nouvel avis (ex: 12, 6, 3, 1)"),
        entite: z.string().optional().describe("Base de données cible (optionnel)"),
      },
      annotations: READ_ANNOTATIONS,
    },
    async ({
      idContrat,
      idAssure,
      nomClient,
      seuilAlertePourcent,
      montantNouvelAvisTTC,
      montantNouvelAvisHT,
      periodeMoisNouvelAvis,
      entite,
    }) =>
      withToolResult(async () => {
        if (idContrat === undefined && idAssure === undefined && !nomClient?.trim()) {
          throw new Error(
            "Précisez au moins idContrat, idAssure ou nomClient pour analyser un avis d'échéance."
          );
        }

        const seuil = seuilAlertePourcent ?? 5;
        let resolvedAssureId = idAssure;
        let resolvedAssure: ExcaliburAssureRecord | null = null;
        let targetContrats: ExcaliburContratRecord[] = [];
        const sectionErrors: Record<string, string> = {};

        const safeCall = async (
          key: string,
          ws: string,
          params: Record<string, unknown>
        ): Promise<Record<string, unknown>[]> => {
          try {
            const res = await client.call(ws, EXCALIBUR_ACTIONS.READ, { entite, params });
            return extractDatas(res.Resultat);
          } catch (err) {
            sectionErrors[key] = err instanceof Error ? err.message : String(err);
            return [];
          }
        };

        // Resolve nomClient if needed
        if (idContrat === undefined && resolvedAssureId === undefined && nomClient?.trim()) {
          const assureItems = (await safeCall("STD_ASSURE", "STD_ASSURE", {
            recherche: { type: "nom", nom: nomClient.trim() },
          })) as unknown as ExcaliburAssureRecord[];

          if (assureItems.length === 0) {
            return {
              found: false,
              message: `Aucun assuré trouvé pour "${nomClient.trim()}".`,
              analyses: [],
              sectionErrors,
            };
          }
          if (assureItems.length > 1) {
            return {
              found: true,
              disambiguationRequired: true,
              message: `${assureItems.length} assurés correspondent à "${nomClient.trim()}". Précisez idAssure ou un nom plus complet.`,
              assures: assureItems,
              analyses: [],
              sectionErrors,
            };
          }
          resolvedAssure = assureItems[0]!;
          resolvedAssureId = Number(resolvedAssure.idAssure);
        }

        if (idContrat !== undefined) {
          const contratItems = (await safeCall("STD_CONTRAT", "STD_CONTRAT", {
            idContrat,
          })) as unknown as ExcaliburContratRecord[];
          if (contratItems.length === 0) {
            return {
              found: false,
              message: `Contrat #${idContrat} introuvable dans Excalibur.`,
              analyses: [],
              sectionErrors,
            };
          }
          targetContrats = contratItems;
          if (resolvedAssureId === undefined && contratItems[0]?.idAssure !== undefined) {
            resolvedAssureId = Number(contratItems[0].idAssure);
          }
        } else if (resolvedAssureId !== undefined) {
          targetContrats = (await safeCall("STD_CONTRAT", "STD_CONTRAT", {
            idAssure: resolvedAssureId,
          })) as unknown as ExcaliburContratRecord[];
        }

        const scopeParams: Record<string, unknown> =
          resolvedAssureId !== undefined
            ? { idAssure: resolvedAssureId }
            : { idContrat };

        const [assureRows, quittanceRows, sinistreRows, dossierRows, fichierRows] =
          await Promise.all([
            resolvedAssure
              ? Promise.resolve([resolvedAssure as unknown as Record<string, unknown>])
              : resolvedAssureId !== undefined
                ? safeCall("STD_ASSURE", "STD_ASSURE", { idAssure: resolvedAssureId })
                : Promise.resolve([]),
            safeCall("STD_QUITTANCE", "STD_QUITTANCE", scopeParams),
            safeCall("STD_SINISTRE", "STD_SINISTRE", scopeParams),
            safeCall("STD_GED_DOSSIER", "STD_GED_DOSSIER", scopeParams),
            safeCall("STD_GED_FICHIER", "STD_GED_FICHIER", scopeParams),
          ]);

        if (!resolvedAssure && assureRows[0]) {
          resolvedAssure = assureRows[0] as unknown as ExcaliburAssureRecord;
        }

        const quittances = quittanceRows as unknown as ExcaliburQuittanceRecord[];
        const sinistresAll = sinistreRows as unknown as ExcaliburSinistreRecord[];
        const gedDossiers = dossierRows as unknown as ExcaliburGedDossierRecord[];
        const gedFichiers = fichierRows as unknown as ExcaliburGedFichierRecord[];

        // Fetch fleet aliments in parallel where contract type implies fleet/risk items
        const alimentsByContrat = new Map<number, Record<string, unknown>[]>();
        await Promise.all(
          targetContrats.map(async (c) => {
            const typeCode = String(c.typeContrat ?? "").toUpperCase();
            let ws: string | undefined;
            if (typeCode.includes("SANTE")) ws = "STD_CONTRAT_ALIMENT_SANTE";
            else if (typeCode.includes("FLOTTE") || typeCode.includes("AUTO"))
              ws = "STD_CONTRAT_ALIMENT_AUTO";
            else if (typeCode.includes("MULTI") || typeCode.includes("MRP") || typeCode.includes("MRH"))
              ws = "STD_CONTRAT_ALIMENT_MULTI";

            if (!ws) return;
            const rows = await safeCall(`${ws}:${c.idContrat}`, ws, {
              idContrat: c.idContrat,
            });
            alimentsByContrat.set(Number(c.idContrat), rows);
          })
        );

        const applyBrokerAmounts =
          (montantNouvelAvisTTC !== undefined || montantNouvelAvisHT !== undefined) &&
          targetContrats.length === 1;

        const avertissement =
          (montantNouvelAvisTTC !== undefined || montantNouvelAvisHT !== undefined) &&
          targetContrats.length > 1
            ? "Plusieurs contrats sont rattachés à cet assuré : précisez idContrat pour appliquer montantNouvelAvisTTC/HT au contrat exact. L'analyse historique Excalibur est affichée ci-dessous pour chaque contrat."
            : undefined;

        const analyses: AnalyzeEcheanceResult[] = targetContrats.map((contrat) => {
          const cId = Number(contrat.idContrat);
          const sinistresContrat = sinistresAll.filter(
            (s) => Number(s.idContrat) === cId
          );
          const sinistresAutresContratsCount = sinistresAll.filter(
            (s) => Number(s.idContrat) !== cId
          ).length;

          return analyzeContractEcheance({
            contrat,
            assure: resolvedAssure,
            quittances,
            sinistresContrat,
            sinistresAutresContratsCount,
            gedDossiers,
            gedFichiers,
            alimentsFlotte: alimentsByContrat.get(cId) ?? [],
            seuilAlertePourcent: seuil,
            ...(applyBrokerAmounts
              ? {
                  montantNouvelAvisTTC,
                  montantNouvelAvisHT,
                  periodeMoisNouvelAvis,
                }
              : {}),
          });
        });

        analyses.sort((a, b) => {
          const alertA = a.decompositionHausse?.depasseSeuilAlerte ? 1 : 0;
          const alertB = b.decompositionHausse?.depasseSeuilAlerte ? 1 : 0;
          if (alertA !== alertB) return alertB - alertA;
          const varA = a.decompositionHausse?.variationTTCPourcent ?? -999;
          const varB = b.decompositionHausse?.variationTTCPourcent ?? -999;
          return varB - varA;
        });

        const contratsEnAlerte = analyses.filter(
          (a) => a.decompositionHausse?.depasseSeuilAlerte
        ).length;

        return {
          found: targetContrats.length > 0,
          assure: resolvedAssure,
          seuilAlertePourcent: seuil,
          totalContratsAnalyses: analyses.length,
          contratsEnAlerte,
          ...(avertissement ? { avertissement } : {}),
          analyses,
          sectionErrors,
        };
      })
  );

  // ---------------------------------------------------------------------------
  // WRITE TOOLS (skipped completely when EXCALIBUR_READ_ONLY=true)
  // ---------------------------------------------------------------------------

  if (client.config.readOnly) {
    return;
  }

  server.registerTool(
    "excalibur_create_assure",
    {
      title: "Créer un assuré (STD_ASSURE)",
      description:
        "Crée un nouvel assuré (particulier ou entreprise) dans Excalibur via STD_ASSURE action=2.",
      inputSchema: {
        data: z
          .record(z.unknown())
          .describe(
            "Champs de l'assuré (ex: civilite, nom, prenom, raisonSociale, dateNaissance AAAAMMJJ, pays, adresse_1, codePostal, ville, email, siret)"
          ),
        entite: z.string().optional(),
      },
      annotations: WRITE_CREATE_ANNOTATIONS,
    },
    async ({ data, entite }) =>
      withToolResult(async () => {
        const normalized = { ...data };
        if (typeof normalized.dateNaissance === "string" && normalized.dateNaissance.trim()) {
          normalized.dateNaissance = normalizeExcaliburDate(normalized.dateNaissance);
        }
        return client.call("STD_ASSURE", EXCALIBUR_ACTIONS.CREATE, {
          entite,
          datas: [normalized],
        });
      })
  );

  server.registerTool(
    "excalibur_update_assure",
    {
      title: "Modifier un assuré (STD_ASSURE)",
      description:
        "Met à jour un assuré existant dans Excalibur via STD_ASSURE action=3 (idAssure obligatoire).",
      inputSchema: {
        idAssure: z.number().int().describe("Identifiant numérique de l'assuré à modifier"),
        data: z.record(z.unknown()).describe("Champs à mettre à jour"),
        entite: z.string().optional(),
      },
      annotations: WRITE_UPDATE_ANNOTATIONS,
    },
    async ({ idAssure, data, entite }) =>
      withToolResult(async () => {
        const normalized = { ...data };
        if (typeof normalized.dateNaissance === "string" && normalized.dateNaissance.trim()) {
          normalized.dateNaissance = normalizeExcaliburDate(normalized.dateNaissance);
        }
        return client.call("STD_ASSURE", EXCALIBUR_ACTIONS.UPDATE, {
          entite,
          params: { idAssure },
          datas: [normalized],
        });
      })
  );

  server.registerTool(
    "excalibur_create_contrat",
    {
      title: "Créer un contrat (STD_CONTRAT)",
      description:
        "Crée un contrat pour un assuré via STD_CONTRAT action=2. Les clés pointées dans `data` (ex: 'general.contrat.compagnie') sont automatiquement converties en JSON imbriqué.",
      inputSchema: {
        idAssure: z.number().int().describe("Identifiant numérique de l'assuré"),
        typeContrat: z.string().min(1).describe("Code type de contrat (ex: AUTO2, RC_PRO)"),
        data: z
          .record(z.unknown())
          .describe("Données du contrat (ex: general.contrat.compagnie, general.risque.vehicule...)"),
        entite: z.string().optional(),
      },
      annotations: WRITE_CREATE_ANNOTATIONS,
    },
    async ({ idAssure, typeContrat, data, entite }) =>
      withToolResult(async () =>
        client.call("STD_CONTRAT", EXCALIBUR_ACTIONS.CREATE, {
          entite,
          params: { idAssure, typeContrat },
          datas: [data],
        })
      )
  );

  server.registerTool(
    "excalibur_update_contrat",
    {
      title: "Modifier un contrat (STD_CONTRAT)",
      description:
        "Met à jour un contrat existant dans Excalibur via STD_CONTRAT action=3 (idContrat obligatoire).",
      inputSchema: {
        idContrat: z.number().int().describe("Identifiant numérique du contrat"),
        data: z.record(z.unknown()).describe("Champs à modifier (notation pointée supportée)"),
        entite: z.string().optional(),
      },
      annotations: WRITE_UPDATE_ANNOTATIONS,
    },
    async ({ idContrat, data, entite }) =>
      withToolResult(async () =>
        client.call("STD_CONTRAT", EXCALIBUR_ACTIONS.UPDATE, {
          entite,
          params: { idContrat },
          datas: [data],
        })
      )
  );

  server.registerTool(
    "excalibur_upsert_flotte_aliment",
    {
      title: "Créer ou modifier un aliment de flotte",
      description:
        "Ajoute (action=2) ou modifie (action=3) un aliment sur un contrat flotte automobile, multirisque ou santé.",
      inputSchema: {
        flotteType: z.enum(["auto", "multi", "sante"]),
        mode: z.enum(["create", "update"]).describe("create (action=2) ou update (action=3)"),
        idContrat: z.number().int().optional().describe("Obligatoire en création"),
        idAliment: z.number().int().optional().describe("Obligatoire en modification"),
        data: z.record(z.unknown()).describe("Données de l'aliment"),
        entite: z.string().optional(),
      },
      annotations: WRITE_CREATE_ANNOTATIONS,
    },
    async ({ flotteType, mode, idContrat, idAliment, data, entite }) =>
      withToolResult(async () => {
        const wsMap = {
          auto: "STD_CONTRAT_ALIMENT_AUTO",
          multi: "STD_CONTRAT_ALIMENT_MULTI",
          sante: "STD_CONTRAT_ALIMENT_SANTE",
        } as const;
        const action =
          mode === "create" ? EXCALIBUR_ACTIONS.CREATE : EXCALIBUR_ACTIONS.UPDATE;
        const params: Record<string, unknown> = {};
        if (idContrat !== undefined) params.idContrat = idContrat;
        if (idAliment !== undefined) params.idAliment = idAliment;
        return client.call(wsMap[flotteType], action, {
          entite,
          params,
          datas: [data],
        });
      })
  );

  server.registerTool(
    "excalibur_create_quittance",
    {
      title: "Créer une quittance (STD_QUITTANCE)",
      description: "Crée une quittance sur un contrat Excalibur via STD_QUITTANCE action=2.",
      inputSchema: {
        idContrat: z.number().int().describe("Identifiant du contrat"),
        idAssure: z.number().int().optional().describe("Identifiant de l'assuré"),
        data: z.record(z.unknown()).describe("Champs de la quittance"),
        entite: z.string().optional(),
      },
      annotations: WRITE_CREATE_ANNOTATIONS,
    },
    async ({ idContrat, idAssure, data, entite }) =>
      withToolResult(async () =>
        client.call("STD_QUITTANCE", EXCALIBUR_ACTIONS.CREATE, {
          entite,
          params: {
            idContrat,
            ...(idAssure !== undefined ? { idAssure } : {}),
          },
          datas: [data],
        })
      )
  );

  server.registerTool(
    "excalibur_create_sinistre",
    {
      title: "Déclarer un sinistre (STD_SINISTRE)",
      description: "Déclare un nouveau dossier de sinistre dans Excalibur via STD_SINISTRE action=2.",
      inputSchema: {
        idContrat: z.number().int().describe("Identifiant du contrat concerné"),
        idAssure: z.number().int().optional().describe("Identifiant de l'assuré"),
        data: z.record(z.unknown()).describe("Données du sinistre (nature, dateSurvenance, description...)"),
        entite: z.string().optional(),
      },
      annotations: WRITE_CREATE_ANNOTATIONS,
    },
    async ({ idContrat, idAssure, data, entite }) =>
      withToolResult(async () =>
        client.call("STD_SINISTRE", EXCALIBUR_ACTIONS.CREATE, {
          entite,
          params: {
            idContrat,
            ...(idAssure !== undefined ? { idAssure } : {}),
          },
          datas: [data],
        })
      )
  );

  server.registerTool(
    "excalibur_update_sinistre",
    {
      title: "Modifier un sinistre (STD_SINISTRE)",
      description: "Met à jour un dossier de sinistre existant via STD_SINISTRE action=3.",
      inputSchema: {
        idSinistre: z.number().int().describe("Identifiant numérique du sinistre"),
        data: z.record(z.unknown()).describe("Champs à mettre à jour"),
        entite: z.string().optional(),
      },
      annotations: WRITE_UPDATE_ANNOTATIONS,
    },
    async ({ idSinistre, data, entite }) =>
      withToolResult(async () =>
        client.call("STD_SINISTRE", EXCALIBUR_ACTIONS.UPDATE, {
          entite,
          params: { idSinistre },
          datas: [data],
        })
      )
  );

  server.registerTool(
    "excalibur_upsert_ged",
    {
      title: "Créer ou modifier un dossier / fichier GED",
      description:
        "Crée ou met à jour un dossier (STD_GED_DOSSIER) ou un fichier (STD_GED_FICHIER) dans la GED Excalibur.",
      inputSchema: {
        target: z.enum(["dossier", "fichier"]).describe("dossier (STD_GED_DOSSIER) ou fichier (STD_GED_FICHIER)"),
        mode: z.enum(["create", "update"]),
        idDossier: z.number().int().optional(),
        idFichier: z.number().int().optional(),
        idAssure: z.number().int().optional(),
        idContrat: z.number().int().optional(),
        idSinistre: z.number().int().optional(),
        data: z.record(z.unknown()).describe("Métadonnées du dossier ou fichier (libelle, nomFichier, categorie...)"),
        entite: z.string().optional(),
      },
      annotations: WRITE_CREATE_ANNOTATIONS,
    },
    async ({
      target,
      mode,
      idDossier,
      idFichier,
      idAssure,
      idContrat,
      idSinistre,
      data,
      entite,
    }) =>
      withToolResult(async () => {
        const ws = target === "dossier" ? "STD_GED_DOSSIER" : "STD_GED_FICHIER";
        const action =
          mode === "create" ? EXCALIBUR_ACTIONS.CREATE : EXCALIBUR_ACTIONS.UPDATE;
        const params: Record<string, unknown> = {};
        if (idDossier !== undefined) params.idDossier = idDossier;
        if (idFichier !== undefined) params.idFichier = idFichier;
        if (idAssure !== undefined) params.idAssure = idAssure;
        if (idContrat !== undefined) params.idContrat = idContrat;
        if (idSinistre !== undefined) params.idSinistre = idSinistre;
        return client.call(ws, action, { entite, params, datas: [data] });
      })
  );
}
