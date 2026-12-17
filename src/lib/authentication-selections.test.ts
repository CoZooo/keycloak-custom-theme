import { describe, expect, it } from "vitest";
import {
    findAuthenticationSelection,
    getAuthenticationExecutionId
} from "./authentication-selections";

describe("authentication selection matching", () => {
    it("matches executions by authenticator id and returns the server-provided execution id", () => {
        const selections = [
            {
                authExecId: "exec-password-from-server",
                displayName: "auth-username-password-form-display-name",
                authenticationExecution: {
                    id: "exec-password-from-server",
                    authenticator: "auth-username-password-form"
                }
            },
            {
                authExecId: "exec-email-from-server",
                displayName: "email-passwordless-authenticator-display-name",
                authenticationExecution: {
                    id: "exec-email-from-server",
                    authenticator: "email-passwordless-authenticator"
                }
            },
            {
                authExecId: "exec-passkey-from-server",
                displayName: "webauthn-authenticator-passwordless-display-name",
                authenticationExecution: {
                    id: "exec-passkey-from-server",
                    authenticator: "webauthn-authenticator-passwordless"
                }
            }
        ];

        expect(getAuthenticationExecutionId(findAuthenticationSelection(selections, "password"))).toBe(
            "exec-password-from-server"
        );
        expect(getAuthenticationExecutionId(findAuthenticationSelection(selections, "email"))).toBe(
            "exec-email-from-server"
        );
        expect(getAuthenticationExecutionId(findAuthenticationSelection(selections, "passkey"))).toBe(
            "exec-passkey-from-server"
        );
    });

    it("falls back to display names when nested execution data is omitted", () => {
        const selections = [
            { authExecId: "x1", displayName: "email-passwordless-authenticator-display-name" },
            { authExecId: "x2", displayName: "auth-username-password-form-display-name" },
            { authExecId: "x3", displayName: "webauthn-authenticator-passwordless-display-name" }
        ];

        expect(findAuthenticationSelection(selections, "password")?.authExecId).toBe("x2");
        expect(findAuthenticationSelection(selections, "email")?.authExecId).toBe("x1");
        expect(findAuthenticationSelection(selections, "passkey")?.authExecId).toBe("x3");
    });

    it("reports missing methods and unusable execution ids", () => {
        expect(findAuthenticationSelection(undefined, "email")).toBeUndefined();
        expect(findAuthenticationSelection([], "password")).toBeUndefined();
        expect(
            findAuthenticationSelection([{ authExecId: "", displayName: "email-passwordless-authenticator-display-name" }], "email")
        ).toBeDefined();
        expect(getAuthenticationExecutionId(undefined)).toBeUndefined();
        expect(getAuthenticationExecutionId({ authExecId: "", displayName: "" })).toBeUndefined();
    });

    it("does not match a different authenticator that merely shares a substring", () => {
        const selections = [
            {
                authExecId: "webauthn",
                displayName: "webauthn-authenticator-display-name",
                authenticationExecution: {
                    id: "webauthn",
                    authenticator: "webauthn-authenticator"
                }
            }
        ];
        expect(findAuthenticationSelection(selections, "passkey")).toBeUndefined();
    });
});
