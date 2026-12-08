import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ExcaliburConfig } from "../src/config.js";
import { ExcaliburApiError, ExcaliburClient } from "../src/excalibur/client.js";
import { startMockExcaliburHttpServer } from "../src/excalibur/mock-backend.js";
import { EXCALIBUR_ACTIONS } from "../src/excalibur/types.js";

describe("ExcaliburClient against real HTTP mock server", () => {
  let server: Awaited<ReturnType<typeof startMockExcaliburHttpServer>>;

  beforeAll(async () => {
    server = await startMockExcaliburHttpServer();
  });

  afterAll(async () => {
    await server.close();
  });

  function makeConfig(overrides: Partial<ExcaliburConfig> = {}): ExcaliburConfig {
    return {
      mockMode: false,
      baseUrl: server.baseUrl,
      apiKey: "secret-key-123",
      apiKeyHeader: "X-API-Key",
      apiKeyPrefix: "",
      idCloud: "PREMI",
      entite: "TARIFICATEUR",
      callMode: "endpoint",
      readOnly: false,
      timeoutMs: 5000,
      ...overrides,
    };
  }

  it("calls endpoint mode (/v1/STD_ASSURE), sends API key header, and reads by ID and search", async () => {
    const client = new ExcaliburClient(makeConfig());

    const byId = await client.call<{ Datas: Array<{ idAssure: number; raisonSociale: string }> }>(
      "STD_ASSURE",
      EXCALIBUR_ACTIONS.READ,
      { params: { idAssure: 152 } }
    );
    expect(byId.Statut).toBe("OK");
    expect(byId.Resultat?.Datas[0]?.raisonSociale).toBe("CABINET HORIZON COURTAGE SAS");

    const lastReq = server.recordedRequests.at(-1)!;
    expect(lastReq.url).toBe("/excalibur/ws/v1/STD_ASSURE");
    expect(lastReq.headers["x-api-key"]).toBe("secret-key-123");
    expect(lastReq.body.IDCloud).toBe("PREMI");
    expect(lastReq.body.parametres.entite).toBe("TARIFICATEUR");

    const byName = await client.call<{ Datas: Array<{ idAssure: number }> }>(
      "STD_ASSURE",
      EXCALIBUR_ACTIONS.READ,
      { params: { recherche: { type: "nom", nom: "atelier" } } }
    );
    expect(byName.Resultat?.Datas).toHaveLength(1);
    expect(byName.Resultat?.Datas[0]?.idAssure).toBe(502);
  });

  it("supports parameter mode with Authorization Bearer prefix and dotted contract creation", async () => {
    const client = new ExcaliburClient(
      makeConfig({
        callMode: "parameter",
        apiKeyHeader: "Authorization",
        apiKeyPrefix: "Bearer ",
      })
    );

    const created = await client.call<{ idContrat: number[] }>(
      "STD_CONTRAT",
      EXCALIBUR_ACTIONS.CREATE,
      {
        params: { idAssure: 502, typeContrat: "AUTO2" },
        datas: [
          {
            "general.contrat.compagnie": "SWISSLIFE",
            "general.risque.vehicule": "PEUGEOT",
          },
        ],
      }
    );

    expect(created.Statut).toBe("OK");
    expect(created.Resultat?.idContrat.length).toBe(1);

    const lastReq = server.recordedRequests.at(-1)!;
    expect(lastReq.url).toBe("/excalibur/ws");
    expect(lastReq.headers.authorization).toBe("Bearer secret-key-123");
    expect(lastReq.body.WS).toBe("STD_CONTRAT");
    expect(lastReq.body.parametres.datas?.[0]).toEqual({
      general: {
        contrat: { compagnie: "SWISSLIFE" },
        risque: { vehicule: "PEUGEOT" },
      },
    });
  });

  it("discovers webservices, parses action 51 HTML docs, and reads action 52 referentiels", async () => {
    const client = new ExcaliburClient(makeConfig());

    const list = await client.listWebServices();
    expect(list.some((w) => w.appel === "STD_ASSURE")).toBe(true);
    expect(list.some((w) => w.appel === "STD_SINISTRE")).toBe(true);

    const doc = await client.getDocumentation("STD_ASSURE");
    expect(doc.searchKeys.length).toBeGreaterThan(0);
    expect(doc.availableFields.some((f) => f.balise === "pays" && f.hasReferentiel)).toBe(true);

    const pays = await client.getReferentiel("STD_ASSURE", "pays");
    expect(pays.some((p) => p.code === "France")).toBe(true);
  });

  it("propagates Statut=KO as ExcaliburApiError and blocks writes when readOnly=true", async () => {
    const rwClient = new ExcaliburClient(makeConfig());
    await expect(
      rwClient.call("STD_ASSURE", EXCALIBUR_ACTIONS.UPDATE, { datas: [{ nom: "X" }] })
    ).rejects.toBeInstanceOf(ExcaliburApiError);

    const roClient = new ExcaliburClient(makeConfig({ readOnly: true }));
    await expect(
      roClient.call("STD_ASSURE", EXCALIBUR_ACTIONS.CREATE, { datas: [{ nom: "TEST" }] })
    ).rejects.toThrow(/EXCALIBUR_READ_ONLY/);
  });
});
