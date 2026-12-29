import type { StudySessionState } from "@core/study/study_session.js";

export interface StudySessionTimerServices {
  readonly getState: () => StudySessionState | null;
  readonly renderRemainingTime: (seconds: number) => void;
  readonly onTimeout: () => void;
  readonly now: () => number;
  readonly setInterval: (callback: () => void, intervalMs: number) => number;
  readonly clearInterval: (handle: number) => void;
}

/** Owns the single active Test-session deadline timer. */
export class StudySessionTimer {
  private intervalHandle: number | null = null;

  constructor(private readonly services: StudySessionTimerServices) {}

  start(): void {
    this.stop();
    const initialState = this.services.getState();
    if (!initialState || initialState.status !== "active" || !initialState.testDeadlineAt) return;

    const tick = (): void => {
      const state = this.services.getState();
      if (!state || state.status !== "active" || !state.testDeadlineAt) {
        this.stop();
        return;
      }
      const remaining = Math.max(0, Math.ceil((state.testDeadlineAt - this.services.now()) / 1000));
      this.services.renderRemainingTime(remaining);
      if (remaining <= 0) {
        this.stop();
        this.services.onTimeout();
      }
    };

    tick();
    if (this.services.getState()?.status === "active") {
      this.intervalHandle = this.services.setInterval(tick, 250);
    }
  }

  stop(): void {
    if (this.intervalHandle !== null) {
      this.services.clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }
  }
}
