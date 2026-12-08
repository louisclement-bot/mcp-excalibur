import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { ExcaliburApiError } from "../excalibur/client.js";

/**
 * Formats a successful MCP tool result with readable JSON text.
 */
export function okToolResult(data: unknown): CallToolResult {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

/**
 * Formats a tool error result cleanly without crashing the MCP transport.
 */
export function errorToolResult(err: unknown): CallToolResult {
  const payload =
    err instanceof ExcaliburApiError
      ? {
          error: err.message,
          statusCode: err.statusCode,
          statut: err.statut,
          warning: err.warning,
          trace: err.trace,
        }
      : {
          error: err instanceof Error ? err.message : String(err),
        };

  return {
    isError: true,
    content: [
      {
        type: "text",
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

/**
 * Wraps an async tool handler with uniform error handling and JSON serialization.
 */
export async function withToolResult(
  fn: () => Promise<unknown>
): Promise<CallToolResult> {
  try {
    const data = await fn();
    return okToolResult(data);
  } catch (err) {
    return errorToolResult(err);
  }
}

/**
 * Extracts record list from Excalibur `Resultat` regardless of casing (`Datas` or `datas`).
 */
export function extractDatas(resultat: Record<string, unknown> | undefined): Record<string, unknown>[] {
  if (!resultat) return [];
  const raw = resultat.Datas ?? resultat.datas ?? resultat.data;
  return Array.isArray(raw) ? (raw as Record<string, unknown>[]) : [];
}
