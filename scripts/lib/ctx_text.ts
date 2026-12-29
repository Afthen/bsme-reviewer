/**
 * Shared text formatting for context directives.
 */
import { LIMITS } from "@scripts/lib/ctx_limits.js";
export const FENCE = "`".repeat(3);
export const fenced = (header, body) => `${FENCE} ${header}\n${body}\n${FENCE}\n`;
export const clip = value =>
  value.length > LIMITS.MAX_LINE_CHARS ? `${value.slice(0, LIMITS.MAX_LINE_CHARS)}…` : value;
export const numbered = (lines, start, end) =>
  lines.slice(start - 1, end).map((line, index) => `${start + index}: ${line}`).join("\n");
