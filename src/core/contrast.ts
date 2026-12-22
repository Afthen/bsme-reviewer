export type ColorInput = string | readonly [number, number, number];
type ContrastPair = readonly [foregroundToken: string, backgroundToken: string, minimum: number];

export interface ContrastIssue {
  readonly theme: string;
  readonly reason?: string;
  readonly foregroundToken?: string;
  readonly backgroundToken?: string;
  readonly foreground?: string | null;
  readonly background?: string | null;
  readonly ratio?: number | null;
  readonly minimum?: number;
}
export interface ContrastReport {
  readonly theme: string;
  readonly foregroundToken: string;
  readonly backgroundToken: string;
  readonly ratio: number;
}
export interface ContrastAuditResult {
  readonly success: boolean;
  readonly issues: readonly ContrastIssue[];
  readonly reports: readonly ContrastReport[];
}

const CONTRAST_PAIRS: readonly ContrastPair[] = Object.freeze([
  ["--text", "--bg", 4.5],
  ["--text", "--panel", 4.5],
  ["--text", "--card", 4.5],
  ["--text", "--surface", 4.5],
  ["--text-muted", "--bg", 4.5],
  ["--text-muted", "--panel", 4.5],
  ["--text-muted", "--card", 4.5],
  ["--text-dim", "--bg", 4.5],
  ["--text-dim", "--panel", 4.5],
  ["--accent-math", "--bg", 4.5],
  ["--accent-math", "--panel", 4.5],
  ["--success", "--panel", 4.5],
  ["--danger", "--panel", 4.5],
  ["--warning", "--panel", 4.5],
  ["--button-primary-text", "--button-primary-bg", 4.5],
  ["--danger-contrast-text", "--danger", 4.5],
  ["--text", "--success-surface", 4.5],
  ["--text", "--danger-surface", 4.5],
  ["--text", "--warning-surface", 4.5],
  ["--accent-math", "--accent-surface", 4.5],
  ["--success", "--success-surface", 4.5],
  ["--danger", "--danger-surface", 4.5],
  ["--warning", "--warning-surface", 4.5]
] as const);

export function parseHexColor(value: unknown): readonly [number, number, number] | null {
  const match = String(value || "").trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return null;
  const hex = match[1]!.length === 3
    ? match[1]!.split("").map(char => char + char).join("")
    : match[1]!;
  return [0, 2, 4].map(index => parseInt(hex.slice(index, index + 2), 16) / 255) as [number, number, number];
}

export function relativeLuminance(color: ColorInput): number | null {
  const channels = Array.isArray(color) ? color : parseHexColor(color);
  if (!channels || channels.length !== 3) return null;
  const linear = channels.map(channel =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  );
  return linear[0]! * 0.2126 + linear[1]! * 0.7152 + linear[2]! * 0.0722;
}

export function contrastRatio(foreground: ColorInput, background: ColorInput): number | null {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  if (a === null || b === null) return null;
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function extractTokens(css: string, selector: string): Record<string, string> | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = String(css).match(new RegExp(escaped + "\\s*\\{([^}]*)\\}"));
  if (!match) return null;
  const tokens: Record<string, string> = {};
  for (const declaration of match[1]!.split(";")) {
    const token = declaration.match(/(--[a-z0-9-]+)\s*:\s*(.+)/i);
    if (token) tokens[token[1]!] = token[2]!.trim();
  }
  return tokens;
}

function resolveToken(name: string, tokens: Readonly<Record<string, string>>, seen: Set<string> = new Set()): string | null {
  if (seen.has(name) || !(name in tokens)) return null;
  seen.add(name);
  const value = tokens[name]!;
  const reference = value.match(/^var\((--[a-z0-9-]+)\)$/i);
  return reference ? resolveToken(reference[1]!, tokens, seen) : value;
}

export function auditThemeContrast(css: string): ContrastAuditResult {
  const themes = [
    { name: "dark", selector: ":root" },
    { name: "light", selector: ':root[data-theme="light"]' }
  ];
  const issues: ContrastIssue[] = [];
  const reports: ContrastReport[] = [];

  for (const theme of themes) {
    const tokens = extractTokens(css, theme.selector);
    if (!tokens) {
      issues.push({ theme: theme.name, reason: "Missing theme token block." });
      continue;
    }
    for (const [foregroundToken, backgroundToken, minimum] of CONTRAST_PAIRS) {
      const foreground = resolveToken(foregroundToken, tokens);
      const background = resolveToken(backgroundToken, tokens);
      const ratio = foreground && background ? contrastRatio(foreground, background) : null;
      if (ratio === null || ratio < minimum) {
        issues.push({
          theme: theme.name,
          foregroundToken,
          backgroundToken,
          foreground,
          background,
          ratio,
          minimum
        });
      } else {
        reports.push({ theme: theme.name, foregroundToken, backgroundToken, ratio });
      }
    }
  }

  return { success: issues.length === 0, issues, reports };
}

