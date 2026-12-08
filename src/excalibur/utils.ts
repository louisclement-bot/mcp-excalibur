import * as cheerio from "cheerio";
import type {
  DocAvailableFieldRow,
  DocSearchFieldRow,
  DocSearchKeyRow,
  ParsedDocumentation,
} from "./types.js";

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

function deepMergeObjects(
  target: Record<string, unknown>,
  source: Record<string, unknown>
): Record<string, unknown> {
  for (const [key, val] of Object.entries(source)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    if (isPlainObject(val) && isPlainObject(target[key])) {
      deepMergeObjects(target[key] as Record<string, unknown>, val);
    } else {
      target[key] = val;
    }
  }
  return target;
}

/**
 * Expands dotted JSON keys (e.g. `"general.contrat.compagnie": "SWISSLIFE"`)
 * into nested JSON objects as required by Excalibur's `datas` payload.
 * Preserves already-nested objects and guards against prototype pollution.
 */
export function expandDottedObject(
  input: Record<string, unknown>
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [rawKey, rawValue] of Object.entries(input)) {
    const value = isPlainObject(rawValue)
      ? expandDottedObject(rawValue)
      : Array.isArray(rawValue)
        ? rawValue.map((item) =>
            isPlainObject(item) ? expandDottedObject(item) : item
          )
        : rawValue;

    if (!rawKey.includes(".")) {
      if (FORBIDDEN_KEYS.has(rawKey)) continue;
      if (isPlainObject(value) && isPlainObject(result[rawKey])) {
        deepMergeObjects(result[rawKey] as Record<string, unknown>, value);
      } else {
        result[rawKey] = value;
      }
      continue;
    }

    const parts = rawKey.split(".").filter(Boolean);
    if (parts.some((p) => FORBIDDEN_KEYS.has(p))) continue;

    let cursor: Record<string, unknown> = result;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!isPlainObject(cursor[part])) {
        cursor[part] = {};
      }
      cursor = cursor[part] as Record<string, unknown>;
    }

    const leafKey = parts[parts.length - 1];
    if (isPlainObject(value) && isPlainObject(cursor[leafKey])) {
      deepMergeObjects(cursor[leafKey] as Record<string, unknown>, value);
    } else {
      cursor[leafKey] = value;
    }
  }

  return result;
}

/**
 * Normalizes a date string to Excalibur's `AAAAMMJJ` (8-digit) format.
 * Accepts `AAAAMMJJ` or `YYYY-MM-DD`.
 */
export function normalizeExcaliburDate(dateStr: string): string {
  const trimmed = dateStr.trim();
  if (/^\d{8}$/.test(trimmed)) {
    return trimmed;
  }
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[1]}${isoMatch[2]}${isoMatch[3]}`;
  }
  throw new Error(
    `Invalid Excalibur date "${dateStr}". Expected YYYYMMDD (AAAAMMJJ) or YYYY-MM-DD.`
  );
}

function cleanCellText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Parses the HTML documentation returned by Excalibur `action: 51` into
 * structured JSON tables (`searchKeys`, `searchFields`, `availableFields`).
 */
export function parseDocumentationHtml(
  html: string,
  webservice: string,
  includeRawHtml = false
): ParsedDocumentation {
  const $ = cheerio.load(html);
  const tables = $("table").toArray();

  const searchKeys: DocSearchKeyRow[] = [];
  const searchFields: DocSearchFieldRow[] = [];
  const availableFields: DocAvailableFieldRow[] = [];

  for (const table of tables) {
    const rows = $(table).find("tr").toArray();
    if (rows.length === 0) continue;

    const headerCells = $(rows[0])
      .find("th, td")
      .toArray()
      .map((cell) => cleanCellText($(cell).text()).toLowerCase());
    const joinedHeader = headerCells.join(" | ");

    // Detect table by column headers or preceding title
    const prevHeading = cleanCellText(
      $(table).prevAll("h1, h2, h3, h4, p, div").first().text()
    ).toLowerCase();

    const dataRows = rows.filter((row) => {
      const tds = $(row).find("td");
      return tds.length >= 2;
    });

    if (
      joinedHeader.includes("lire") ||
      joinedHeader.includes("ajouter") ||
      prevHeading.includes("clés de recherche") ||
      prevHeading.includes("cles de recherche")
    ) {
      for (const row of dataRows) {
        const cols = $(row)
          .find("td")
          .toArray()
          .map((c) => cleanCellText($(c).text()));
        if (cols.length < 2) continue;
        searchKeys.push({
          balise: cols[0] ?? "",
          libelle: cols[1] ?? "",
          lire: cols[2] ?? "",
          ajouter: cols[3] ?? "",
          modifier: cols[4] ?? "",
        });
      }
    } else if (
      joinedHeader.includes("valeurs autorisées") ||
      joinedHeader.includes("valeurs autorisees") ||
      prevHeading.includes("champs disponibles")
    ) {
      for (const row of dataRows) {
        const cols = $(row)
          .find("td")
          .toArray()
          .map((c) => cleanCellText($(c).text()));
        if (cols.length < 2) continue;
        const observations = cols[7] ?? cols[cols.length - 1] ?? "";
        availableFields.push({
          balise: cols[0] ?? "",
          libelle: cols[1] ?? "",
          type: cols[2] ?? "",
          taille: cols[3] ?? "",
          format: cols[4] ?? "",
          valeurParDefaut: cols[5] ?? "",
          valeursAutorisees: cols[6] ?? "",
          observations,
          hasReferentiel: /référentiel|referentiel/i.test(observations),
        });
      }
    } else {
      for (const row of dataRows) {
        const cols = $(row)
          .find("td")
          .toArray()
          .map((c) => cleanCellText($(c).text()));
        if (cols.length < 2) continue;
        searchFields.push({
          balise: cols[0] ?? "",
          libelle: cols[1] ?? "",
          type: cols[2] ?? "",
          taille: cols[3] ?? "",
          format: cols[4] ?? "",
          valeurParDefaut: cols[5] ?? "",
          observations: cols[6] ?? "",
        });
      }
    }
  }

  return {
    webservice,
    searchKeys,
    searchFields,
    availableFields,
    ...(includeRawHtml ? { rawHtml: html } : {}),
  };
}
