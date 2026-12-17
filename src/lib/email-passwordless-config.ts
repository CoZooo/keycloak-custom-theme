export type EmailPasswordlessMethods = {
    emailOtp: boolean;
    magicLink: boolean;
    continuation: boolean;
};

const ENDPOINT_SEGMENT = "/auth-methods/email-passwordless";

export function resolveEmailPasswordlessConfigUrl(loginAction: string | undefined): string | null {
    if (!loginAction) {
        return null;
    }
    try {
        const url = new URL(loginAction, window.location.href);
        const marker = "/login-actions/";
        const markerIndex = url.pathname.indexOf(marker);
        if (markerIndex === -1) {
            return null;
        }
        return `${url.pathname.slice(0, markerIndex)}${ENDPOINT_SEGMENT}`;
    } catch {
        return null;
    }
}

export function parseEmailPasswordlessMethods(value: unknown): EmailPasswordlessMethods | null {
    if (typeof value !== "object" || value === null) {
        return null;
    }
    const record = value as Record<string, unknown>;
    if (
        typeof record.emailOtp !== "boolean" ||
        typeof record.magicLink !== "boolean" ||
        typeof record.continuation !== "boolean"
    ) {
        return null;
    }
    return {
        emailOtp: record.emailOtp,
        magicLink: record.magicLink,
        continuation: record.continuation
    };
}

export type EmailPasswordlessExecutionMethods = {
    authExecId: string;
    methods: EmailPasswordlessMethods;
};

export function parseEmailPasswordlessExecutions(
    value: unknown
): EmailPasswordlessExecutionMethods[] | null {
    if (typeof value !== "object" || value === null) {
        return null;
    }
    const executions = (value as Record<string, unknown>).executions;
    if (!Array.isArray(executions)) {
        return null;
    }
    const parsed: EmailPasswordlessExecutionMethods[] = [];
    for (const entry of executions) {
        if (typeof entry !== "object" || entry === null) {
            return null;
        }
        const record = entry as Record<string, unknown>;
        const methods = parseEmailPasswordlessMethods(record);
        if (typeof record.authExecId !== "string" || record.authExecId.length === 0 || methods === null) {
            return null;
        }
        parsed.push({ authExecId: record.authExecId, methods });
    }
    return parsed;
}

export async function fetchEmailPasswordlessMethods(
    loginAction: string | undefined,
    signal: AbortSignal,
    authExecId?: string
): Promise<EmailPasswordlessMethods | null> {
    const url = resolveEmailPasswordlessConfigUrl(loginAction);
    if (url === null || typeof fetch !== "function") {
        return null;
    }
    try {
        const response = await fetch(url, {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store",
            headers: { Accept: "application/json" },
            signal
        });
        if (!response.ok) {
            return null;
        }
        const body: unknown = await response.json();
        const legacyMethods = parseEmailPasswordlessMethods(body);
        if (legacyMethods !== null) {
            return legacyMethods;
        }
        const executions = parseEmailPasswordlessExecutions(body);
        if (executions === null) {
            return null;
        }
        if (authExecId !== undefined) {
            return executions.find(entry => entry.authExecId === authExecId)?.methods ?? null;
        }
        if (executions.length === 1) {
            return executions[0].methods;
        }
        return null;
    } catch {
        return null;
    }
}

export type EmailIntroMessageKey =
    | "authEmailIntroAll"
    | "authEmailIntroOtpOnly"
    | "authEmailIntroMagicOnly"
    | "authEmailIntroContinuationOnly"
    | "authEmailIntroOtpAndMagic"
    | "authEmailIntroOtpAndContinuation"
    | "authEmailIntroMagicAndContinuation"
    | "authEmailIntroGeneric";

export function getEmailIntroMessageKey(
    methods: EmailPasswordlessMethods | null
): EmailIntroMessageKey {
    if (methods === null) {
        return "authEmailIntroGeneric";
    }
    const { emailOtp, magicLink, continuation } = methods;
    if (emailOtp && magicLink && continuation) {
        return "authEmailIntroAll";
    }
    if (emailOtp && magicLink) {
        return "authEmailIntroOtpAndMagic";
    }
    if (emailOtp && continuation) {
        return "authEmailIntroOtpAndContinuation";
    }
    if (magicLink && continuation) {
        return "authEmailIntroMagicAndContinuation";
    }
    if (emailOtp) {
        return "authEmailIntroOtpOnly";
    }
    if (magicLink) {
        return "authEmailIntroMagicOnly";
    }
    if (continuation) {
        return "authEmailIntroContinuationOnly";
    }
    return "authEmailIntroGeneric";
}
