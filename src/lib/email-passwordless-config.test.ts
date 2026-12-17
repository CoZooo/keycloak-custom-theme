import { afterEach, describe, expect, it, vi } from "vitest";
import {
    fetchEmailPasswordlessMethods,
    getEmailIntroMessageKey,
    parseEmailPasswordlessExecutions,
    resolveEmailPasswordlessConfigUrl,
    type EmailPasswordlessMethods
} from "./email-passwordless-config";

describe("email passwordless method configuration", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("resolves the realm-scoped config endpoint from a native login action URL", () => {
        expect(
            resolveEmailPasswordlessConfigUrl(
                "https://auth.example.test/realms/master/login-actions/authenticate?session_code=abc&execution=xyz&client_id=app&tab_id=t"
            )
        ).toBe("/realms/master/auth-methods/email-passwordless");
        expect(resolveEmailPasswordlessConfigUrl("https://auth.example.test/realms/master/protocol/openid-connect/auth")).toBeNull();
        expect(resolveEmailPasswordlessConfigUrl(undefined)).toBeNull();
    });

    it.each<[string, EmailPasswordlessMethods, string]>([
        ["email OTP only", { emailOtp: true, magicLink: false, continuation: false }, "authEmailIntroOtpOnly"],
        ["magic link only", { emailOtp: false, magicLink: true, continuation: false }, "authEmailIntroMagicOnly"],
        ["continuation only", { emailOtp: false, magicLink: false, continuation: true }, "authEmailIntroContinuationOnly"],
        ["OTP + magic link", { emailOtp: true, magicLink: true, continuation: false }, "authEmailIntroOtpAndMagic"],
        ["OTP + continuation", { emailOtp: true, magicLink: false, continuation: true }, "authEmailIntroOtpAndContinuation"],
        ["magic link + continuation", { emailOtp: false, magicLink: true, continuation: true }, "authEmailIntroMagicAndContinuation"],
        ["all three", { emailOtp: true, magicLink: true, continuation: true }, "authEmailIntroAll"]
    ])("maps the %s combination to an accurate description", (_label, methods, expectedKey) => {
        expect(getEmailIntroMessageKey(methods)).toBe(expectedKey);
    });

    it("uses the generic description when backend configuration is unavailable or empty", () => {
        expect(getEmailIntroMessageKey(null)).toBe("authEmailIntroGeneric");
        expect(
            getEmailIntroMessageKey({ emailOtp: false, magicLink: false, continuation: false })
        ).toBe("authEmailIntroGeneric");
    });

    it("parses the multi-execution response and refuses malformed data", () => {
        const parsed = parseEmailPasswordlessExecutions({
            executions: [
                {
                    authExecId: "exec-1",
                    emailOtp: true,
                    magicLink: false,
                    continuation: true
                },
                {
                    authExecId: "exec-2",
                    emailOtp: false,
                    magicLink: true,
                    continuation: false
                }
            ]
        });
        expect(parsed).toHaveLength(2);
        expect(parseEmailPasswordlessExecutions({ executions: [{ authExecId: "", emailOtp: true, magicLink: false, continuation: false }] })).toBeNull();
        expect(parseEmailPasswordlessExecutions({ executions: [{ authExecId: "a", emailOtp: "yes", magicLink: false, continuation: false }] })).toBeNull();
        expect(parseEmailPasswordlessExecutions({})).toBeNull();
    });

    it("fetches only the configuration matching this authentication execution", async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                executions: [
                    { authExecId: "exec-otp", emailOtp: true, magicLink: false, continuation: false },
                    { authExecId: "exec-link", emailOtp: false, magicLink: true, continuation: true }
                ]
            })
        });
        vi.stubGlobal("fetch", fetchMock);

        const result = await fetchEmailPasswordlessMethods(
            "/realms/master/login-actions/authenticate?session_code=x",
            new AbortController().signal,
            "exec-link"
        );

        expect(fetchMock).toHaveBeenCalledWith(
            "/realms/master/auth-methods/email-passwordless",
            expect.objectContaining({
                method: "GET",
                credentials: "same-origin",
                cache: "no-store"
            })
        );
        expect(result).toEqual({ emailOtp: false, magicLink: true, continuation: true });
    });

    it("degrades safely when the endpoint errors or returns an unknown execution", async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({ executions: [{ authExecId: "other", emailOtp: true, magicLink: true, continuation: true }] })
        });
        vi.stubGlobal("fetch", fetchMock);
        expect(
            await fetchEmailPasswordlessMethods("/realms/master/login-actions/authenticate?x=1", new AbortController().signal, "unknown")
        ).toBeNull();

        fetchMock.mockResolvedValue({ ok: false, status: 404 });
        expect(
            await fetchEmailPasswordlessMethods("/realms/master/login-actions/authenticate?x=1", new AbortController().signal)
        ).toBeNull();

        fetchMock.mockRejectedValue(new Error("network down"));
        expect(
            await fetchEmailPasswordlessMethods("/realms/master/login-actions/authenticate?x=1", new AbortController().signal)
        ).toBeNull();
    });
});
