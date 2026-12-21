export function renderMcqLauncherTimerControl(
  mode: "study" | "exam",
  seconds: number,
  onChange: (seconds: number) => void,
  labelOverride?: string | null
): HTMLDivElement;
