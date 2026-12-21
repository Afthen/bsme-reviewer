/**
 * Countdown and elapsed-time state for standalone MCQ exams.
 * Unified Study is untimed; Test session deadlines are owned by the Study orchestrator.
 */
export function formatClock(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(s / 3600);
    const minutes = Math.floor((s % 3600) / 60);
    const remainder = s % 60;
    const pad = (value) => String(value).padStart(2, "0");
    return hours > 0
        ? `${hours}:${pad(minutes)}:${pad(remainder)}`
        : `${pad(minutes)}:${pad(remainder)}`;
}
export function secondsToDigitBuffer(seconds, mode) {
    const s = Math.max(0, Math.floor(seconds));
    const pad = (value) => String(value).padStart(2, "0");
    if (mode === "study") {
        const minutes = Math.min(99, Math.floor(s / 60));
        return `${pad(minutes)}${pad(s % 60)}`;
    }
    const hours = Math.min(99, Math.floor(s / 3600));
    const minutes = Math.floor((s % 3600) / 60);
    return `${pad(hours)}${pad(minutes)}${pad(s % 60)}`;
}
export function formatDigitBuffer(buffer, mode) {
    return mode === "study"
        ? `${buffer.slice(0, 2)}:${buffer.slice(2, 4)}`
        : `${buffer.slice(0, 2)}:${buffer.slice(2, 4)}:${buffer.slice(4, 6)}`;
}
export function digitBufferToSeconds(buffer, mode) {
    const part = (index) => Number.parseInt(buffer.slice(index * 2, index * 2 + 2), 10) || 0;
    return mode === "study"
        ? part(0) * 60 + part(1)
        : part(0) * 3600 + part(1) * 60 + part(2);
}
export function formatTimeTrimmed(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    if (s === 0)
        return "0";
    const hours = Math.floor(s / 3600);
    const minutes = Math.floor((s % 3600) / 60);
    const remainder = s % 60;
    const pad = (value) => String(value).padStart(2, "0");
    if (hours > 0)
        return `${hours}:${pad(minutes)}:${pad(remainder)}`;
    if (minutes > 0)
        return `${minutes}:${pad(remainder)}`;
    return `0:${pad(remainder)}`;
}
export function createMcqTimer({ getPhase = () => "setup", getMode = () => "study", getPaused = () => false, setPaused = () => { }, getExamTimerSeconds = () => 0 } = {}) {
    let remainingSeconds = 0;
    let locked = false;
    let intervalId = null;
    let sessionStartMs = 0;
    let elapsedSeconds = 0;
    function stop() {
        if (intervalId !== null) {
            clearInterval(intervalId);
            intervalId = null;
        }
    }
    function updateDisplay() {
        const element = document.getElementById("mcq-timer-pill");
        if (!element)
            return;
        element.textContent = formatClock(remainingSeconds);
        element.classList.toggle("is-low", !locked && remainingSeconds > 0 && remainingSeconds <= 10);
        element.classList.toggle("is-locked", locked);
    }
    function run(onExpire) {
        stop();
        if (remainingSeconds <= 0) {
            locked = true;
            updateDisplay();
            onExpire?.();
            return;
        }
        intervalId = setInterval(() => {
            const view = document.getElementById("view-mcq");
            if (!view || !view.classList.contains("active") || getPhase() !== "active") {
                stop();
                return;
            }
            if (getPaused())
                return;
            remainingSeconds = Math.max(0, remainingSeconds - 1);
            updateDisplay();
            if (remainingSeconds <= 0) {
                stop();
                locked = true;
                updateDisplay();
                onExpire?.();
            }
        }, 1000);
    }
    function startCountdown(seconds, onExpire) {
        stop();
        remainingSeconds = Math.max(1, Math.floor(seconds));
        locked = false;
        run(onExpire);
    }
    function togglePause() {
        if (getPhase() !== "active")
            return getPaused();
        const paused = !getPaused();
        setPaused(paused);
        return paused;
    }
    function beginSession() {
        sessionStartMs = Date.now();
        elapsedSeconds = 0;
    }
    function finishSession() {
        elapsedSeconds = sessionStartMs > 0
            ? Math.round((Date.now() - sessionStartMs) / 1000)
            : 0;
        return elapsedSeconds;
    }
    function isEnabled() {
        return getMode() === "exam" && getExamTimerSeconds() > 0;
    }
    return Object.freeze({
        stop,
        startCountdown,
        updateDisplay,
        togglePause,
        beginSession,
        finishSession,
        getElapsedSeconds: () => elapsedSeconds,
        setElapsedSeconds(value) {
            elapsedSeconds = Math.max(0, Math.floor(Number(value) || 0));
            sessionStartMs = elapsedSeconds > 0 ? Date.now() - elapsedSeconds * 1000 : 0;
        },
        getRemainingSeconds: () => remainingSeconds,
        setRemainingSeconds(value) { remainingSeconds = Math.max(0, Math.floor(value)); },
        isLocked: () => locked,
        setLocked(value) { locked = Boolean(value); },
        isEnabled
    });
}
