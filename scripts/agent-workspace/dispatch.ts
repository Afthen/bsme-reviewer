import { validateWorkspaceRequest } from "./protocol.js";
import type { ValidationResult } from "./types.js";

export const DISPATCH_MARKER = "<!-- agent-workspace:dispatch:v1 -->";
const MAX_BODY_LENGTH = 64 * 1024;

export interface DispatchParseSuccess {
  readonly ok: true;
  readonly payload: string;
  readonly validation: ValidationResult;
}

export interface DispatchParseFailure {
  readonly ok: false;
  readonly errors: readonly string[];
}

export type DispatchParseResult = DispatchParseSuccess | DispatchParseFailure;

export function dispatchPayload(issueBody: string): string | null {
  if (issueBody.length > MAX_BODY_LENGTH) return null;
  const markerIndex = issueBody.indexOf(DISPATCH_MARKER);
  if (markerIndex < 0) return null;
  if (markerIndex > 0 && issueBody[markerIndex - 1] !== "\n" && issueBody[markerIndex - 1] !== "\r") return null;
  const afterMarker = issueBody.slice(markerIndex + DISPATCH_MARKER.length);
  const openingFence = afterMarker.match(/^\s*\x60{3}json\s*\r?\n/);
  if (!openingFence) return null;
  const contentStart = openingFence[0].length;
  const closingFence = afterMarker.indexOf("\n\x60\x60\x60", contentStart);
  if (closingFence < 0) return null;
  return afterMarker.slice(contentStart, closingFence).trim();
}

export function shouldExecuteIssueEdit(previousBody: string, currentBody: string): boolean {
  const previous = dispatchPayload(previousBody);
  const current = dispatchPayload(currentBody);
  return current !== null && current !== previous;
}

export function parseDispatchRequest(issueBody: string): DispatchParseResult {
  const payload = dispatchPayload(issueBody);
  if (!payload) return { ok: false, errors: ["Issue body must contain the versioned workspace dispatch marker followed by one JSON request block."] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(payload);
  } catch {
    return { ok: false, errors: ["Workspace dispatch request is not valid JSON."] };
  }
  return { ok: true, payload, validation: validateWorkspaceRequest(parsed) };
}
