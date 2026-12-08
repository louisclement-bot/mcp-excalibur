import type { ExcaliburConfig } from "../config.js";
import { MockExcaliburBackend } from "./mock-backend.js";
import {
  EXCALIBUR_ACTIONS,
  type ExcaliburActionCode,
  type ExcaliburRequestParametres,
  type ExcaliburRequestPayload,
  type ExcaliburResponseEnvelope,
  type ParsedDocumentation,
  type ReferentielItem,
  type WebServiceInfo,
} from "./types.js";
import { expandDottedObject, parseDocumentationHtml } from "./utils.js";

export class ExcaliburApiError extends Error {
  readonly statusCode?: number;
  readonly statut?: string;
  readonly warning?: string;
  readonly trace?: string;

  constructor(
    message: string,
    details?: {
      statusCode?: number;
      statut?: string;
      warning?: string;
      trace?: string;
    }
  ) {
    super(message);
    this.name = "ExcaliburApiError";
    this.statusCode = details?.statusCode;
    this.statut = details?.statut;
    this.warning = details?.warning;
    this.trace = details?.trace;
  }
}

export interface CallWebServiceOptions {
  entite?: string;
  params?: Record<string, unknown>;
  datas?: Record<string, unknown>[];
  expandDottedKeys?: boolean;
}

export class ExcaliburClient {
  readonly config: ExcaliburConfig;
  private readonly mockBackend?: MockExcaliburBackend;

  constructor(config: ExcaliburConfig, mockBackend?: MockExcaliburBackend) {
    this.config = config;
    if (config.mockMode) {
      this.mockBackend = mockBackend ?? new MockExcaliburBackend();
    }
  }

  getSanitizedStatus() {
    return {
      mockMode: this.config.mockMode,
      baseUrl: this.config.baseUrl,
      entite: this.config.entite,
      idCloud: this.config.idCloud,
      callMode: this.config.callMode,
      readOnly: this.config.readOnly,
      timeoutMs: this.config.timeoutMs,
      authConfigured: {
        apiKey: Boolean(this.config.apiKey),
        apiKeyHeader: this.config.apiKeyHeader,
        userToken: Boolean(this.config.userToken),
        serviceToken: Boolean(this.config.serviceToken),
      },
    };
  }

  private assertWriteAllowed(action: ExcaliburActionCode, ws: string): void {
    if (
      this.config.readOnly &&
      (action === EXCALIBUR_ACTIONS.CREATE || action === EXCALIBUR_ACTIONS.UPDATE)
    ) {
      throw new ExcaliburApiError(
        `Opération d'écriture bloquée (EXCALIBUR_READ_ONLY=true) sur ${ws} (action=${action}).`
      );
    }
  }

  private buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/html;q=0.9",
    };

    if (this.config.apiKey) {
      const value = this.config.apiKeyPrefix
        ? `${this.config.apiKeyPrefix}${this.config.apiKey}`
        : this.config.apiKey;
      headers[this.config.apiKeyHeader] = value;
    }

    if (this.config.userToken) {
      headers["X-Excalibur-User-Token"] = this.config.userToken;
    }
    if (this.config.serviceToken) {
      headers["X-Excalibur-Service-Token"] = this.config.serviceToken;
    }

    return headers;
  }

  private async executePost(
    path: string,
    payload: ExcaliburRequestPayload
  ): Promise<{ status: number; contentType: string; text: string }> {
    if (this.mockBackend) {
      const res = this.mockBackend.handleRequest(path, payload);
      return {
        status: res.status,
        contentType: res.contentType,
        text: res.body,
      };
    }

    const base = this.config.baseUrl.replace(/\/+$/, "");
    const suffix = path ? (path.startsWith("/") ? path : `/${path}`) : "";
    const url = `${base}${suffix}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: this.buildHeaders(),
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const text = await response.text();
      const contentType = response.headers.get("content-type") ?? "application/json";
      return { status: response.status, contentType, text };
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new ExcaliburApiError(
          `Timeout après ${this.config.timeoutMs} ms lors de l'appel à ${url}`
        );
      }
      throw new ExcaliburApiError(
        `Erreur réseau lors de l'appel à Excalibur (${url}): ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Calls any Excalibur standard webservice with the requested action code.
   */
  async call<TResult = Record<string, unknown>>(
    ws: string,
    action: ExcaliburActionCode,
    options: CallWebServiceOptions = {}
  ): Promise<ExcaliburResponseEnvelope<TResult>> {
    this.assertWriteAllowed(action, ws);

    const parametres: ExcaliburRequestParametres = {
      entite: options.entite ?? this.config.entite,
      action,
      ...(options.params ?? {}),
    };

    if (options.datas !== undefined) {
      const shouldExpand = options.expandDottedKeys !== false;
      parametres.datas = shouldExpand
        ? options.datas.map((item) => expandDottedObject(item))
        : options.datas;
    }

    const isParameterMode = this.config.callMode === "parameter";
    const path = isParameterMode ? "" : `/v1/${encodeURIComponent(ws)}`;
    const payload: ExcaliburRequestPayload = {
      ...(isParameterMode ? { WS: ws } : {}),
      parametres,
      IDCloud: this.config.idCloud,
    };

    const raw = await this.executePost(path, payload);

    if (
      action === EXCALIBUR_ACTIONS.DOCUMENTATION &&
      (raw.contentType.includes("text/html") || raw.text.trim().startsWith("<"))
    ) {
      return {
        Statut: raw.status >= 400 ? "KO" : "OK",
        Resultat: { html: raw.text } as unknown as TResult,
      };
    }

    let parsed: ExcaliburResponseEnvelope<TResult>;
    try {
      parsed = JSON.parse(raw.text) as ExcaliburResponseEnvelope<TResult>;
    } catch {
      throw new ExcaliburApiError(
        `Réponse non-JSON reçue d'Excalibur (HTTP ${raw.status}): ${raw.text.slice(0, 300)}`,
        { statusCode: raw.status }
      );
    }

    if (raw.status >= 400 || parsed.Statut === "KO") {
      throw new ExcaliburApiError(
        parsed.Erreur || `Erreur Excalibur HTTP ${raw.status} (Statut=${parsed.Statut})`,
        {
          statusCode: raw.status,
          statut: parsed.Statut,
          warning: parsed.Warning,
          trace: parsed.Trace,
        }
      );
    }

    return parsed;
  }

  /**
   * Queries `liste_ws_standards` (with fallback to `/v1/liste_ws_standards`).
   */
  async listWebServices(): Promise<WebServiceInfo[]> {
    const payload: ExcaliburRequestPayload = {
      parametres: {
        action: EXCALIBUR_ACTIONS.READ,
        listeWS: true,
      },
      IDCloud: this.config.idCloud,
    };

    let raw = await this.executePost("/liste_ws_standards", payload);
    if (raw.status === 404) {
      raw = await this.executePost("/v1/liste_ws_standards", payload);
    }

    let parsed: ExcaliburResponseEnvelope<{ WSdispo?: WebServiceInfo[] }>;
    try {
      parsed = JSON.parse(raw.text) as ExcaliburResponseEnvelope<{
        WSdispo?: WebServiceInfo[];
      }>;
    } catch {
      throw new ExcaliburApiError(
        `Réponse invalide de liste_ws_standards (HTTP ${raw.status})`,
        { statusCode: raw.status }
      );
    }

    if (raw.status >= 400 || parsed.Statut === "KO") {
      throw new ExcaliburApiError(
        parsed.Erreur || `Erreur liste_ws_standards (HTTP ${raw.status})`,
        { statusCode: raw.status, statut: parsed.Statut }
      );
    }

    return parsed.Resultat?.WSdispo ?? [];
  }

  /**
   * Calls `action: 51` on a webservice and parses the returned HTML tables.
   */
  async getDocumentation(
    ws: string,
    entite?: string,
    includeRawHtml = false
  ): Promise<ParsedDocumentation> {
    const res = await this.call<{ html?: string }>(
      ws,
      EXCALIBUR_ACTIONS.DOCUMENTATION,
      { entite }
    );
    const html = res.Resultat?.html ?? "";
    return parseDocumentationHtml(html, ws, includeRawHtml);
  }

  /**
   * Calls `action: 52` on a webservice to retrieve allowed values for `balise`.
   */
  async getReferentiel(
    ws: string,
    balise: string,
    entite?: string
  ): Promise<ReferentielItem[]> {
    const res = await this.call<{ referentiel?: ReferentielItem[] }>(
      ws,
      EXCALIBUR_ACTIONS.REFERENTIEL,
      {
        entite,
        params: { balise },
      }
    );
    return res.Resultat?.referentiel ?? [];
  }
}
