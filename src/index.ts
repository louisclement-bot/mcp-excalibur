export { loadExcaliburConfig, loadHttpServerConfig } from "./config.js";
export type { ExcaliburConfig, HttpServerConfig } from "./config.js";
export { ExcaliburApiError, ExcaliburClient } from "./excalibur/client.js";
export {
  analyzeContractEcheance,
  computeAnnualizationFactor,
  computePeriodDays,
  parseAmount,
  parseDateMs,
} from "./excalibur/echeance-analyzer.js";
export type {
  AnalyzeEcheanceInput,
  AnalyzeEcheanceResult,
  DecompositionHausse,
  DiagnosticVerdict,
  FacteurExplicatif,
  PeriodSummary,
} from "./excalibur/echeance-analyzer.js";
export { MockExcaliburBackend, startMockExcaliburHttpServer } from "./excalibur/mock-backend.js";
export * from "./excalibur/types.js";
export { expandDottedObject, normalizeExcaliburDate, parseDocumentationHtml } from "./excalibur/utils.js";
export { createHttpApp } from "./http/app.js";
export {
  testExcaliburConnection,
  validateExcaliburTestUrl,
} from "./http/connection-tester.js";
export type {
  ConnectionProbeOutcome,
  TestConnectionFailure,
  TestConnectionInput,
  TestConnectionResult,
  TestConnectionSuccess,
} from "./http/connection-tester.js";
export { McpOAuthProvider, resolvePublicUrl } from "./http/oauth.js";
export type { VerifiedAccessToken } from "./http/oauth.js";
export { createExcaliburMcpServer } from "./mcp/server.js";
export { registerWebotitTools } from "./mcp/tools-webotit.js";
