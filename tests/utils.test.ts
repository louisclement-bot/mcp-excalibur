import { describe, expect, it } from "vitest";
import {
  expandDottedObject,
  normalizeExcaliburDate,
  parseDocumentationHtml,
} from "../src/excalibur/utils.js";

describe("expandDottedObject", () => {
  it("expands dotted keys into nested JSON objects matching Excalibur spec", () => {
    const input = {
      "general.contrat.compagnie": "SWISSLIFE",
      "general.contrat.numeroCompagnie": "XYZ5621aza",
      "general.cabinet.affaire": "Nouvelle",
      "general.risque.vehicule": "PEUGEOT",
      "general.risque.immatriculation": "AA-123-ZZ",
      plainKey: 42,
    };

    expect(expandDottedObject(input)).toEqual({
      general: {
        contrat: {
          compagnie: "SWISSLIFE",
          numeroCompagnie: "XYZ5621aza",
        },
        cabinet: {
          affaire: "Nouvelle",
        },
        risque: {
          vehicule: "PEUGEOT",
          immatriculation: "AA-123-ZZ",
        },
      },
      plainKey: 42,
    });
  });

  it("ignores prototype pollution keys", () => {
    const malicious = JSON.parse(
      '{"__proto__.polluted": true, "constructor.prototype.x": 1, "safe.key": "ok"}'
    ) as Record<string, unknown>;

    const expanded = expandDottedObject(malicious);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(expanded).toEqual({ safe: { key: "ok" } });
  });
});

describe("normalizeExcaliburDate", () => {
  it("keeps AAAAMMJJ intact and converts YYYY-MM-DD to AAAAMMJJ", () => {
    expect(normalizeExcaliburDate("20260420")).toBe("20260420");
    expect(normalizeExcaliburDate("2026-04-20")).toBe("20260420");
  });

  it("throws on invalid date format", () => {
    expect(() => normalizeExcaliburDate("20/04/2026")).toThrow();
  });
});

describe("parseDocumentationHtml", () => {
  it("parses all 3 Excalibur documentation tables and detects referentiel fields", () => {
    const html = `
      <html><body>
        <table>
          <tr><th>Balise JSON</th><th>Libellé</th><th>Lire</th><th>Ajouter</th><th>Modifier</th></tr>
          <tr><td>idAssure</td><td>Identifiant client</td><td>x</td><td>-</td><td>x</td></tr>
          <tr><td>recherche.nom</td><td>Nom assuré</td><td>x</td><td>-</td><td>-</td></tr>
        </table>
        <table>
          <tr><th>Balise JSON</th><th>Libellé</th><th>Type donnée</th><th>Taille</th><th>Format</th><th>Valeur par défaut</th><th>Observations</th></tr>
          <tr><td>recherche.nom</td><td>Nom</td><td>Chaîne</td><td>50</td><td></td><td></td><td>commence par</td></tr>
        </table>
        <table>
          <tr><th>Balise JSON</th><th>Libellé</th><th>Type donnée</th><th>Taille</th><th>Format</th><th>Valeur par défaut</th><th>Valeurs autorisées</th><th>Observations</th></tr>
          <tr><td>pays</td><td>Pays</td><td>Chaîne</td><td>60</td><td></td><td>France</td><td>France, Italie</td><td>Utilisez le web service en mode référentiel pour obtenir la liste des données.</td></tr>
          <tr><td>nom</td><td>Nom</td><td>Chaîne</td><td>50</td><td></td><td></td><td></td><td></td></tr>
        </table>
      </body></html>
    `;

    const parsed = parseDocumentationHtml(html, "STD_ASSURE");
    expect(parsed.webservice).toBe("STD_ASSURE");
    expect(parsed.searchKeys).toHaveLength(2);
    expect(parsed.searchKeys[0]).toMatchObject({
      balise: "idAssure",
      lire: "x",
      ajouter: "-",
      modifier: "x",
    });
    expect(parsed.searchFields).toHaveLength(1);
    expect(parsed.availableFields).toHaveLength(2);
    expect(parsed.availableFields[0].hasReferentiel).toBe(true);
    expect(parsed.availableFields[1].hasReferentiel).toBe(false);
  });
});
