import type {
  ExcaliburAssureRecord,
  ExcaliburContratRecord,
  ExcaliburGedDossierRecord,
  ExcaliburGedFichierRecord,
  ExcaliburQuittanceRecord,
  ExcaliburSinistreRecord,
} from "./types.js";

export interface AnalyzeEcheanceInput {
  contrat: ExcaliburContratRecord;
  assure?: ExcaliburAssureRecord | null;
  quittances: ExcaliburQuittanceRecord[];
  sinistresContrat: ExcaliburSinistreRecord[];
  sinistresAutresContratsCount?: number;
  gedDossiers: ExcaliburGedDossierRecord[];
  gedFichiers: ExcaliburGedFichierRecord[];
  alimentsFlotte?: Record<string, unknown>[];
  seuilAlertePourcent?: number;
  montantNouvelAvisTTC?: number;
  montantNouvelAvisHT?: number;
  periodeMoisNouvelAvis?: number;
}

export interface PeriodSummary {
  source: "quittance_excalibur" | "saisie_courtier";
  idQuittance?: number;
  numeroQuittance?: string;
  dateDebut?: string;
  dateFin?: string;
  dateEcheance?: string;
  statutReglement?: string;
  joursPeriode: number;
  facteurAnnualisation: number;
  sourceDuree: "dates_periode" | "fractionnement" | "saisie_mois" | "heritee_precedente";
  htBrut: number | null;
  ttcBrut: number | null;
  taxesBrut: number | null;
  htAnnuel: number | null;
  ttcAnnuel: number | null;
  taxesAnnuel: number | null;
  tauxTaxesPourcent: number | null;
  commissionBrut: number | null;
  commissionAnnuelle: number | null;
}

export interface DecompositionHausse {
  deltaTTCAnnuel: number;
  variationTTCPourcent: number;
  deltaHTAnnuel: number | null;
  variationHTPourcent: number | null;
  deltaTaxesAnnuel: number | null;
  variationTaxesPourcent: number | null;
  ecartTauxTaxesPoints: number | null;
  partHTDansHaussePourcent: number | null;
  partTaxesDansHaussePourcent: number | null;
  deltaCommissionAnnuel: number | null;
  depasseSeuilAlerte: boolean;
}

export interface FacteurExplicatif {
  categorie:
    | "fiscalite_taxes"
    | "indexation_marche"
    | "sinistralite"
    | "evolution_parc_risque"
    | "majoration_tarifaire"
    | "historique_et_ged";
  impact: "fort" | "modere" | "faible" | "a_verifier";
  niveauConfiance: "prouve_excalibur" | "repere_branche" | "a_verifier_pdf";
  resume: string;
}

export type DiagnosticVerdict =
  | "historique_insuffisant"
  | "stable_ou_baisse"
  | "hausse_majoritairement_fiscale_ou_indexation"
  | "hausse_liee_evolution_risque_ou_parc"
  | "hausse_justifiee_sinistralite"
  | "hausse_a_contester_ou_renegocier"
  | "hausse_mixte_a_verifier";

export interface AnalyzeEcheanceResult {
  contrat: {
    idContrat: number;
    idAssure: number;
    typeContrat: string;
    compagnie: string;
    numeroCompagnie: string;
    dateEcheance: string;
    fractionnement: string;
    etatCabinet: string;
  };
  assureNom: string;
  seuilAlertePourcent: number;
  comparaisonDisponible: boolean;
  comparaisonBaseeSurProrata: boolean;
  periodeNMoins1: PeriodSummary | null;
  periodeN: PeriodSummary | null;
  decompositionHausse: DecompositionHausse | null;
  ristournesOuAvoirs: Array<{
    idQuittance: number;
    numeroQuittance?: string;
    dateEmission?: string;
    montantHT?: number;
    montantTTC?: number;
    statutReglement?: string;
  }>;
  analyseSinistralite: {
    nbSinistresTotal: number;
    nbSinistresOuverts: number;
    totalEstime: number;
    totalRegle: number;
    coutTotalSinistres: number;
    ratioSPPourcent: number | null;
    niveauSinistralite: "nulle" | "faible" | "moderee" | "elevee";
    autresSinistresClientCount: number;
    details: Array<{
      idSinistre: number;
      numeroSinistre?: string;
      dateSurvenance?: string;
      nature?: string;
      statut?: string;
      coutRetenu: number;
    }>;
  };
  piecesGedEcheance: {
    avisPresentEnGed: boolean;
    avisEcheanceTrouves: Array<{
      idFichier: number;
      idDossier: number;
      nomFichier: string;
      categorie?: string;
      dateAjout?: string;
      aContenuBase64: boolean;
      urlTelechargement?: string;
    }>;
    piecesContractuellesTrouvees: Array<{
      idFichier: number;
      idDossier: number;
      nomFichier: string;
      categorie?: string;
      dateAjout?: string;
    }>;
  };
  mouvementsFlotte: {
    applicable: boolean;
    totalAliments: number;
    actifs: number;
    impactParcDetecte: boolean;
    entreesRecentes: Array<{
      idAliment?: unknown;
      libelle: string;
      dateEntree: string;
    }>;
  };
  reperesBranche: {
    branche: string;
    indicesEtFacteursMarche: string[];
    cadreResiliation: string;
  };
  diagnostic: {
    verdict: DiagnosticVerdict;
    syntheseCourte: string;
    facteursExplicatifs: FacteurExplicatif[];
    argumentsPourLeClient: string[];
    argumentsPourLaCompagnie: string[];
    verificationsPdfRequises: string[];
    pisteWebotit: {
      message: string;
      calendly: string;
    };
  };
}

const MS_PER_DAY = 86_400_000;
const AVIS_REGEX =
  /(avis|echeance|échéance|appel|cotisation|terme|renouvellement|majoration|indexation|tarif)/i;
const CONTRACT_DOC_REGEX =
  /(conditions?\s*particul|avenant|\bcp[_-\s]|garantie|releve|relevé)/i;
const IRREGULAR_QUITTANCE_REGEX = /(avenant|régul|regul|frais)/i;

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function parseAmount(value: unknown): number | undefined {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === "string") {
    const cleaned = value
      .trim()
      .replaceAll(/\u00a0|\u202f|\s+/g, "")
      .replaceAll(",", ".")
      .replaceAll("€", "");
    if (!cleaned) return undefined;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

export function parseDateMs(raw: unknown): number | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  const compact = /^(\d{4})(\d{2})(\d{2})$/.exec(trimmed);
  if (compact) {
    const ms = Date.UTC(
      Number(compact[1]),
      Number(compact[2]) - 1,
      Number(compact[3])
    );
    return Number.isFinite(ms) ? ms : undefined;
  }

  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (iso) {
    const ms = Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    return Number.isFinite(ms) ? ms : undefined;
  }

  const fr = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (fr) {
    const ms = Date.UTC(Number(fr[3]), Number(fr[2]) - 1, Number(fr[1]));
    return Number.isFinite(ms) ? ms : undefined;
  }

  return undefined;
}

function fractionnementToDays(fractionnement?: string): number {
  const f = (fractionnement ?? "").toLowerCase();
  if (f.includes("mensuel")) return 30.4375;
  if (f.includes("trimest")) return 91.3125;
  if (f.includes("semest")) return 182.625;
  return 365.25;
}

export function computeAnnualizationFactor(jours: number): number {
  if (jours >= 355 && jours <= 375) return 1;
  if (jours >= 175 && jours <= 190) return 2;
  if (jours >= 85 && jours <= 96) return 4;
  if (jours >= 27 && jours <= 33) return 12;
  return 365 / Math.max(1, jours);
}

export function computePeriodDays(
  q: Pick<ExcaliburQuittanceRecord, "dateDebutPeriode" | "dateFinPeriode">,
  fallbackFractionnement?: string
): { jours: number; source: "dates_periode" | "fractionnement" } {
  const startMs = parseDateMs(q.dateDebutPeriode);
  const endMs = parseDateMs(q.dateFinPeriode);
  if (startMs !== undefined && endMs !== undefined && endMs >= startMs) {
    const diffDays = Math.round((endMs - startMs) / MS_PER_DAY) + 1;
    return { jours: Math.max(1, diffDays), source: "dates_periode" };
  }
  return {
    jours: fractionnementToDays(fallbackFractionnement),
    source: "fractionnement",
  };
}

function getQuittanceSortKey(q: ExcaliburQuittanceRecord): string {
  const candidates = [
    q.dateDebutPeriode,
    q.dateEmission,
    q.dateEcheance,
  ];
  for (const c of candidates) {
    const ms = parseDateMs(c);
    if (ms !== undefined) {
      return `${String(ms).padStart(15, "0")}-${String(q.idQuittance).padStart(10, "0")}`;
    }
  }
  return `999999999999999-${String(q.idQuittance).padStart(10, "0")}`;
}

function buildPeriodSummaryFromQuittance(
  q: ExcaliburQuittanceRecord,
  fallbackFractionnement?: string
): PeriodSummary {
  const { jours, source } = computePeriodDays(q, fallbackFractionnement);
  const factor = computeAnnualizationFactor(jours);
  const htBrut = parseAmount(q.montantHT) ?? null;
  const ttcBrut = parseAmount(q.montantTTC) ?? null;
  const commissionBrut = parseAmount(q.commission) ?? null;

  const taxesBrut =
    htBrut !== null && ttcBrut !== null ? round2(ttcBrut - htBrut) : null;
  const htAnnuel = htBrut !== null ? round2(htBrut * factor) : null;
  const ttcAnnuel = ttcBrut !== null ? round2(ttcBrut * factor) : null;
  const taxesAnnuel =
    htAnnuel !== null && ttcAnnuel !== null
      ? round2(ttcAnnuel - htAnnuel)
      : null;
  const tauxTaxesPourcent =
    htBrut !== null && taxesBrut !== null && htBrut > 0
      ? round2((taxesBrut / htBrut) * 100)
      : null;
  const commissionAnnuelle =
    commissionBrut !== null ? round2(commissionBrut * factor) : null;

  return {
    source: "quittance_excalibur",
    idQuittance: q.idQuittance,
    numeroQuittance: q.numeroQuittance,
    dateDebut: q.dateDebutPeriode,
    dateFin: q.dateFinPeriode,
    dateEcheance: q.dateEcheance,
    statutReglement: q.statutReglement,
    joursPeriode: round2(jours),
    facteurAnnualisation: round2(factor),
    sourceDuree: source,
    htBrut,
    ttcBrut,
    taxesBrut,
    htAnnuel,
    ttcAnnuel,
    taxesAnnuel,
    tauxTaxesPourcent,
    commissionBrut,
    commissionAnnuelle,
  };
}

function buildPeriodSummaryFromBrokerInput(
  montantTTC: number | undefined,
  montantHT: number | undefined,
  periodeMois: number | undefined,
  previousPeriod: PeriodSummary | null,
  fallbackFractionnement?: string
): PeriodSummary {
  let jours: number;
  let sourceDuree: PeriodSummary["sourceDuree"];

  if (periodeMois !== undefined && periodeMois > 0) {
    jours = round2(periodeMois * 30.4375);
    sourceDuree = "saisie_mois";
  } else if (previousPeriod) {
    jours = previousPeriod.joursPeriode;
    sourceDuree = "heritee_precedente";
  } else {
    jours = fractionnementToDays(fallbackFractionnement);
    sourceDuree = "fractionnement";
  }

  const factor =
    periodeMois !== undefined && periodeMois > 0 && Number.isInteger(12 / periodeMois)
      ? 12 / periodeMois
      : computeAnnualizationFactor(jours);

  const htBrut = montantHT ?? null;
  const ttcBrut = montantTTC ?? null;
  const taxesBrut =
    htBrut !== null && ttcBrut !== null ? round2(ttcBrut - htBrut) : null;
  const htAnnuel = htBrut !== null ? round2(htBrut * factor) : null;
  const ttcAnnuel = ttcBrut !== null ? round2(ttcBrut * factor) : null;
  const taxesAnnuel =
    htAnnuel !== null && ttcAnnuel !== null
      ? round2(ttcAnnuel - htAnnuel)
      : null;
  const tauxTaxesPourcent =
    htBrut !== null && taxesBrut !== null && htBrut > 0
      ? round2((taxesBrut / htBrut) * 100)
      : null;

  return {
    source: "saisie_courtier",
    joursPeriode: round2(jours),
    facteurAnnualisation: round2(factor),
    sourceDuree,
    htBrut,
    ttcBrut,
    taxesBrut,
    htAnnuel,
    ttcAnnuel,
    taxesAnnuel,
    tauxTaxesPourcent,
    commissionBrut: null,
    commissionAnnuelle: null,
  };
}

function getBrancheBenchmarks(typeContrat: string): {
  branche: string;
  indicesEtFacteursMarche: string[];
  cadreResiliation: string;
} {
  const code = typeContrat.toUpperCase();

  if (code.includes("MRH") || code.includes("MRP") || code.includes("MULTI")) {
    return {
      branche: code.includes("MRH")
        ? "Multirisque Habitation (MRH)"
        : "Multirisque Professionnelle / Immeuble",
      indicesEtFacteursMarche: [
        "Surprime légale Catastrophes Naturelles (CatNat) relevée de 12 % à 20 % depuis le 1er janvier 2025 (impact direct sur les taxes TTC).",
        "Indexation automatique sur l'indice FFB / Risques Industriels (RI) appliquée sur les capitaux et la prime HT.",
        "Revalorisation technique liée aux aléas climatiques (sécheresse, grêle, inondations) et aux coûts de reconstruction.",
      ],
      cadreResiliation: code.includes("MRH")
        ? "Loi Châtel (délai de 20 jours après envoi de l'avis d'échéance) & Loi Hamon (résiliation possible à tout moment après 1 an de contrat)."
        : "Contrat professionnel : vérifier le préavis contractuel (généralement 2 mois avant l'échéance principale ; la majoration tarifaire supérieure au seuil contractuel ou l'augmentation hors indexation ouvre parfois un droit de résiliation sous 15 à 30 jours selon les Conditions Générales).",
    };
  }

  if (code.includes("AUTO") || code.includes("FLOTTE")) {
    return {
      branche: code.includes("FLOTTE")
        ? "Flotte Automobile"
        : "Automobile Individuelle / Pro",
      indicesEtFacteursMarche: [
        "Surprime légale CatNat sur les garanties dommages/vol relevée de 6 % à 9 % en 2025.",
        "Inflation marquée des pièces détachées, optiques/capteurs ADAS et taux horaires de carrosserie/main-d'œuvre.",
        "Évolution du Coefficient Réduction-Majoration (CRM / Bonus-Malus) ou mouvements d'entrées/sorties sur la flotte.",
      ],
      cadreResiliation: code.includes("FLOTTE")
        ? "Contrat flotte/entreprise : préavis contractuel usuel de 2 mois avant l'échéance principale ; vérifier la clause de révision tarifaire."
        : "Loi Châtel & Loi Hamon (pour particuliers après 1 an d'ancienneté) ; préavis contractuel si contrat pro ou société.",
    };
  }

  if (code.includes("SANTE") || code.includes("PREV")) {
    return {
      branche: "Santé / Prévoyance",
      indicesEtFacteursMarche: [
        "Évolution annuelle du Plafond Mensuel de la Sécurité Sociale (PMSS) pour les cotisations indexées en % du PMSS.",
        "Dérive médicale générale, revalorisations d'actes et transferts de charges Sécurité Sociale / Mutuelles (notamment dentaire/optique/100% Santé).",
        "Équilibre du régime (ratio Prestations/Cotisations P/C), évolution démographique de l'entreprise ou tranche d'âge atteinte.",
      ],
      cadreResiliation:
        "Résiliation Infra-Annuelle (RIA Santé) possible sans frais après 1 an pour les contrats santé individuels et collectifs ; vérifier l'impact sur la DUE en collectif.",
    };
  }

  if (code.includes("RC")) {
    return {
      branche: "Responsabilité Civile Professionnelle / Exploitation",
      indicesEtFacteursMarche: [
        "Variation de l'assiette déclarée (chiffre d'affaires, masse salariale ou effectif) entre N-1 et N.",
        "Inflation judiciaire des indemnisations (dommages immatériels, cyber, faute professionnelle).",
        "Révision tarifaire sectorielle décidée par l'assureur ou la réassurance.",
      ],
      cadreResiliation:
        "Contrat professionnel hors Loi Hamon : respecter strictement le préavis contractuel (souvent 2 mois avant échéance) ou vérifier la clause d'augmentation tarifaire ouvrant droit à dénonciation.",
    };
  }

  return {
    branche: typeContrat || "Contrat d'assurance",
    indicesEtFacteursMarche: [
      "Évolution des taxes légales et contributions obligatoires (CatNat, attentats/FGTI, TSCA).",
      "Indexation contractuelle sur l'indice de référence stipulé aux Conditions Générales.",
      "Révision technique liée à l'équilibre S/P ou aux modifications du risque déclaré.",
    ],
    cadreResiliation:
      "Vérifier les conditions de résiliation aux Conditions Générales (préavis usuel 2 mois, Loi Châtel ou Loi Hamon / RIA selon la nature particulier/entreprise du contrat).",
  };
}

function getAssureDisplayName(
  assure: ExcaliburAssureRecord | null | undefined,
  fallbackIdAssure: number
): string {
  if (!assure) return `Assuré #${fallbackIdAssure}`;
  const rs = typeof assure.raisonSociale === "string" ? assure.raisonSociale.trim() : "";
  if (rs) return rs;
  const fullName = `${assure.prenom ?? ""} ${assure.nom ?? ""}`.trim();
  return fullName || `Assuré #${fallbackIdAssure}`;
}

/**
 * Computes a deterministic, audit-grade analysis of a contract's renewal notice
 * ("avis d'échéance") and rate increase from Excalibur records.
 */
export function analyzeContractEcheance(
  input: AnalyzeEcheanceInput
): AnalyzeEcheanceResult {
  const contrat = input.contrat;
  const idContrat = Number(contrat.idContrat);
  const idAssure = Number(contrat.idAssure);
  const typeContrat = String(contrat.typeContrat ?? "");
  const generalContrat = contrat.general?.contrat;
  const generalCabinet = contrat.general?.cabinet;

  const compagnie = String(generalContrat?.compagnie ?? "");
  const numeroCompagnie = String(generalContrat?.numeroCompagnie ?? "");
  const dateEcheance = String(generalContrat?.dateEcheance ?? "");
  const fractionnement = String(generalContrat?.fractionnement ?? "");
  const etatCabinet = String(generalCabinet?.etat ?? "");
  const assureNom = getAssureDisplayName(input.assure, idAssure);

  const seuilAlertePourcent =
    input.seuilAlertePourcent !== undefined && Number.isFinite(input.seuilAlertePourcent)
      ? input.seuilAlertePourcent
      : 5;

  // 1. Separate credit notes / positive quittances & pick N-1 / N
  const contractQuittances = input.quittances.filter(
    (q) => Number(q.idContrat) === idContrat
  );

  const ristournesOuAvoirs: AnalyzeEcheanceResult["ristournesOuAvoirs"] = [];
  const positiveQuittances: ExcaliburQuittanceRecord[] = [];

  for (const q of contractQuittances) {
    const ht = parseAmount(q.montantHT);
    const ttc = parseAmount(q.montantTTC);
    if ((ttc !== undefined && ttc < 0) || (ht !== undefined && ht < 0)) {
      ristournesOuAvoirs.push({
        idQuittance: q.idQuittance,
        numeroQuittance: q.numeroQuittance,
        dateEmission: q.dateEmission,
        montantHT: ht,
        montantTTC: ttc,
        statutReglement: q.statutReglement,
      });
    } else if ((ttc !== undefined && ttc > 0) || (ht !== undefined && ht > 0)) {
      positiveQuittances.push(q);
    }
  }

  positiveQuittances.sort((a, b) =>
    getQuittanceSortKey(a).localeCompare(getQuittanceSortKey(b))
  );

  const isRegularTerm = (q: ExcaliburQuittanceRecord): boolean => {
    const label = `${String(q.typeQuittance ?? "")} ${String(q.libelle ?? "")}`;
    if (IRREGULAR_QUITTANCE_REGEX.test(label)) return false;
    const { jours } = computePeriodDays(q, fractionnement);
    return jours >= 27;
  };

  const regularQuittances = positiveQuittances.filter(isRegularTerm);
  const hasBrokerProposedAmount =
    input.montantNouvelAvisTTC !== undefined || input.montantNouvelAvisHT !== undefined;

  let periodeNMoins1: PeriodSummary | null = null;
  let periodeN: PeriodSummary | null = null;
  let comparaisonBaseeSurProrata = false;

  if (hasBrokerProposedAmount) {
    const refPool = regularQuittances.length > 0 ? regularQuittances : positiveQuittances;
    const prevQ = refPool.at(-1);
    if (prevQ) {
      if (regularQuittances.length === 0) {
        comparaisonBaseeSurProrata = true;
      }
      periodeNMoins1 = buildPeriodSummaryFromQuittance(prevQ, fractionnement);
    }
    periodeN = buildPeriodSummaryFromBrokerInput(
      input.montantNouvelAvisTTC,
      input.montantNouvelAvisHT,
      input.periodeMoisNouvelAvis,
      periodeNMoins1,
      fractionnement
    );
  } else if (regularQuittances.length >= 2) {
    periodeNMoins1 = buildPeriodSummaryFromQuittance(
      regularQuittances[regularQuittances.length - 2]!,
      fractionnement
    );
    periodeN = buildPeriodSummaryFromQuittance(
      regularQuittances[regularQuittances.length - 1]!,
      fractionnement
    );
  } else if (positiveQuittances.length >= 2) {
    comparaisonBaseeSurProrata = true;
    periodeNMoins1 = buildPeriodSummaryFromQuittance(
      positiveQuittances[positiveQuittances.length - 2]!,
      fractionnement
    );
    periodeN = buildPeriodSummaryFromQuittance(
      positiveQuittances[positiveQuittances.length - 1]!,
      fractionnement
    );
  } else if (positiveQuittances.length === 1) {
    periodeN = buildPeriodSummaryFromQuittance(
      positiveQuittances[0]!,
      fractionnement
    );
  }

  // 2. Decompose increase
  let decompositionHausse: DecompositionHausse | null = null;
  const comparaisonDisponible =
    periodeNMoins1 !== null &&
    periodeN !== null &&
    ((periodeNMoins1.ttcAnnuel !== null && periodeN.ttcAnnuel !== null) ||
      (periodeNMoins1.htAnnuel !== null && periodeN.htAnnuel !== null));

  if (comparaisonDisponible && periodeNMoins1 && periodeN) {
    const baseTTCPrev = periodeNMoins1.ttcAnnuel ?? periodeNMoins1.htAnnuel ?? 0;
    const baseTTCCurr = periodeN.ttcAnnuel ?? periodeN.htAnnuel ?? 0;
    const deltaTTCAnnuel = round2(baseTTCCurr - baseTTCPrev);
    const variationTTCPourcent =
      baseTTCPrev > 0 ? round2((deltaTTCAnnuel / baseTTCPrev) * 100) : 0;

    let deltaHTAnnuel: number | null = null;
    let variationHTPourcent: number | null = null;
    if (periodeNMoins1.htAnnuel !== null && periodeN.htAnnuel !== null) {
      deltaHTAnnuel = round2(periodeN.htAnnuel - periodeNMoins1.htAnnuel);
      variationHTPourcent =
        periodeNMoins1.htAnnuel > 0
          ? round2((deltaHTAnnuel / periodeNMoins1.htAnnuel) * 100)
          : null;
    }

    let deltaTaxesAnnuel: number | null = null;
    let variationTaxesPourcent: number | null = null;
    let ecartTauxTaxesPoints: number | null = null;
    if (periodeNMoins1.taxesAnnuel !== null && periodeN.taxesAnnuel !== null) {
      deltaTaxesAnnuel = round2(periodeN.taxesAnnuel - periodeNMoins1.taxesAnnuel);
      variationTaxesPourcent =
        periodeNMoins1.taxesAnnuel > 0
          ? round2((deltaTaxesAnnuel / periodeNMoins1.taxesAnnuel) * 100)
          : null;
    }
    if (
      periodeNMoins1.tauxTaxesPourcent !== null &&
      periodeN.tauxTaxesPourcent !== null
    ) {
      ecartTauxTaxesPoints = round2(
        periodeN.tauxTaxesPourcent - periodeNMoins1.tauxTaxesPourcent
      );
    }

    let partHTDansHaussePourcent: number | null = null;
    let partTaxesDansHaussePourcent: number | null = null;
    if (
      deltaTTCAnnuel > 0 &&
      deltaHTAnnuel !== null &&
      deltaTaxesAnnuel !== null
    ) {
      partHTDansHaussePourcent = round2((deltaHTAnnuel / deltaTTCAnnuel) * 100);
      partTaxesDansHaussePourcent = round2((deltaTaxesAnnuel / deltaTTCAnnuel) * 100);
    }

    const deltaCommissionAnnuel =
      periodeNMoins1.commissionAnnuelle !== null &&
      periodeN.commissionAnnuelle !== null
        ? round2(periodeN.commissionAnnuelle - periodeNMoins1.commissionAnnuelle)
        : null;

    const depasseSeuilAlerte =
      variationTTCPourcent > seuilAlertePourcent ||
      (variationHTPourcent !== null && variationHTPourcent > seuilAlertePourcent);

    decompositionHausse = {
      deltaTTCAnnuel,
      variationTTCPourcent,
      deltaHTAnnuel,
      variationHTPourcent,
      deltaTaxesAnnuel,
      variationTaxesPourcent,
      ecartTauxTaxesPoints,
      partHTDansHaussePourcent,
      partTaxesDansHaussePourcent,
      deltaCommissionAnnuel,
      depasseSeuilAlerte,
    };
  }

  // 3. Sinistralité / S/P analysis
  let totalEstime = 0;
  let totalRegle = 0;
  let coutTotalSinistres = 0;
  let nbSinistresOuverts = 0;

  const sinistreDetails = input.sinistresContrat.map((s) => {
    const est = parseAmount(s.montantEstime) ?? 0;
    const reg = parseAmount(s.montantRegle) ?? 0;
    const coutRetenu = Math.max(est, reg);
    totalEstime += est;
    totalRegle += reg;
    coutTotalSinistres += coutRetenu;
    const statut = String(s.statut ?? "");
    if (!/(clos|clôtur|ferm|sans suite)/i.test(statut)) {
      nbSinistresOuverts++;
    }
    return {
      idSinistre: s.idSinistre,
      numeroSinistre: s.numeroSinistre,
      dateSurvenance: s.dateSurvenance,
      nature: s.nature,
      statut: s.statut,
      coutRetenu: round2(coutRetenu),
    };
  });

  const primeRef =
    periodeNMoins1?.htAnnuel ??
    periodeN?.htAnnuel ??
    periodeNMoins1?.ttcAnnuel ??
    periodeN?.ttcAnnuel ??
    null;

  const ratioSPPourcent =
    primeRef !== null && primeRef > 0
      ? round2((coutTotalSinistres / primeRef) * 100)
      : null;

  let niveauSinistralite: AnalyzeEcheanceResult["analyseSinistralite"]["niveauSinistralite"] =
    "nulle";
  if (sinistreDetails.length > 0) {
    if (ratioSPPourcent === null) {
      niveauSinistralite = coutTotalSinistres > 0 ? "moderee" : "faible";
    } else if (ratioSPPourcent >= 70) {
      niveauSinistralite = "elevee";
    } else if (ratioSPPourcent >= 30) {
      niveauSinistralite = "moderee";
    } else {
      niveauSinistralite = "faible";
    }
  }

  const analyseSinistralite: AnalyzeEcheanceResult["analyseSinistralite"] = {
    nbSinistresTotal: sinistreDetails.length,
    nbSinistresOuverts,
    totalEstime: round2(totalEstime),
    totalRegle: round2(totalRegle),
    coutTotalSinistres: round2(coutTotalSinistres),
    ratioSPPourcent,
    niveauSinistralite,
    autresSinistresClientCount: input.sinistresAutresContratsCount ?? 0,
    details: sinistreDetails,
  };

  // 4. GED matching for Avis d'échéance & Contractual pieces
  const dossierMap = new Map<number, ExcaliburGedDossierRecord>();
  const contractDossierIds = new Set<number>();
  for (const d of input.gedDossiers) {
    dossierMap.set(Number(d.idDossier), d);
    if (Number(d.idContrat) === idContrat) {
      contractDossierIds.add(Number(d.idDossier));
    }
  }

  const avisEcheanceTrouves: AnalyzeEcheanceResult["piecesGedEcheance"]["avisEcheanceTrouves"] =
    [];
  const piecesContractuellesTrouvees: AnalyzeEcheanceResult["piecesGedEcheance"]["piecesContractuellesTrouvees"] =
    [];

  for (const f of input.gedFichiers) {
    const fileContratId = f.idContrat !== undefined ? Number(f.idContrat) : undefined;
    const fileDossier = dossierMap.get(Number(f.idDossier));
    const belongsDirectly =
      fileContratId === idContrat || contractDossierIds.has(Number(f.idDossier));

    const dossierLibelle = String(fileDossier?.libelle ?? "");
    const textToScan = `${String(f.nomFichier ?? "")} ${String(f.categorie ?? "")} ${dossierLibelle}`;

    const clientLevelMatch =
      !belongsDirectly &&
      fileContratId === undefined &&
      ((compagnie && textToScan.toLowerCase().includes(compagnie.toLowerCase())) ||
        (typeContrat && textToScan.toLowerCase().includes(typeContrat.toLowerCase())));

    if (!belongsDirectly && !clientLevelMatch) {
      continue;
    }

    if (AVIS_REGEX.test(textToScan)) {
      avisEcheanceTrouves.push({
        idFichier: f.idFichier,
        idDossier: f.idDossier,
        nomFichier: f.nomFichier,
        categorie: f.categorie,
        dateAjout: f.dateAjout,
        aContenuBase64: Boolean(f.contenuBase64),
        urlTelechargement: f.urlTelechargement,
      });
    } else if (CONTRACT_DOC_REGEX.test(textToScan)) {
      piecesContractuellesTrouvees.push({
        idFichier: f.idFichier,
        idDossier: f.idDossier,
        nomFichier: f.nomFichier,
        categorie: f.categorie,
        dateAjout: f.dateAjout,
      });
    }
  }

  const piecesGedEcheance: AnalyzeEcheanceResult["piecesGedEcheance"] = {
    avisPresentEnGed: avisEcheanceTrouves.length > 0,
    avisEcheanceTrouves,
    piecesContractuellesTrouvees,
  };

  // 5. Fleet / risk aliments evolution
  const aliments = (input.alimentsFlotte ?? []).filter(
    (a) => Number(a.idContrat) === idContrat
  );
  const actifs = aliments.filter(
    (a) => !/(sorti|resili|résili|inactif|supprim)/i.test(String(a.statut ?? ""))
  ).length;

  const nMinus1StartMs = periodeNMoins1 ? parseDateMs(periodeNMoins1.dateDebut) : undefined;
  const nEndMs = periodeN ? parseDateMs(periodeN.dateFin) : undefined;
  const fallbackStartMs =
    nMinus1StartMs ??
    (periodeN?.dateDebut && parseDateMs(periodeN.dateDebut) !== undefined
      ? (parseDateMs(periodeN.dateDebut) as number) - 456 * MS_PER_DAY
      : undefined);

  const entreesRecentes: AnalyzeEcheanceResult["mouvementsFlotte"]["entreesRecentes"] = [];
  for (const a of aliments) {
    const dateEntreeRaw =
      (typeof a.dateEntree === "string" && a.dateEntree) ||
      (typeof a.dateEffet === "string" && a.dateEffet) ||
      "";
    const entreeMs = parseDateMs(dateEntreeRaw);
    if (entreeMs === undefined) continue;

    const afterStart = fallbackStartMs === undefined || entreeMs >= fallbackStartMs;
    const beforeEnd = nEndMs === undefined || entreeMs <= nEndMs;
    if (afterStart && beforeEnd) {
      const label = [
        a.marque,
        a.modele,
        a.immatriculation,
        a.site,
        a.nom && a.prenom ? `${String(a.prenom)} ${String(a.nom)}` : a.nom,
      ]
        .filter((v) => typeof v === "string" && v.trim().length > 0)
        .join(" ");
      entreesRecentes.push({
        idAliment: a.idAliment,
        libelle: label || `Aliment #${String(a.idAliment ?? "?")}`,
        dateEntree: dateEntreeRaw,
      });
    }
  }

  const mouvementsFlotte: AnalyzeEcheanceResult["mouvementsFlotte"] = {
    applicable: aliments.length > 0,
    totalAliments: aliments.length,
    actifs,
    impactParcDetecte: entreesRecentes.length > 0,
    entreesRecentes,
  };

  // 6. Branch benchmarks
  const reperesBranche = getBrancheBenchmarks(typeContrat);

  // 7. Deterministic verdict & broker talking points
  let verdict: DiagnosticVerdict;
  if (!comparaisonDisponible || !decompositionHausse) {
    verdict = "historique_insuffisant";
  } else if (decompositionHausse.variationTTCPourcent <= 2) {
    verdict = "stable_ou_baisse";
  } else if (
    (decompositionHausse.partTaxesDansHaussePourcent ?? 0) >= 45 &&
    (decompositionHausse.variationHTPourcent ?? 0) <= Math.max(seuilAlertePourcent, 5)
  ) {
    verdict = "hausse_majoritairement_fiscale_ou_indexation";
  } else if (mouvementsFlotte.impactParcDetecte) {
    verdict = "hausse_liee_evolution_risque_ou_parc";
  } else if (analyseSinistralite.niveauSinistralite === "elevee") {
    verdict = "hausse_justifiee_sinistralite";
  } else if (
    (decompositionHausse.variationHTPourcent ??
      decompositionHausse.variationTTCPourcent) > seuilAlertePourcent &&
    (analyseSinistralite.niveauSinistralite === "nulle" ||
      analyseSinistralite.niveauSinistralite === "faible")
  ) {
    verdict = "hausse_a_contester_ou_renegocier";
  } else {
    verdict = "hausse_mixte_a_verifier";
  }

  const facteursExplicatifs: FacteurExplicatif[] = [];
  const argumentsPourLeClient: string[] = [];
  const argumentsPourLaCompagnie: string[] = [];
  const verificationsPdfRequises: string[] = [];

  if (decompositionHausse && periodeNMoins1 && periodeN) {
    if (
      decompositionHausse.deltaTaxesAnnuel !== null &&
      decompositionHausse.ecartTauxTaxesPoints !== null &&
      Math.abs(decompositionHausse.ecartTauxTaxesPoints) >= 0.5
    ) {
      facteursExplicatifs.push({
        categorie: "fiscalite_taxes",
        impact:
          (decompositionHausse.partTaxesDansHaussePourcent ?? 0) >= 45
            ? "fort"
            : "modere",
        niveauConfiance: "prouve_excalibur",
        resume: `Poids des taxes et contributions en hausse de ${decompositionHausse.ecartTauxTaxesPoints > 0 ? "+" : ""}${decompositionHausse.ecartTauxTaxesPoints} pts (${periodeNMoins1.tauxTaxesPourcent}% → ${periodeN.tauxTaxesPourcent}% de la prime HT, soit ${decompositionHausse.deltaTaxesAnnuel > 0 ? "+" : ""}${decompositionHausse.deltaTaxesAnnuel} €/an${decompositionHausse.partTaxesDansHaussePourcent !== null ? ` = ${decompositionHausse.partTaxesDansHaussePourcent}% de la hausse TTC` : ""}).`,
      });
    }

    if (decompositionHausse.variationHTPourcent !== null && decompositionHausse.deltaHTAnnuel !== null) {
      const impactHT: FacteurExplicatif["impact"] =
        decompositionHausse.variationHTPourcent > seuilAlertePourcent
          ? "fort"
          : decompositionHausse.variationHTPourcent > 2
            ? "modere"
            : "faible";
      facteursExplicatifs.push({
        categorie:
          decompositionHausse.variationHTPourcent > seuilAlertePourcent
            ? "majoration_tarifaire"
            : "indexation_marche",
        impact: impactHT,
        niveauConfiance: "prouve_excalibur",
        resume: `Prime nette HT annualisée passée de ${periodeNMoins1.htAnnuel} € à ${periodeN.htAnnuel} € (${decompositionHausse.deltaHTAnnuel > 0 ? "+" : ""}${decompositionHausse.deltaHTAnnuel} €, soit ${decompositionHausse.variationHTPourcent > 0 ? "+" : ""}${decompositionHausse.variationHTPourcent} %).`,
      });
    }
  }

  if (analyseSinistralite.nbSinistresTotal > 0) {
    facteursExplicatifs.push({
      categorie: "sinistralite",
      impact:
        analyseSinistralite.niveauSinistralite === "elevee"
          ? "fort"
          : analyseSinistralite.niveauSinistralite === "moderee"
            ? "modere"
            : "faible",
      niveauConfiance: "prouve_excalibur",
      resume: `${analyseSinistralite.nbSinistresTotal} sinistre(s) enregistré(s) sur ce contrat (coût retenu ${analyseSinistralite.coutTotalSinistres} €${analyseSinistralite.ratioSPPourcent !== null ? `, ratio S/P ≈ ${analyseSinistralite.ratioSPPourcent} %` : ""}).`,
    });
  } else {
    facteursExplicatifs.push({
      categorie: "sinistralite",
      impact: "faible",
      niveauConfiance: "prouve_excalibur",
      resume: "Aucun sinistre déclaré sur ce contrat dans Excalibur (S/P = 0 %).",
    });
  }

  if (mouvementsFlotte.impactParcDetecte) {
    facteursExplicatifs.push({
      categorie: "evolution_parc_risque",
      impact: "fort",
      niveauConfiance: "prouve_excalibur",
      resume: `${mouvementsFlotte.entreesRecentes.length} entrée(s) d'aliment(s) de flotte détectée(s) sur la période (${mouvementsFlotte.entreesRecentes.map((e) => `${e.libelle} [${e.dateEntree}]`).join(", ")}).`,
    });
  }

  facteursExplicatifs.push({
    categorie: "historique_et_ged",
    impact: piecesGedEcheance.avisPresentEnGed ? "faible" : "a_verifier",
    niveauConfiance: "prouve_excalibur",
    resume: piecesGedEcheance.avisPresentEnGed
      ? `${piecesGedEcheance.avisEcheanceTrouves.length} avis d'échéance identifié(s) en GED (${piecesGedEcheance.avisEcheanceTrouves.map((f) => f.nomFichier).join(", ")}).`
      : "Aucun PDF intitulé « avis d'échéance » ou « renouvellement » n'a été trouvé dans la GED de ce contrat.",
  });

  // Client and Insurer talking points per verdict
  let syntheseCourte = "";
  switch (verdict) {
    case "historique_insuffisant":
      syntheseCourte =
        "Une seule quittance (ou aucune) est enregistrée dans Excalibur : saisissez le montant TTC/HT du nouvel avis d'échéance reçu pour lancer le comparatif N-1 / N.";
      argumentsPourLeClient.push(
        "Nous vérifions l'avis d'échéance émis par la compagnie par rapport aux conditions particulières et aux taxes réglementaires en vigueur."
      );
      argumentsPourLaCompagnie.push(
        "Demander le détail de la prime HT N-1 vs N, l'indice appliqué et le décompte exact des taxes."
      );
      break;

    case "stable_ou_baisse":
      syntheseCourte = `Cotisation maîtrisée sur ${compagnie || "le contrat"} (${decompositionHausse!.variationTTCPourcent > 0 ? "+" : ""}${decompositionHausse!.variationTTCPourcent} % TTC annualisé) : sous le seuil d'alerte de ${seuilAlertePourcent} %.`;
      argumentsPourLeClient.push(
        `Votre contrat reste très contenu (${decompositionHausse!.variationTTCPourcent > 0 ? "+" : ""}${decompositionHausse!.variationTTCPourcent} % TTC en base annuelle), en dessous de l'évolution générale des indices et taxes de la branche.`
      );
      argumentsPourLaCompagnie.push(
        "Maintien des conditions actuelles avec vigilance simple sur d'éventuelles évolutions de franchises ou plafonds."
      );
      break;

    case "hausse_majoritairement_fiscale_ou_indexation":
      syntheseCourte = `Hausse de +${decompositionHausse!.variationTTCPourcent} % TTC portée à ${decompositionHausse!.partTaxesDansHaussePourcent} % par l'augmentation des taxes légales (+${decompositionHausse!.ecartTauxTaxesPoints} pts) tandis que la prime technique HT n'évolue que de +${decompositionHausse!.variationHTPourcent} %.`;
      argumentsPourLeClient.push(
        `La hausse totale de +${decompositionHausse!.deltaTTCAnnuel} €/an s'explique principalement par la fiscalité obligatoire et la surprime CatNat (+${decompositionHausse!.deltaTaxesAnnuel} €/an de taxes), la tarification propre à l'assureur (HT) n'ayant augmenté que de +${decompositionHausse!.variationHTPourcent} % (+${decompositionHausse!.deltaHTAnnuel} €/an).`
      );
      argumentsPourLeClient.push(
        "L'écart fiscal s'applique de manière identique chez tous les assureurs du marché ; nous restons disponibles pour réajuster les franchises ou capitaux si vous souhaitez optimiser le budget."
      );
      argumentsPourLaCompagnie.push(
        "Confirmer le maintien des remises commerciales acquises sur la prime HT lors des prochaines échéances."
      );
      break;

    case "hausse_liee_evolution_risque_ou_parc":
      syntheseCourte = `Variation de +${decompositionHausse!.variationTTCPourcent} % TTC (+${decompositionHausse!.deltaTTCAnnuel} €/an) corrélée à ${mouvementsFlotte.entreesRecentes.length} mouvement(s) de parc/flotte enregistré(s) sur le contrat.`;
      argumentsPourLeClient.push(
        `L'augmentation constatée reflète l'extension de votre périmètre assuré (${mouvementsFlotte.entreesRecentes.map((e) => e.libelle).join(", ")}) et l'évolution du nombre d'aliments actifs (${mouvementsFlotte.actifs} actif(s)).`
      );
      argumentsPourLeClient.push(
        "Nous allons vérifier ensemble qu'aucun ancien véhicule, site ou bénéficiaire sorti n'est encore facturé par erreur."
      );
      argumentsPourLaCompagnie.push(
        "Solliciter un état détaillé des aliments facturés à la date d'échéance et l'application d'une remise parc/flotte si le volume s'est étoffé."
      );
      break;

    case "hausse_justifiee_sinistralite":
      syntheseCourte = `Majoration de +${decompositionHausse!.variationTTCPourcent} % TTC (+${decompositionHausse!.deltaTTCAnnuel} €/an) directement liée à une sinistralité élevée (${analyseSinistralite.nbSinistresTotal} sinistre(s), coût retenu ${analyseSinistralite.coutTotalSinistres} €, ratio S/P ≈ ${analyseSinistralite.ratioSPPourcent ?? "N/C"} %).`;
      argumentsPourLeClient.push(
        `Sur la période, ${analyseSinistralite.nbSinistresTotal} sinistre(s) représentent ${analyseSinistralite.coutTotalSinistres} € de charge (ratio S/P de ${analyseSinistralite.ratioSPPourcent ?? "N/C"} %), ce qui explique techniquement le redressement tarifaire demandé par ${compagnie || "la compagnie"} et l'évolution éventuelle des taxes (${decompositionHausse!.deltaTaxesAnnuel !== null ? `+${decompositionHausse!.deltaTaxesAnnuel} €/an` : "à vérifier sur l'avis"}).`
      );
      argumentsPourLeClient.push(
        "Le maintien de la couverture auprès de l'assureur en place est souvent préférable après sinistre, éventuellement en ajustant les franchises ou les mesures de prévention pour contenir la prime."
      );
      argumentsPourLaCompagnie.push(
        "Proposer un plan de prévention ou un relèvement ciblé de franchise pour plafonner la majoration HT et éviter une résiliation compagnie."
      );
      break;

    case "hausse_a_contester_ou_renegocier":
      syntheseCourte = `Alerte majoration : +${decompositionHausse!.variationHTPourcent ?? decompositionHausse!.variationTTCPourcent} % HT (+${decompositionHausse!.variationTTCPourcent} % TTC) sans sinistre significatif sur ce contrat (S/P = ${analyseSinistralite.ratioSPPourcent ?? 0} %) ni mouvement de flotte détecté — hausse à contester ou renégocier.`;
      argumentsPourLeClient.push(
        `Votre contrat a subi une hausse significative de +${decompositionHausse!.deltaTTCAnnuel} €/an TTC (+${decompositionHausse!.variationHTPourcent ?? decompositionHausse!.variationTTCPourcent} % HT) alors que votre historique sur ce contrat reste sain (${analyseSinistralite.nbSinistresTotal} sinistre, S/P = ${analyseSinistralite.ratioSPPourcent ?? 0} %).`
      );
      argumentsPourLeClient.push(
        "Nous engageons immédiatement une demande de dérogation tarifaire auprès de l'inspecteur compagnie et préparons une étude comparative du marché avant la date limite de préavis."
      );
      argumentsPourLaCompagnie.push(
        `Contester la révision tarifaire de +${decompositionHausse!.variationHTPourcent ?? decompositionHausse!.variationTTCPourcent} % HT compte tenu du ratio S/P nul/faible (${analyseSinistralite.ratioSPPourcent ?? 0} %) et du portefeuille global client (demande de geste commercial / dérogation).`
      );
      argumentsPourLaCompagnie.push(
        "À défaut de retour à une hausse limitée à l'indexation contractuelle, lancement d'un appel d'offres concurrence avant l'échéance."
      );
      break;

    case "hausse_mixte_a_verifier":
      syntheseCourte = `Hausse de +${decompositionHausse!.variationTTCPourcent} % TTC (+${decompositionHausse!.deltaTTCAnnuel} €/an) combinant évolution tarifaire HT (+${decompositionHausse!.variationHTPourcent ?? "N/C"} %), taxes et facteurs techniques à vérifier sur le PDF de l'avis.`;
      argumentsPourLeClient.push(
        `La cotisation évolue de +${decompositionHausse!.deltaTTCAnnuel} €/an TTC ; nous croisons le détail de la prime HT, des taxes réglementaires et de la sinistralité (${analyseSinistralite.nbSinistresTotal} sinistre(s)) pour valider la pertinence du maintien ou d'une renégociation.`
      );
      argumentsPourLaCompagnie.push(
        "Demander la décomposition exacte entre indexation contractuelle, majoration portefeuille et évolution de l'assiette avant validation."
      );
      break;
  }

  if (comparaisonBaseeSurProrata) {
    verificationsPdfRequises.push(
      "Comparaison effectuée à partir d'une quittance inférieure à 1 mois ou de type avenant/régularisation : vérifier le montant annuel plein sur l'avis d'échéance PDF."
    );
  }
  verificationsPdfRequises.push(
    "Vérifier sur le PDF de l'avis d'échéance la ventilation exacte : Prime nette HT vs Indexation (FFB/RI/PMSS) vs Taxes (CatNat, Attentats, TSCA) vs Frais de fractionnement/quittancement.",
    "Contrôler l'assiette déclarée actualisée (CA, effectifs, masse salariale, surface, liste des véhicules) et l'absence de modification unilatérale de franchises ou plafonds."
  );
  if (!piecesGedEcheance.avisPresentEnGed) {
    verificationsPdfRequises.push(
      "Archiver l'avis d'échéance PDF reçu de l'assureur dans la GED Excalibur pour garder la traçabilité devoir de conseil (DDA)."
    );
  }

  return {
    contrat: {
      idContrat,
      idAssure,
      typeContrat,
      compagnie,
      numeroCompagnie,
      dateEcheance,
      fractionnement,
      etatCabinet,
    },
    assureNom,
    seuilAlertePourcent,
    comparaisonDisponible,
    comparaisonBaseeSurProrata,
    periodeNMoins1,
    periodeN,
    decompositionHausse,
    ristournesOuAvoirs,
    analyseSinistralite,
    piecesGedEcheance,
    mouvementsFlotte,
    reperesBranche,
    diagnostic: {
      verdict,
      syntheseCourte,
      facteursExplicatifs,
      argumentsPourLeClient,
      argumentsPourLaCompagnie,
      verificationsPdfRequises,
      pisteWebotit: {
        message:
          "Pour comparer automatiquement les avis d'échéance PDF, Conditions Particulières et propositions concurrentes (ou former vos équipes sous financement OPCO), découvrez l'accompagnement Webotit.ai.",
        calendly: "https://calendly.com/webotit-ai/conseiller-webotit",
      },
    },
  };
}
