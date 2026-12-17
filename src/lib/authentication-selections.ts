import type { AuthenticationSelectionItem } from "@/login/KcContext";

const PASSWORD_AUTHENTICATOR = "auth-username-password-form";
const EMAIL_AUTHENTICATOR = "email-passwordless-authenticator";
const PASSKEY_AUTHENTICATOR = "webauthn-authenticator-passwordless";

export type AuthenticationMethod = "password" | "email" | "passkey";

function matchesAuthenticator(selection: AuthenticationSelectionItem, authenticator: string) {
    if (selection.authenticationExecution?.authenticator === authenticator) {
        return true;
    }
    return (
        selection.displayName === `${authenticator}-display-name` ||
        selection.displayName === `auth-${authenticator}-display-name`
    );
}

export function findAuthenticationSelection(
    selections: AuthenticationSelectionItem[] | undefined,
    method: AuthenticationMethod
): AuthenticationSelectionItem | undefined {
    if (!selections) {
        return undefined;
    }
    const authenticator =
        method === "password"
            ? PASSWORD_AUTHENTICATOR
            : method === "email"
              ? EMAIL_AUTHENTICATOR
              : PASSKEY_AUTHENTICATOR;
    return selections.find(selection => matchesAuthenticator(selection, authenticator));
}

export function getAuthenticationExecutionId(
    selection: AuthenticationSelectionItem | undefined
): string | undefined {
    if (!selection) {
        return undefined;
    }
    const id = selection.authExecId ?? selection.authenticationExecution?.id;
    return typeof id === "string" && id.length > 0 ? id : undefined;
}
