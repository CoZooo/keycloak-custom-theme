const RESTART_EMAIL_SWITCH_STORAGE_KEY = "kc-email-login-restart";
const RESTART_EMAIL_SWITCH_MAX_AGE_MS = 60_000;

function readRequestTimestamp(): number | null {
    try {
        const stored = window.sessionStorage.getItem(RESTART_EMAIL_SWITCH_STORAGE_KEY);
        if (stored === null) {
            return null;
        }
        const timestamp = Number(stored);
        return Number.isFinite(timestamp) ? timestamp : null;
    } catch {
        return null;
    }
}

export function hasEmailLoginRestartRequest(now = Date.now()): boolean {
    const timestamp = readRequestTimestamp();
    if (timestamp === null) {
        return false;
    }
    const age = now - timestamp;
    return age >= 0 && age <= RESTART_EMAIL_SWITCH_MAX_AGE_MS;
}

export function requestEmailLoginRestart(): void {
    try {
        window.sessionStorage.setItem(
            RESTART_EMAIL_SWITCH_STORAGE_KEY,
            String(Date.now())
        );
    } catch {
        // If sessionStorage is unavailable, fall back to the regular restart flow.
    }
}

export function consumeEmailLoginRestartRequest(): boolean {
    const requested = hasEmailLoginRestartRequest();
    try {
        window.sessionStorage.removeItem(RESTART_EMAIL_SWITCH_STORAGE_KEY);
    } catch {
        // Nothing to clean up when storage is unavailable.
    }
    return requested;
}
