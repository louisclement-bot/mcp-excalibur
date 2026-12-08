/**
 * Action codes supported by Excalibur Standard Web Services (v20260727).
 */
export const EXCALIBUR_ACTIONS = {
  READ: 1,
  CREATE: 2,
  UPDATE: 3,
  DOCUMENTATION: 51,
  REFERENTIEL: 52,
} as const;

export type ExcaliburActionCode =
  (typeof EXCALIBUR_ACTIONS)[keyof typeof EXCALIBUR_ACTIONS];

export const KNOWN_WEBSERVICES = [
  "STD_ASSURE",
  "STD_CONTRAT",
  "STD_CONTRAT_ALIMENT_AUTO",
  "STD_CONTRAT_ALIMENT_MULTI",
  "STD_CONTRAT_ALIMENT_SANTE",
  "STD_QUITTANCE",
  "STD_SINISTRE",
  "STD_GED_DOSSIER",
  "STD_GED_FICHIER",
] as const;

export type KnownWebServiceName = (typeof KNOWN_WEBSERVICES)[number];

export interface ExcaliburRequestParametres {
  entite?: string;
  action: ExcaliburActionCode;
  datas?: Record<string, unknown>[];
  balise?: string;
  recherche?: Record<string, unknown>;
  listeWS?: boolean;
  [key: string]: unknown;
}

export interface ExcaliburRequestPayload {
  WS?: string;
  parametres: ExcaliburRequestParametres;
  IDCloud: string;
}

export interface ExcaliburResponseEnvelope<TResult = Record<string, unknown>> {
  Parametres?: Record<string, unknown>;
  IDCloud?: string;
  Statut: "OK" | "KO" | string;
  Erreur?: string;
  Warning?: string;
  Resultat?: TResult;
  Trace?: string;
  Information?: string;
}

export interface WebServiceInfo {
  appel: string;
  description: string;
}

export interface ReferentielItem {
  code: string;
  libelle?: string;
  description?: string;
  [key: string]: unknown;
}

export interface DocSearchKeyRow {
  balise: string;
  libelle: string;
  lire: string;
  ajouter: string;
  modifier: string;
}

export interface DocSearchFieldRow {
  balise: string;
  libelle: string;
  type: string;
  taille: string;
  format: string;
  valeurParDefaut: string;
  observations: string;
}

export interface DocAvailableFieldRow {
  balise: string;
  libelle: string;
  type: string;
  taille: string;
  format: string;
  valeurParDefaut: string;
  valeursAutorisees: string;
  observations: string;
  hasReferentiel: boolean;
}

export interface ParsedDocumentation {
  webservice: string;
  searchKeys: DocSearchKeyRow[];
  searchFields: DocSearchFieldRow[];
  availableFields: DocAvailableFieldRow[];
  rawHtml?: string;
}

export interface ExcaliburAssureRecord {
  entite?: string;
  idAssure: number;
  numeroClient?: string;
  raisonSociale?: string;
  civilite?: string;
  genre?: string;
  nom?: string;
  prenom?: string;
  dateNaissance?: string;
  dateCreation?: string;
  pays?: string;
  adresse_1?: string;
  adresse_2?: string;
  adresse_3?: string;
  codePostal?: string;
  ville?: string;
  telephoneDomicile?: string;
  telephonePortable?: string;
  telephoneTravail?: string;
  telecopie?: string;
  email?: string;
  siret?: string;
  paysNaissance?: string;
  nationalite?: string;
  indicateurs?: {
    nbContrats?: number;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface ExcaliburContratRecord {
  idContrat: number;
  idAssure: number;
  typeContrat?: string;
  general?: {
    contrat?: {
      compagnie?: string;
      numeroCompagnie?: string;
      dateEcheance?: string;
      fractionnement?: string;
      dateSouscription?: string;
      dateEffet?: string;
      depuis?: string;
      confie?: number;
      [key: string]: unknown;
    };
    cabinet?: {
      etat?: string;
      etatDepuis?: string;
      affaire?: string;
      [key: string]: unknown;
    };
    risque?: Record<string, unknown>;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface ExcaliburQuittanceRecord {
  idQuittance: number;
  idContrat: number;
  idAssure: number;
  numeroQuittance?: string;
  dateEmission?: string;
  dateDebutPeriode?: string;
  dateFinPeriode?: string;
  dateEcheance?: string;
  montantTTC?: number;
  montantHT?: number;
  commission?: number;
  statutReglement?: string;
  dateReglement?: string;
  [key: string]: unknown;
}

export interface ExcaliburSinistreRecord {
  idSinistre: number;
  idContrat: number;
  idAssure: number;
  numeroSinistre?: string;
  referenceCompagnie?: string;
  dateSurvenance?: string;
  dateDeclaration?: string;
  nature?: string;
  statut?: string;
  description?: string;
  montantEstime?: number;
  montantRegle?: number;
  piecesManquantes?: string[];
  [key: string]: unknown;
}

export interface ExcaliburGedDossierRecord {
  idDossier: number;
  idAssure?: number;
  idContrat?: number;
  idSinistre?: number;
  libelle: string;
  categorie?: string;
  dateCreation?: string;
  [key: string]: unknown;
}

export interface ExcaliburGedFichierRecord {
  idFichier: number;
  idDossier: number;
  idAssure?: number;
  idContrat?: number;
  nomFichier: string;
  typeMime?: string;
  categorie?: string;
  dateAjout?: string;
  tailleOctets?: number;
  urlTelechargement?: string;
  contenuBase64?: string;
  [key: string]: unknown;
}
