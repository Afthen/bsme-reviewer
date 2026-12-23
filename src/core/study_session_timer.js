/** Owns the single active Test-session deadline timer. */
export class StudySessionTimer {
    services;
    intervalHandle = null;
    constructor(services) {
        this.services = services;
    }
    start() {
        this.stop();
        const initialState = this.services.getState();
        if (!initialState || initialState.status !== "active" || !initialState.testDeadlineAt)
            return;
        const tick = () => {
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
    stop() {
        if (this.intervalHandle !== null) {
            this.services.clearInterval(this.intervalHandle);
            this.intervalHandle = null;
        }
    }
}
