import { auditThemeContrast, contrastRatio, parseHexColor, type ContrastAuditResult, type ColorInput } from "../../src/core/contrast.js";

const color: ColorInput = "#ffffff";
const channels: readonly [number, number, number] | null = parseHexColor(color);
const ratio: number | null = contrastRatio(color, [0, 0, 0]);
const report: ContrastAuditResult = auditThemeContrast(":root {}");

void channels;
void ratio;
void report;
