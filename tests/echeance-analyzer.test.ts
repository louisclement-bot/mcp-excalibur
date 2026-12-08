import { describe, expect, it } from "vitest";
import { ExcaliburClient } from "../src/excalibur/client.js";
import { analyzeContractEcheance } from "../src/excalibur/echeance-analyzer.js";
import {
  EXCALIBUR_ACTIONS,
  type ExcaliburAssureRecord,
  type ExcaliburContratRecord,
  type ExcaliburGedDossierRecord,
  type ExcaliburGedFichierRecord,
  type ExcaliburQuittanceRecord,
  type ExcaliburSinistreRecord,
} from "../src/excalibur/types.js";
import { extractDatas } from "../src/mcp/helpers.js";

function makeMockClient(): ExcaliburClient {
  return new ExcaliburClient({
    mockMode: true,
    baseUrl: "https://mock.excalibur-cloud.fr/excalibur/ws",
    apiKeyHeader: "X-API-Key",
    apiKeyPrefix: "",
    idCloud: "DEMO1",
    entite: "DEMO",
    callMode: "endpoint",
    readOnly: true,
    timeoutMs: 5000,
  });
}

async function analyzeMockContract(
  idContrat: number,
  options?: {
    montantNouvelAvisTTC?: number;
    montantNouvelAvisHT?: number;
    periodeMoisNouvelAvis?: number;
  }
) {
  const client = makeMockClient();
  const contratRes = await client.call("STD_CONTRAT", EXCALIBUR_ACTIONS.READ, {
    params: { idContrat },
  });
  const contrat = extractDatas(
    contratRes.Resultat
  )[0] as unknown as ExcaliburContratRecord;
  const idAssure = Number(contrat.idAssure);

  const [assureRes, qRes, sRes, dRes, fRes, aAutoRes, aMultiRes] =
    await Promise.all([
      client.call("STD_ASSURE", EXCALIBUR_ACTIONS.READ, { params: { idAssure } }),
      client.call("STD_QUITTANCE", EXCALIBUR_ACTIONS.READ, { params: { idAssure } }),
      client.call("STD_SINISTRE", EXCALIBUR_ACTIONS.READ, { params: { idAssure } }),
      client.call("STD_GED_DOSSIER", EXCALIBUR_ACTIONS.READ, { params: { idAssure } }),
      client.call("STD_GED_FICHIER", EXCALIBUR_ACTIONS.READ, { params: { idAssure } }),
      client.call("STD_CONTRAT_ALIMENT_AUTO", EXCALIBUR_ACTIONS.READ, {
        params: { idContrat },
      }),
      client.call("STD_CONTRAT_ALIMENT_MULTI", EXCALIBUR_ACTIONS.READ, {
        params: { idContrat },
      }),
    ]);

  const assure = extractDatas(assureRes.Resultat)[0] as unknown as ExcaliburAssureRecord;
  const quittances = extractDatas(qRes.Resultat) as unknown as ExcaliburQuittanceRecord[];
  const sinistresAll = extractDatas(sRes.Resultat) as unknown as ExcaliburSinistreRecord[];
  const gedDossiers = extractDatas(dRes.Resultat) as unknown as ExcaliburGedDossierRecord[];
  const gedFichiers = extractDatas(fRes.Resultat) as unknown as ExcaliburGedFichierRecord[];
  const alimentsFlotte = [
    ...extractDatas(aAutoRes.Resultat),
    ...extractDatas(aMultiRes.Resultat),
  ];

  return analyzeContractEcheance({
    contrat,
    assure,
    quittances,
    sinistresContrat: sinistresAll.filter((s) => Number(s.idContrat) === idContrat),
    sinistresAutresContratsCount: sinistresAll.filter(
      (s) => Number(s.idContrat) !== idContrat
    ).length,
    gedDossiers,
    gedFichiers,
    alimentsFlotte,
    ...options,
  });
}

describe("analyzeContractEcheance", () => {
  it("detects claims-justified increase on contract 1006 (BOULANGERIE NORMANDIE MMA MRP)", async () => {
    const res = await analyzeMockContract(1006);

    expect(res.comparaisonDisponible).toBe(true);
    expect(res.periodeNMoins1?.facteurAnnualisation).toBe(2);
    expect(res.periodeN?.facteurAnnualisation).toBe(2);
    expect(res.decompositionHausse?.variationTTCPourcent).toBeCloseTo(34.85, 2);
    expect(res.decompositionHausse?.ecartTauxTaxesPoints).toBeCloseTo(6.38, 2);
    expect(res.analyseSinistralite.ratioSPPourcent).toBeCloseTo(500, 1);
    expect(res.analyseSinistralite.niveauSinistralite).toBe("elevee");
    expect(res.piecesGedEcheance.avisPresentEnGed).toBe(true);
    expect(res.piecesGedEcheance.avisEcheanceTrouves.map((f) => f.idFichier)).toContain(
      8003
    );
    expect(res.diagnostic.verdict).toBe("hausse_justifiee_sinistralite");
  });

  it("flags unjustified HT rate hike with 0 claims on contract 1001 (CABINET HORIZON AXA RC_PRO)", async () => {
    const res = await analyzeMockContract(1001);

    expect(res.comparaisonDisponible).toBe(true);
    expect(res.decompositionHausse?.variationHTPourcent).toBeCloseTo(15.49, 2);
    expect(res.analyseSinistralite.nbSinistresTotal).toBe(0);
    expect(res.analyseSinistralite.ratioSPPourcent).toBe(0);
    expect(res.piecesGedEcheance.avisEcheanceTrouves.map((f) => f.idFichier)).toContain(
      8004
    );
    expect(res.diagnostic.verdict).toBe("hausse_a_contester_ou_renegocier");
  });

  it("identifies mostly tax/CatNat-driven increase on contract 1005 (Marc DUPONT GENERALI MRH)", async () => {
    const res = await analyzeMockContract(1005);

    expect(res.comparaisonDisponible).toBe(true);
    expect(res.decompositionHausse?.variationTTCPourcent).toBeCloseTo(11.41, 2);
    expect(res.decompositionHausse?.variationHTPourcent).toBeCloseTo(3.91, 2);
    expect(res.decompositionHausse?.ecartTauxTaxesPoints).toBeCloseTo(8.66, 2);
    expect(res.decompositionHausse?.partTaxesDansHaussePourcent).toBeGreaterThan(70);
    expect(res.piecesGedEcheance.avisEcheanceTrouves.map((f) => f.idFichier)).toContain(
      8005
    );
    expect(res.diagnostic.verdict).toBe("hausse_majoritairement_fiscale_ou_indexation");
  });

  it("snaps 90d/92d quarters to x4 and attributes increase to fleet additions on contract 1004", async () => {
    const res = await analyzeMockContract(1004);

    expect(res.periodeNMoins1?.joursPeriode).toBe(90);
    expect(res.periodeNMoins1?.facteurAnnualisation).toBe(4);
    expect(res.periodeN?.joursPeriode).toBe(92);
    expect(res.periodeN?.facteurAnnualisation).toBe(4);
    expect(res.mouvementsFlotte.applicable).toBe(true);
    expect(res.mouvementsFlotte.impactParcDetecte).toBe(true);
    expect(res.mouvementsFlotte.entreesRecentes).toHaveLength(2);
    expect(res.diagnostic.verdict).toBe("hausse_liee_evolution_risque_ou_parc");
  });

  it("supports broker-supplied proposed notice amounts (TTC only and TTC + HT) and handles missing history", async () => {
    // 1. Contract 1003 only has 1 quittance -> historique_insuffisant without proposed amount
    const insufficient = await analyzeMockContract(1003);
    expect(insufficient.comparaisonDisponible).toBe(false);
    expect(insufficient.diagnostic.verdict).toBe("historique_insuffisant");

    // 2. Contract 1003 with TTC only supplied by broker (monthly 89.5 -> 105)
    const ttcOnly = await analyzeMockContract(1003, {
      montantNouvelAvisTTC: 105,
    });
    expect(ttcOnly.comparaisonDisponible).toBe(true);
    expect(ttcOnly.periodeN?.source).toBe("saisie_courtier");
    expect(ttcOnly.periodeN?.facteurAnnualisation).toBe(12);
    expect(ttcOnly.decompositionHausse?.deltaHTAnnuel).toBeNull();
    expect(ttcOnly.decompositionHausse?.variationTTCPourcent).toBeCloseTo(17.32, 2);

    // 3. Contract 1003 with both TTC + HT supplied on an annual notice (12 months)
    const both = await analyzeMockContract(1003, {
      montantNouvelAvisTTC: 1260,
      montantNouvelAvisHT: 1050,
      periodeMoisNouvelAvis: 12,
    });
    expect(both.comparaisonDisponible).toBe(true);
    expect(both.periodeN?.facteurAnnualisation).toBe(1);
    expect(both.decompositionHausse?.deltaHTAnnuel).toBeCloseTo(150, 2);
    expect(both.decompositionHausse?.variationTTCPourcent).toBeCloseTo(17.32, 2);
  });
});
