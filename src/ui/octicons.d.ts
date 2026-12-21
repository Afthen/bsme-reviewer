export type OcticonElement = SVGSVGElement | HTMLSpanElement;
export function createOcticon(
  name: string,
  options?: { size?: number; className?: string }
): OcticonElement;
export function hydrateOcticons(root?: ParentNode): void;
