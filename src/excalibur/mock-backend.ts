import http from "node:http";
import type { AddressInfo } from "node:net";
import {
  EXCALIBUR_ACTIONS,
  type ExcaliburAssureRecord,
  type ExcaliburContratRecord,
  type ExcaliburGedDossierRecord,
  type ExcaliburGedFichierRecord,
  type ExcaliburQuittanceRecord,
  type ExcaliburRequestPayload,
  type ExcaliburResponseEnvelope,
  type ExcaliburSinistreRecord,
  type ReferentielItem,
  type WebServiceInfo,
} from "./types.js";
import { expandDottedObject } from "./utils.js";

export interface MockCallResult {
  status: number;
  contentType: "application/json" | "text/html";
  body: string;
}

const AVAILABLE_WS: WebServiceInfo[] = [
  {
    appel: "STD_ASSURE",
    description: "Permet de créer, modifier et consulter les données d'un assuré.",
  },
  {
    appel: "STD_CONTRAT",
    description: "Permet de créer, modifier et consulter les données d'un contrat.",
  },
  {
    appel: "STD_CONTRAT_ALIMENT_AUTO",
    description: "Gestion des Aliments (entrées-sorties) d'un contrat de flotte automobile.",
  },
  {
    appel: "STD_CONTRAT_ALIMENT_MULTI",
    description: "Gestion des Aliments (entrées-sorties) d'un contrat de flotte Multirisque.",
  },
  {
    appel: "STD_CONTRAT_ALIMENT_SANTE",
    description: "Gestion des Aliments (entrées-sorties) d'un contrat de flotte santé.",
  },
  {
    appel: "STD_QUITTANCE",
    description: "Permet de créer et consulter une quittance.",
  },
  {
    appel: "STD_SINISTRE",
    description: "Déclaration, consultation et suivi des dossiers de sinistres.",
  },
  {
    appel: "STD_GED_DOSSIER",
    description: "Gestion et consultation des dossiers GED / GEIDE.",
  },
  {
    appel: "STD_GED_FICHIER",
    description: "Gestion et consultation des fichiers GED / GEIDE.",
  },
];

const REFERENTIELS: Record<string, ReferentielItem[]> = {
  pays: [
    { code: "France" },
    { code: "Belgique" },
    { code: "Suisse" },
    { code: "Luxembourg" },
    { code: "Italie" },
    { code: "Espagne" },
    { code: "Allemagne" },
  ],
  compagnie: [
    { code: "AXA" },
    { code: "ALLIANZ" },
    { code: "GENERALI" },
    { code: "SWISSLIFE" },
    { code: "MMA" },
    { code: "GROUPAMA" },
    { code: "ALPTIS" },
    { code: "APRIL" },
  ],
  fractionnement: [
    { code: "Annuel" },
    { code: "Semestriel" },
    { code: "Trimestriel" },
    { code: "Mensuel" },
  ],
  typeContrat: [
    { code: "AUTO", description: "Automobile individuel" },
    { code: "AUTO2", description: "Automobile étendu" },
    { code: "FLOTTE_AUTO", description: "Flotte Automobile" },
    { code: "RC_PRO", description: "Responsabilité Civile Professionnelle" },
    { code: "MRH", description: "Multirisque Habitation" },
    { code: "MRP", description: "Multirisque Professionnelle" },
    { code: "SANTE_COLL", description: "Santé Collective" },
  ],
  etat: [
    { code: "En cours" },
    { code: "Proposition" },
    { code: "Suspendu" },
    { code: "Résilié" },
  ],
};

function renderHtmlDoc(ws: string): string {
  const searchRowsByWs: Record<string, Array<[string, string, string, string, string]>> = {
    STD_ASSURE: [
      ["idAssure", "Identifiant client", "x", "-", "x"],
      ["idApporteur", "Identifiant apporteur", "x", "-", "-"],
      ["recherche.nom", "Recherche par nom ou raison sociale (commence par)", "x", "-", "-"],
      ["recherche.ville", "Recherche par nom de ville (commence par)", "x", "-", "-"],
      ["recherche.numero", "Recherche par numéro client (strict)", "x", "-", "-"],
      ["recherche.numero_datecreation", "Numéro client + date création", "x", "-", "-"],
    ],
    STD_CONTRAT: [
      ["idContrat", "Identifiant contrat", "x", "-", "x"],
      ["idAssure", "Identifiant assuré", "x", "x", "-"],
      ["typeContrat", "Code type de contrat", "x", "x", "-"],
      ["recherche.numeroCompagnie", "Numéro de police compagnie", "x", "-", "-"],
    ],
  };

  const searchKeys = searchRowsByWs[ws] ?? [
    ["id", "Identifiant principal", "x", "-", "x"],
    ["idAssure", "Identifiant assuré", "x", "x", "-"],
    ["idContrat", "Identifiant contrat", "x", "x", "-"],
  ];

  const availableFieldsByWs: Record<string, Array<[string, string, string, string, string, string, string, string]>> = {
    STD_ASSURE: [
      ["idAssure", "Identifiant client", "Numérique", "", "", "", "", ""],
      ["numeroClient", "N° client", "Chaîne", "20", "", "", "", ""],
      ["raisonSociale", "Raison sociale", "Chaîne", "70", "", "", "", ""],
      ["civilite", "Civilité", "Chaîne", "10", "", "", "M, Mme, Ste", ""],
      ["genre", "Genre", "Chaîne", "20", "", "", "Particulier, Entreprise", ""],
      ["nom", "Nom de famille", "Chaîne", "50", "", "", "", ""],
      ["prenom", "Prénom", "Chaîne", "50", "", "", "", ""],
      ["dateNaissance", "Date de naissance", "Date", "8", "AAAAMMJJ", "", "", ""],
      ["pays", "Pays", "Chaîne", "60", "", "France", "France, Belgique, Suisse...", "Utilisez le web service en mode référentiel pour obtenir la liste des données."],
      ["adresse_1", "Adresse ligne 1", "Chaîne", "100", "", "", "", ""],
      ["codePostal", "Code postal", "Chaîne", "10", "", "", "", ""],
      ["ville", "Ville", "Chaîne", "50", "", "", "", ""],
      ["email", "Adresse email", "Chaîne", "100", "", "", "", ""],
      ["telephonePortable", "Téléphone portable", "Chaîne", "20", "", "", "", ""],
      ["siret", "SIRET", "Chaîne", "14", "", "", "", ""],
    ],
    STD_CONTRAT: [
      ["idContrat", "Identifiant contrat", "Numérique", "", "", "", "", ""],
      ["general.contrat.compagnie", "Compagnie", "Chaîne", "50", "", "", "AXA, SWISSLIFE...", "Utilisez le web service en mode référentiel pour obtenir la liste des données."],
      ["general.contrat.numeroCompagnie", "N° police", "Chaîne", "50", "", "", "", ""],
      ["general.contrat.dateEcheance", "Échéance principale", "Chaîne", "5", "JJ/MM", "", "", ""],
      ["general.contrat.fractionnement", "Fractionnement", "Chaîne", "20", "", "Annuel", "Annuel, Mensuel...", "Utilisez le web service en mode référentiel pour obtenir la liste des données."],
      ["general.contrat.dateSouscription", "Date de souscription", "Date", "8", "AAAAMMJJ", "", "", ""],
      ["general.contrat.dateEffet", "Date d'effet", "Date", "8", "AAAAMMJJ", "", "", ""],
      ["general.cabinet.etat", "État cabinet", "Chaîne", "30", "", "", "En cours, Résilié...", "Utilisez le web service en mode référentiel pour obtenir la liste des données."],
    ],
  };

  const fields = availableFieldsByWs[ws] ?? [
    ["id", "Identifiant", "Numérique", "", "", "", "", ""],
    ["statut", "Statut", "Chaîne", "30", "", "", "", ""],
  ];

  const trKeys = searchKeys
    .map(
      (r) =>
        `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td></tr>`
    )
    .join("");

  const trFields = fields
    .map(
      (r) =>
        `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td>${r[5]}</td><td>${r[6]}</td><td>${r[7]}</td></tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><title>Documentation ${ws}</title></head>
<body>
  <h1>Documentation ${ws}</h1>
  <h2>Clés de recherche</h2>
  <table>
    <tr><th>Balise JSON</th><th>Libellé</th><th>Lire</th><th>Ajouter</th><th>Modifier</th></tr>
    ${trKeys}
  </table>
  <h2>Détails des champs disponibles pour la recherche</h2>
  <table>
    <tr><th>Balise JSON</th><th>Libellé</th><th>Type donnée</th><th>Taille</th><th>Format</th><th>Valeur par défaut</th><th>Observations</th></tr>
    <tr><td>recherche.nom</td><td>Nom de l'assuré</td><td>Chaîne</td><td>50</td><td></td><td></td><td>Critère commence par</td></tr>
    <tr><td>recherche.ville</td><td>Nom de la ville</td><td>Chaîne</td><td>30</td><td></td><td></td><td>Critère commence par</td></tr>
    <tr><td>recherche.numeroClient</td><td>Numéro de l'assuré</td><td>Chaîne</td><td>30</td><td></td><td></td><td>Recherche stricte</td></tr>
    <tr><td>recherche.dateCreation</td><td>Date de création</td><td>Date</td><td>8</td><td>AAAAMMJJ</td><td>19000101</td><td></td></tr>
  </table>
  <h2>Champs disponibles</h2>
  <table>
    <tr><th>Balise JSON</th><th>Libellé</th><th>Type donnée</th><th>Taille</th><th>Format</th><th>Valeur par défaut</th><th>Valeurs autorisées</th><th>Observations</th></tr>
    ${trFields}
  </table>
</body>
</html>`;
}

export class MockExcaliburBackend {
  private assures: ExcaliburAssureRecord[] = [
    {
      entite: "DEMO",
      idAssure: 152,
      numeroClient: "CLI-00152",
      raisonSociale: "CABINET HORIZON COURTAGE SAS",
      genre: "Entreprise",
      nom: "",
      prenom: "",
      dateNaissance: "",
      dateCreation: "20240115",
      pays: "France",
      indicateurs: { nbContrats: 2 },
      adresse_1: "12 RUE DU COMMERCE",
      codePostal: "76000",
      ville: "ROUEN",
      telephoneTravail: "01 02 03 04 05",
      email: "contact@exemple-courtage.fr",
      siret: "90011223300014",
    },
    {
      entite: "DEMO",
      idAssure: 502,
      numeroClient: "CLI-00502",
      raisonSociale: "ATELIER VAL DE SEINE SARL",
      genre: "Entreprise",
      nom: "",
      prenom: "",
      dateNaissance: "",
      dateCreation: "20240310",
      pays: "France",
      indicateurs: { nbContrats: 2 },
      adresse_1: "14 RUE DES TILLEULS",
      adresse_2: "PARC VAL DE SEINE - BAT B",
      codePostal: "92100",
      ville: "BOULOGNE-BILLANCOURT",
      telephoneDomicile: "01 02 03 06 07",
      email: "atelier@exemple-courtage.fr",
      siret: "90011223300022",
    },
    {
      entite: "DEMO",
      idAssure: 810,
      numeroClient: "CLI-00810",
      raisonSociale: "",
      civilite: "M",
      genre: "Particulier",
      nom: "DUPONT",
      prenom: "Marc",
      dateNaissance: "19820514",
      dateCreation: "20250201",
      pays: "France",
      indicateurs: { nbContrats: 1 },
      adresse_1: "48 AVENUE VICTOR HUGO",
      codePostal: "75016",
      ville: "PARIS",
      telephonePortable: "06 12 34 56 78",
      email: "marc.dupont@example.fr",
    },
    {
      entite: "DEMO",
      idAssure: 905,
      numeroClient: "CLI-00905",
      raisonSociale: "BOULANGERIE NORMANDIE SARL",
      genre: "Entreprise",
      dateCreation: "20250618",
      pays: "France",
      indicateurs: { nbContrats: 1 },
      adresse_1: "3 PLACE DU MARCHE",
      codePostal: "14000",
      ville: "CAEN",
      telephoneTravail: "02 31 00 11 22",
      email: "direction@boulangerie-normandie.example.fr",
      siret: "81234567800019",
    },
  ];

  private contrats: ExcaliburContratRecord[] = [
    {
      idContrat: 1001,
      idAssure: 152,
      typeContrat: "RC_PRO",
      general: {
        contrat: {
          compagnie: "AXA",
          numeroCompagnie: "AXA-RCP-88412",
          dateEcheance: "01/01",
          fractionnement: "Annuel",
          dateSouscription: "20251215",
          dateEffet: "20260101",
          confie: 1,
        },
        cabinet: { etat: "En cours", etatDepuis: "20260101", affaire: "Renouvellement" },
        risque: { activite: "Courtage d'assurance", chiffreAffaires: 3500000 },
      },
    },
    {
      idContrat: 1002,
      idAssure: 152,
      typeContrat: "SANTE_COLL",
      general: {
        contrat: {
          compagnie: "SWISSLIFE",
          numeroCompagnie: "SL-SC-44901",
          dateEcheance: "01/01",
          fractionnement: "Mensuel",
          dateSouscription: "20251120",
          dateEffet: "20260101",
          confie: 1,
        },
        cabinet: { etat: "En cours", etatDepuis: "20260101", affaire: "Nouvelle" },
        risque: { college: "Ensemble du personnel", effectif: 28 },
      },
    },
    {
      idContrat: 1003,
      idAssure: 502,
      typeContrat: "AUTO2",
      general: {
        contrat: {
          compagnie: "SWISSLIFE",
          numeroCompagnie: "XYZ5621aza",
          dateEcheance: "01/06",
          fractionnement: "Mensuel",
          dateSouscription: "20260420",
          dateEffet: "20260601",
          confie: 1,
        },
        cabinet: { etat: "En cours", etatDepuis: "20260601", affaire: "Nouvelle" },
        risque: { vehicule: "PEUGEOT", immatriculation: "AA-123-ZZ", modele: "508" },
      },
    },
    {
      idContrat: 1004,
      idAssure: 502,
      typeContrat: "FLOTTE_AUTO",
      general: {
        contrat: {
          compagnie: "ALLIANZ",
          numeroCompagnie: "ALZ-FLT-7731",
          dateEcheance: "01/03",
          fractionnement: "Trimestriel",
          dateSouscription: "20260210",
          dateEffet: "20260301",
          confie: 1,
        },
        cabinet: { etat: "En cours", etatDepuis: "20260301", affaire: "Nouvelle" },
        risque: { nbVehicules: 2 },
      },
    },
    {
      idContrat: 1005,
      idAssure: 810,
      typeContrat: "MRH",
      general: {
        contrat: {
          compagnie: "GENERALI",
          numeroCompagnie: "GEN-MRH-33102",
          dateEcheance: "15/09",
          fractionnement: "Annuel",
          dateSouscription: "20250901",
          dateEffet: "20250915",
          confie: 1,
        },
        cabinet: { etat: "En cours", etatDepuis: "20250915", affaire: "Nouvelle" },
        risque: { adresse: "48 AVENUE VICTOR HUGO 75016 PARIS", pieces: 4 },
      },
    },
    {
      idContrat: 1006,
      idAssure: 905,
      typeContrat: "MRP",
      general: {
        contrat: {
          compagnie: "MMA",
          numeroCompagnie: "MMA-MRP-55910",
          dateEcheance: "01/07",
          fractionnement: "Semestriel",
          dateSouscription: "20250620",
          dateEffet: "20250701",
          confie: 1,
        },
        cabinet: { etat: "En cours", etatDepuis: "20250701", affaire: "Nouvelle" },
        risque: { activite: "Boulangerie-Pâtisserie", surfaceM2: 180 },
      },
    },
  ];

  private flotteAuto: Record<string, unknown>[] = [
    {
      idAliment: 2001,
      idContrat: 1004,
      immatriculation: "GC-456-RT",
      marque: "RENAULT",
      modele: "CLIO V",
      dateEntree: "20260301",
      statut: "Actif",
    },
    {
      idAliment: 2002,
      idContrat: 1004,
      immatriculation: "HD-789-KL",
      marque: "PEUGEOT",
      modele: "3008",
      dateEntree: "20260301",
      statut: "Actif",
    },
  ];

  private flotteMulti: Record<string, unknown>[] = [
    {
      idAliment: 3001,
      idContrat: 1006,
      site: "Atelier Caen Nord",
      adresse: "10 Rue de l'Industrie, 14000 Caen",
      capitalAssure: 450000,
      statut: "Actif",
    },
  ];

  private flotteSante: Record<string, unknown>[] = [
    {
      idAliment: 4001,
      idContrat: 1002,
      nom: "LEFEBVRE",
      prenom: "Claire",
      college: "Cadres",
      dateEntree: "20260101",
      statut: "Actif",
    },
  ];

  private quittances: ExcaliburQuittanceRecord[] = [
    {
      idQuittance: 5001,
      idContrat: 1001,
      idAssure: 152,
      numeroQuittance: "Q-2026-0001",
      dateEmission: "20260101",
      dateDebutPeriode: "20260101",
      dateFinPeriode: "20261231",
      dateEcheance: "20260131",
      montantHT: 4100,
      montantTTC: 4469,
      commission: 615,
      statutReglement: "Payée",
      dateReglement: "20260118",
    },
    {
      idQuittance: 5002,
      idContrat: 1002,
      idAssure: 152,
      numeroQuittance: "Q-2026-0002",
      dateEmission: "20261101",
      dateDebutPeriode: "20261101",
      dateFinPeriode: "20261130",
      dateEcheance: "20261115",
      montantHT: 2150,
      montantTTC: 2435.5,
      commission: 215,
      statutReglement: "Impayée",
    },
    {
      idQuittance: 5003,
      idContrat: 1003,
      idAssure: 502,
      numeroQuittance: "Q-2026-0003",
      dateEmission: "20260601",
      dateDebutPeriode: "20260601",
      dateFinPeriode: "20260630",
      dateEcheance: "20260615",
      montantHT: 75,
      montantTTC: 89.5,
      commission: 11.25,
      statutReglement: "Payée",
      dateReglement: "20260610",
    },
    {
      idQuittance: 5004,
      idContrat: 1006,
      idAssure: 905,
      numeroQuittance: "Q-2026-0004",
      dateEmission: "20260701",
      dateDebutPeriode: "20260701",
      dateFinPeriode: "20261231",
      dateEcheance: "20260720",
      montantHT: 1850,
      montantTTC: 2190,
      commission: 310,
      statutReglement: "Impayée",
    },
    {
      idQuittance: 5010,
      idContrat: 1006,
      idAssure: 905,
      numeroQuittance: "Q-2025-0010",
      dateEmission: "20250701",
      dateDebutPeriode: "20250701",
      dateFinPeriode: "20251231",
      dateEcheance: "20250720",
      montantHT: 1450,
      montantTTC: 1624,
      commission: 245,
      statutReglement: "Payée",
      dateReglement: "20250715",
    },
    {
      idQuittance: 5011,
      idContrat: 1001,
      idAssure: 152,
      numeroQuittance: "Q-2025-0011",
      dateEmission: "20250101",
      dateDebutPeriode: "20250101",
      dateFinPeriode: "20251231",
      dateEcheance: "20250131",
      montantHT: 3550,
      montantTTC: 3869.5,
      commission: 532.5,
      statutReglement: "Payée",
      dateReglement: "20250116",
    },
    {
      idQuittance: 5012,
      idContrat: 1005,
      idAssure: 810,
      numeroQuittance: "Q-2025-0012",
      dateEmission: "20250915",
      dateDebutPeriode: "20250915",
      dateFinPeriode: "20260914",
      dateEcheance: "20250930",
      montantHT: 460,
      montantTTC: 552,
      commission: 69,
      statutReglement: "Payée",
      dateReglement: "20250920",
    },
    {
      idQuittance: 5013,
      idContrat: 1005,
      idAssure: 810,
      numeroQuittance: "Q-2026-0013",
      dateEmission: "20260915",
      dateDebutPeriode: "20260915",
      dateFinPeriode: "20270914",
      dateEcheance: "20260930",
      montantHT: 478,
      montantTTC: 615,
      commission: 71.7,
      statutReglement: "À payer",
    },
    {
      idQuittance: 5014,
      idContrat: 1004,
      idAssure: 502,
      numeroQuittance: "Q-2025-0014",
      dateEmission: "20251201",
      dateDebutPeriode: "20251201",
      dateFinPeriode: "20260228",
      dateEcheance: "20251215",
      montantHT: 620,
      montantTTC: 731.6,
      commission: 80.6,
      statutReglement: "Payée",
      dateReglement: "20251210",
    },
    {
      idQuittance: 5015,
      idContrat: 1004,
      idAssure: 502,
      numeroQuittance: "Q-2026-0015",
      dateEmission: "20260301",
      dateDebutPeriode: "20260301",
      dateFinPeriode: "20260531",
      dateEcheance: "20260315",
      montantHT: 980,
      montantTTC: 1156.4,
      commission: 127.4,
      statutReglement: "Payée",
      dateReglement: "20260312",
    },
  ];

  private sinistres: ExcaliburSinistreRecord[] = [
    {
      idSinistre: 6001,
      idContrat: 1003,
      idAssure: 502,
      numeroSinistre: "SIN-2026-014",
      referenceCompagnie: "SL-SIN-9921",
      dateSurvenance: "20260820",
      dateDeclaration: "20260822",
      nature: "Bris de glace / Collision parking",
      statut: "En attente de pièces",
      description: "Choc avant droit sur parking client",
      montantEstime: 2400,
      montantRegle: 0,
      piecesManquantes: ["Constat amiable signé", "Devis garage agréé"],
    },
    {
      idSinistre: 6002,
      idContrat: 1006,
      idAssure: 905,
      numeroSinistre: "SIN-2026-021",
      referenceCompagnie: "MMA-SIN-4110",
      dateSurvenance: "20261005",
      dateDeclaration: "20261006",
      nature: "Dégât des eaux",
      statut: "Expertise en cours",
      description: "Fuite canalisation sous laboratoire pâtisserie",
      montantEstime: 14500,
      montantRegle: 3000,
      piecesManquantes: ["Facture réparation plomberie"],
    },
  ];

  private gedDossiers: ExcaliburGedDossierRecord[] = [
    {
      idDossier: 7001,
      idAssure: 152,
      idContrat: 1001,
      libelle: "Dossier Souscription & RC Pro 2026",
      categorie: "Contrats",
      dateCreation: "20260102",
    },
    {
      idDossier: 7002,
      idAssure: 502,
      idContrat: 1003,
      idSinistre: 6001,
      libelle: "Sinistre SIN-2026-014 Peugeot 508",
      categorie: "Sinistres",
      dateCreation: "20260822",
    },
    {
      idDossier: 7003,
      idAssure: 905,
      idContrat: 1006,
      libelle: "Avis d'échéance & Renouvellement MRP 2026",
      categorie: "Renouvellement",
      dateCreation: "20260515",
    },
    {
      idDossier: 7004,
      idAssure: 810,
      idContrat: 1005,
      libelle: "Avis d'échéance MRH Generali 2026",
      categorie: "Renouvellement",
      dateCreation: "20260725",
    },
  ];

  private gedFichiers: ExcaliburGedFichierRecord[] = [
    {
      idFichier: 8001,
      idDossier: 7001,
      idAssure: 152,
      idContrat: 1001,
      nomFichier: "CP_RC_PRO_AXA_2026.pdf",
      typeMime: "application/pdf",
      categorie: "Conditions Particulières",
      dateAjout: "20260102",
      tailleOctets: 245120,
    },
    {
      idFichier: 8002,
      idDossier: 7002,
      idAssure: 502,
      idContrat: 1003,
      nomFichier: "Declaration_Sinistre_SIN_2026_014.pdf",
      typeMime: "application/pdf",
      categorie: "Déclaration",
      dateAjout: "20260822",
      tailleOctets: 118400,
    },
    {
      idFichier: 8003,
      idDossier: 7003,
      idAssure: 905,
      idContrat: 1006,
      nomFichier: "Avis_Echeance_MMA_MRP_2026.pdf",
      typeMime: "application/pdf",
      categorie: "Avis d'échéance",
      dateAjout: "20260515",
      tailleOctets: 184320,
    },
    {
      idFichier: 8004,
      idDossier: 7001,
      idAssure: 152,
      idContrat: 1001,
      nomFichier: "Avis_Echeance_AXA_RC_PRO_2026.pdf",
      typeMime: "application/pdf",
      categorie: "Avis d'échéance",
      dateAjout: "20251112",
      tailleOctets: 162900,
    },
    {
      idFichier: 8005,
      idDossier: 7004,
      idAssure: 810,
      idContrat: 1005,
      nomFichier: "Avis_Echeance_Generali_MRH_2026.pdf",
      typeMime: "application/pdf",
      categorie: "Avis d'échéance",
      dateAjout: "20260725",
      tailleOctets: 149500,
    },
  ];

  private nextId = 9100;

  handleRequest(path: string, payload: ExcaliburRequestPayload): MockCallResult {
    const cleanPath = path.replace(/^\/+/, "");
    const parametres = payload.parametres ?? ({} as ExcaliburRequestPayload["parametres"]);
    const idCloud = payload.IDCloud ?? "DEMO1";

    if (
      cleanPath.endsWith("liste_ws_standards") ||
      parametres.listeWS === true
    ) {
      return this.jsonOk(payload, idCloud, {
        message: "Liste des webservices disponibles à la date du jour.",
        WSdispo: AVAILABLE_WS,
      });
    }

    const wsMatch = /(?:^|\/)v1\/([^/?]+)$/.exec(cleanPath);
    const ws = payload.WS || (wsMatch ? wsMatch[1] : "");

    if (!ws) {
      return this.jsonKo(
        payload,
        idCloud,
        "Webservice non précisé (ni dans l'URL /v1/{WS}, ni dans la clé JSON WS).",
        400
      );
    }

    if (!parametres.entite) {
      return this.jsonKo(
        payload,
        idCloud,
        "Le paramètre obligatoire 'entite' est manquant.",
        400
      );
    }

    const action = Number(parametres.action);
    if (action === EXCALIBUR_ACTIONS.DOCUMENTATION) {
      return {
        status: 200,
        contentType: "text/html",
        body: renderHtmlDoc(ws),
      };
    }

    if (action === EXCALIBUR_ACTIONS.REFERENTIEL) {
      const balise = String(parametres.balise ?? "");
      if (!balise) {
        return this.jsonKo(payload, idCloud, "Le paramètre 'balise' est obligatoire pour l'action 52.", 400);
      }
      const list = REFERENTIELS[balise] ?? [];
      return this.jsonOk(payload, idCloud, {
        referentiel: list,
        message: `Référentiel '${balise}' (${list.length} élément(s)).`,
      });
    }

    switch (ws) {
      case "STD_ASSURE":
        return this.handleAssure(action, parametres, payload, idCloud);
      case "STD_CONTRAT":
        return this.handleContrat(action, parametres, payload, idCloud);
      case "STD_CONTRAT_ALIMENT_AUTO":
        return this.handleGenericCollection(
          this.flotteAuto,
          "idAliment",
          action,
          parametres,
          payload,
          idCloud
        );
      case "STD_CONTRAT_ALIMENT_MULTI":
        return this.handleGenericCollection(
          this.flotteMulti,
          "idAliment",
          action,
          parametres,
          payload,
          idCloud
        );
      case "STD_CONTRAT_ALIMENT_SANTE":
        return this.handleGenericCollection(
          this.flotteSante,
          "idAliment",
          action,
          parametres,
          payload,
          idCloud
        );
      case "STD_QUITTANCE":
        return this.handleGenericCollection(
          this.quittances,
          "idQuittance",
          action,
          parametres,
          payload,
          idCloud
        );
      case "STD_SINISTRE":
        return this.handleGenericCollection(
          this.sinistres,
          "idSinistre",
          action,
          parametres,
          payload,
          idCloud
        );
      case "STD_GED_DOSSIER":
        return this.handleGenericCollection(
          this.gedDossiers,
          "idDossier",
          action,
          parametres,
          payload,
          idCloud
        );
      case "STD_GED_FICHIER":
        return this.handleGenericCollection(
          this.gedFichiers,
          "idFichier",
          action,
          parametres,
          payload,
          idCloud
        );
      default:
        return this.jsonKo(payload, idCloud, `Webservice inconnu: ${ws}`, 400);
    }
  }

  private handleAssure(
    action: number,
    parametres: ExcaliburRequestPayload["parametres"],
    payload: ExcaliburRequestPayload,
    idCloud: string
  ): MockCallResult {
    if (action === EXCALIBUR_ACTIONS.READ) {
      let rows = [...this.assures];
      if (parametres.idAssure !== undefined) {
        const target = Number(parametres.idAssure);
        rows = rows.filter((a) => a.idAssure === target);
      } else if (parametres.recherche && typeof parametres.recherche === "object") {
        const r = parametres.recherche as Record<string, unknown>;
        const type = String(r.type ?? "");
        if (type === "nom" || r.nom) {
          const needle = String(r.nom ?? "").toLowerCase();
          rows = rows.filter(
            (a) =>
              (a.nom ?? "").toLowerCase().startsWith(needle) ||
              (a.raisonSociale ?? "").toLowerCase().startsWith(needle)
          );
        } else if (type === "ville" || r.ville) {
          const needle = String(r.ville ?? "").toLowerCase();
          rows = rows.filter((a) => (a.ville ?? "").toLowerCase().startsWith(needle));
        } else if (type === "numero" || type === "numero_datecreation" || r.numeroClient) {
          const num = String(r.numeroClient ?? "").toLowerCase();
          rows = rows.filter((a) => (a.numeroClient ?? "").toLowerCase() === num);
          if (r.dateCreation) {
            const minDate = String(r.dateCreation);
            rows = rows.filter((a) => (a.dateCreation ?? "") >= minDate);
          }
        }
      }
      return this.jsonOk(payload, idCloud, {
        Datas: rows,
        message: `${rows.length} assuré(s) trouvé(s).`,
      });
    }

    if (action === EXCALIBUR_ACTIONS.CREATE) {
      const datas = Array.isArray(parametres.datas) ? parametres.datas : [];
      if (datas.length === 0) {
        return this.jsonKo(payload, idCloud, "Balise 'datas' vide ou manquante.", 400);
      }
      const createdIds: number[] = [];
      for (const item of datas) {
        const expanded = expandDottedObject(item);
        const idAssure = ++this.nextId;
        this.assures.push({
          entite: String(parametres.entite ?? "DEMO"),
          ...expanded,
          idAssure,
          numeroClient: String(expanded.numeroClient || `CLI-${idAssure}`),
        });
        createdIds.push(idAssure);
      }
      return this.jsonOk(payload, idCloud, {
        idAssure: createdIds,
        message: `OK - Création de [${createdIds.length}] élément(s) réussie.`,
      });
    }

    if (action === EXCALIBUR_ACTIONS.UPDATE) {
      const idAssure = Number(parametres.idAssure ?? parametres.idassure);
      if (!Number.isFinite(idAssure)) {
        return this.jsonKo(
          payload,
          idCloud,
          "Les identifiants obligatoires n'ont pas été trouvés dans les paramètres !",
          400
        );
      }
      const idx = this.assures.findIndex((a) => a.idAssure === idAssure);
      if (idx === -1) {
        return this.jsonKo(payload, idCloud, `Assuré ${idAssure} introuvable.`, 400);
      }
      const patch = Array.isArray(parametres.datas) && parametres.datas[0]
        ? expandDottedObject(parametres.datas[0])
        : {};
      this.assures[idx] = { ...this.assures[idx], ...patch, idAssure };
      return this.jsonOk(payload, idCloud, {
        message: "OK - Mise à jour de [1] élément(s) réussie.",
      });
    }

    return this.jsonKo(payload, idCloud, `Action non supportée: ${action}`, 400);
  }

  private handleContrat(
    action: number,
    parametres: ExcaliburRequestPayload["parametres"],
    payload: ExcaliburRequestPayload,
    idCloud: string
  ): MockCallResult {
    if (action === EXCALIBUR_ACTIONS.READ) {
      let rows = [...this.contrats];
      if (parametres.idContrat !== undefined) {
        rows = rows.filter((c) => c.idContrat === Number(parametres.idContrat));
      }
      if (parametres.idAssure !== undefined) {
        rows = rows.filter((c) => c.idAssure === Number(parametres.idAssure));
      }
      if (parametres.typeContrat) {
        rows = rows.filter((c) => c.typeContrat === String(parametres.typeContrat));
      }
      if (parametres.recherche && typeof parametres.recherche === "object") {
        const r = parametres.recherche as Record<string, unknown>;
        if (r.numeroCompagnie) {
          const needle = String(r.numeroCompagnie).toLowerCase();
          rows = rows.filter((c) =>
            (c.general?.contrat?.numeroCompagnie ?? "").toLowerCase().includes(needle)
          );
        }
        if (r.compagnie) {
          const needle = String(r.compagnie).toLowerCase();
          rows = rows.filter((c) =>
            (c.general?.contrat?.compagnie ?? "").toLowerCase().includes(needle)
          );
        }
      }
      return this.jsonOk(payload, idCloud, {
        Datas: rows,
        message: `${rows.length} contrat(s) trouvé(s).`,
      });
    }

    if (action === EXCALIBUR_ACTIONS.CREATE) {
      const idAssure = Number(parametres.idAssure);
      if (!Number.isFinite(idAssure)) {
        return this.jsonKo(payload, idCloud, "idAssure obligatoire pour créer un contrat.", 400);
      }
      const datas = Array.isArray(parametres.datas) ? parametres.datas : [];
      if (datas.length === 0) {
        return this.jsonKo(payload, idCloud, "Balise 'datas' vide ou manquante.", 400);
      }
      const createdIds: number[] = [];
      for (const item of datas) {
        const expanded = expandDottedObject(item);
        const idContrat = ++this.nextId;
        this.contrats.push({
          ...expanded,
          idContrat,
          idAssure,
          typeContrat: parametres.typeContrat ? String(parametres.typeContrat) : undefined,
        });
        createdIds.push(idContrat);
      }
      return this.jsonOk(payload, idCloud, {
        idContrat: createdIds,
        message: `OK - Création de [${createdIds.length}] contrat(s) réussie.`,
      });
    }

    if (action === EXCALIBUR_ACTIONS.UPDATE) {
      const idContrat = Number(parametres.idContrat);
      if (!Number.isFinite(idContrat)) {
        return this.jsonKo(payload, idCloud, "idContrat obligatoire pour modifier un contrat.", 400);
      }
      const idx = this.contrats.findIndex((c) => c.idContrat === idContrat);
      if (idx === -1) {
        return this.jsonKo(payload, idCloud, `Contrat ${idContrat} introuvable.`, 400);
      }
      const patch = Array.isArray(parametres.datas) && parametres.datas[0]
        ? expandDottedObject(parametres.datas[0])
        : {};
      this.contrats[idx] = { ...this.contrats[idx], ...patch, idContrat };
      return this.jsonOk(payload, idCloud, {
        message: "OK - Mise à jour de [1] contrat(s) réussie.",
      });
    }

    return this.jsonKo(payload, idCloud, `Action non supportée: ${action}`, 400);
  }

  private handleGenericCollection<T extends Record<string, unknown>>(
    collection: T[],
    idField: string,
    action: number,
    parametres: ExcaliburRequestPayload["parametres"],
    payload: ExcaliburRequestPayload,
    idCloud: string
  ): MockCallResult {
    if (action === EXCALIBUR_ACTIONS.READ) {
      let rows = [...collection];
      for (const filterKey of ["idAssure", "idContrat", "idQuittance", "idSinistre", "idDossier", "idFichier", "idAliment"]) {
        if (parametres[filterKey] !== undefined) {
          const val = Number(parametres[filterKey]);
          rows = rows.filter((item) => Number(item[filterKey]) === val);
        }
      }
      if (parametres.recherche && typeof parametres.recherche === "object") {
        const r = parametres.recherche as Record<string, unknown>;
        for (const [k, v] of Object.entries(r)) {
          if (k === "type" || v === undefined || v === "") continue;
          const needle = String(v).toLowerCase();
          rows = rows.filter((item) =>
            JSON.stringify(item).toLowerCase().includes(needle)
          );
        }
      }
      return this.jsonOk(payload, idCloud, {
        Datas: rows,
        message: `${rows.length} élément(s) trouvé(s).`,
      });
    }

    if (action === EXCALIBUR_ACTIONS.CREATE) {
      const datas = Array.isArray(parametres.datas) ? parametres.datas : [];
      if (datas.length === 0) {
        return this.jsonKo(payload, idCloud, "Balise 'datas' vide ou manquante.", 400);
      }
      const createdIds: number[] = [];
      for (const item of datas) {
        const expanded = expandDottedObject(item);
        const newId = ++this.nextId;
        const record = {
          ...(parametres.idAssure !== undefined ? { idAssure: Number(parametres.idAssure) } : {}),
          ...(parametres.idContrat !== undefined ? { idContrat: Number(parametres.idContrat) } : {}),
          ...(parametres.idDossier !== undefined ? { idDossier: Number(parametres.idDossier) } : {}),
          ...(parametres.idSinistre !== undefined ? { idSinistre: Number(parametres.idSinistre) } : {}),
          ...expanded,
          [idField]: newId,
        } as T;
        collection.push(record);
        createdIds.push(newId);
      }
      return this.jsonOk(payload, idCloud, {
        [idField]: createdIds,
        message: `OK - Création de [${createdIds.length}] élément(s) réussie.`,
      });
    }

    if (action === EXCALIBUR_ACTIONS.UPDATE) {
      const targetId = Number(parametres[idField]);
      if (!Number.isFinite(targetId)) {
        return this.jsonKo(payload, idCloud, `${idField} obligatoire pour la modification.`, 400);
      }
      const idx = collection.findIndex((item) => Number(item[idField]) === targetId);
      if (idx === -1) {
        return this.jsonKo(payload, idCloud, `Élément ${idField}=${targetId} introuvable.`, 400);
      }
      const patch = Array.isArray(parametres.datas) && parametres.datas[0]
        ? expandDottedObject(parametres.datas[0])
        : {};
      collection[idx] = { ...collection[idx], ...patch, [idField]: targetId };
      return this.jsonOk(payload, idCloud, {
        message: "OK - Mise à jour de [1] élément(s) réussie.",
      });
    }

    return this.jsonKo(payload, idCloud, `Action non supportée: ${action}`, 400);
  }

  private jsonOk(
    payload: ExcaliburRequestPayload,
    idCloud: string,
    resultat: Record<string, unknown>
  ): MockCallResult {
    const envelope: ExcaliburResponseEnvelope = {
      Parametres: payload.parametres,
      IDCloud: idCloud,
      Statut: "OK",
      Erreur: "",
      Warning: "",
      Resultat: resultat,
      Trace: "",
      Information: "",
    };
    return {
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(envelope),
    };
  }

  private jsonKo(
    payload: ExcaliburRequestPayload,
    idCloud: string,
    erreur: string,
    status = 400
  ): MockCallResult {
    const envelope: ExcaliburResponseEnvelope = {
      Parametres: payload.parametres,
      IDCloud: idCloud,
      Statut: "KO",
      Erreur: erreur,
      Warning: "",
      Resultat: {},
      Trace: "",
      Information: "",
    };
    return {
      status,
      contentType: "application/json",
      body: JSON.stringify(envelope),
    };
  }
}

export function createMockExcaliburHandler(backend = new MockExcaliburBackend()) {
  const recordedRequests: Array<{
    url: string;
    headers: http.IncomingHttpHeaders;
    body: ExcaliburRequestPayload;
  }> = [];

  const handler: http.RequestListener = (req, res) => {
    if (req.method !== "POST") {
      res.writeHead(405, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ Statut: "KO", Erreur: "Méthode POST requise." }));
      return;
    }

    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf-8");
        const parsed = JSON.parse(raw) as ExcaliburRequestPayload;
        recordedRequests.push({
          url: req.url ?? "/",
          headers: req.headers,
          body: parsed,
        });
        const result = backend.handleRequest(req.url ?? "/", parsed);
        res.writeHead(result.status, {
          "Content-Type":
            result.contentType === "text/html"
              ? "text/html; charset=utf-8"
              : "application/json; charset=utf-8",
        });
        res.end(result.body);
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            Statut: "KO",
            Erreur: err instanceof Error ? err.message : "JSON invalide",
          })
        );
      }
    });
  };

  return { handler, backend, recordedRequests };
}

export async function startMockExcaliburHttpServer(
  backend = new MockExcaliburBackend()
): Promise<{
  baseUrl: string;
  recordedRequests: ReturnType<typeof createMockExcaliburHandler>["recordedRequests"];
  close: () => Promise<void>;
}> {
  const { handler, recordedRequests } = createMockExcaliburHandler(backend);
  const server = http.createServer(handler);
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const addr = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${addr.port}/excalibur/ws`,
    recordedRequests,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}
