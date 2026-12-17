import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import KcPage from "@/login/KcPage";
import { captureSubmissions, createKcContextMock } from "@/test/helpers";
import type { KcContext } from "@/login/KcContext";

const passwordSelection = {
    authExecId: "srv-password-exec",
    displayName: "auth-username-password-form-display-name",
    authenticationExecution: { id: "srv-password-exec", authenticator: "auth-username-password-form" }
};
const emailSelection = {
    authExecId: "srv-email-exec",
    displayName: "email-passwordless-authenticator-display-name",
    authenticationExecution: { id: "srv-email-exec", authenticator: "email-passwordless-authenticator" }
};
const passkeySelection = {
    authExecId: "srv-passkey-exec",
    displayName: "webauthn-authenticator-passwordless-display-name",
    authenticationExecution: { id: "srv-passkey-exec", authenticator: "webauthn-authenticator-passwordless" }
};

const methodsResponse = {
    executions: [
        { authExecId: "srv-email-exec", emailOtp: true, magicLink: true, continuation: true }
    ]
};

function emailContext(overrides: Record<string, unknown> = {}) {
    return createKcContextMock("email-passwordless-email.ftl", {
        url: { loginAction: "/realms/master/login-actions/authenticate?session_code=s1&execution=email-exec" },
        auth: { authenticationSelections: [passwordSelection, emailSelection], attemptedUsername: "user@example.com" },
        showRememberMe: true,
        ...overrides
    });
}

async function renderEmail(overrides: Record<string, unknown> = {}) {
    const view = render(<KcPage kcContext={emailContext(overrides) as KcContext} />);
    await waitFor(() => {
        expect(view.container.querySelector("#kc-ep-email-form")).not.toBeNull();
    });
    return view;
}

describe("Email verification tab landing page", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("renders the email tab, email field, submit button and dynamic description", async () => {
        const fetchSpy = vi.fn().mockResolvedValue({ ok: true, json: async () => methodsResponse });
        vi.stubGlobal("fetch", fetchSpy);

        const { container } = await renderEmail();

        expect(await screen.findByRole("tab", { name: /email sign-in/i })).toHaveAttribute(
            "aria-selected",
            "true"
        );
        expect(screen.getByRole("tab", { name: /password/i })).toHaveAttribute("aria-selected", "false");
        const form = container.querySelector("#kc-ep-email-form") as HTMLFormElement;
        expect(form.getAttribute("method")).toBe("post");
        expect(form.getAttribute("action")).toBe(
            "/realms/master/login-actions/authenticate?session_code=s1&execution=email-exec"
        );
        const emailInput = container.querySelector('input[name="username"]') as HTMLInputElement;
        expect(emailInput).toHaveAttribute("type", "email");
        expect(emailInput).toHaveValue("user@example.com");
        expect(emailInput).toHaveAttribute("autocomplete", "email");
        expect(container.querySelector('input[name="rememberMe"]')).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /send verification email/i })).toBeInTheDocument();
        expect(screen.getByText(/verification code and secure sign-in links/i)).toBeInTheDocument();

        await waitFor(() => {
            expect(fetchSpy).toHaveBeenCalledTimes(1);
        });
        expect(fetchSpy).toHaveBeenCalledWith(
            "/realms/master/auth-methods/email-passwordless",
            expect.objectContaining({ method: "GET", credentials: "same-origin", cache: "no-store" })
        );
        // Loading configuration can never submit the login action or send an email.
        expect(fetchSpy.mock.calls.some(call => String(call[0]).includes("login-actions"))).toBe(false);
    });

    it("does not send an email when the page mounts, receives focus or the user types", async () => {
        const fetchSpy = vi.fn().mockResolvedValue({ ok: true, json: async () => methodsResponse });
        vi.stubGlobal("fetch", fetchSpy);
        const { stop, submissions } = captureSubmissions();
        const user = userEvent.setup();
        const { container } = await renderEmail({ auth: { authenticationSelections: [passwordSelection, emailSelection], attemptedUsername: "" } });
        const emailInput = container.querySelector('input[name="username"]') as HTMLInputElement;

        emailInput.focus();
        await user.clear(emailInput);
        await user.type(emailInput, "new.user@example.com");
        emailInput.blur();

        expect(submissions).toHaveLength(0);
        expect(fetchSpy).toHaveBeenCalledTimes(1);
        expect(fetchSpy.mock.calls[0][0]).toBe("/realms/master/auth-methods/email-passwordless");
        stop();
    });

    it("submits the email form only after pressing the send button", async () => {
        const fetchSpy = vi.fn().mockResolvedValue({ ok: true, json: async () => methodsResponse });
        vi.stubGlobal("fetch", fetchSpy);
        const { stop, submissions } = captureSubmissions();
        const user = userEvent.setup();
        const { container } = await renderEmail({
            auth: { authenticationSelections: [passwordSelection, emailSelection], attemptedUsername: "" }
        });
        const emailInput = container.querySelector('input[name="username"]') as HTMLInputElement;
        await user.type(emailInput, "person@example.com");
        expect(submissions).toHaveLength(0);

        await user.click(screen.getByRole("button", { name: /send verification email/i }));

        expect(submissions).toHaveLength(1);
        expect(submissions[0]).toMatchObject({
            id: "kc-ep-email-form",
            method: "post",
            data: { username: "person@example.com" }
        });
        stop();
    });

    it("switches back to password by posting the password execution id without touching email", async () => {
        const fetchSpy = vi.fn().mockResolvedValue({ ok: true, json: async () => methodsResponse });
        vi.stubGlobal("fetch", fetchSpy);
        const { stop, submissions } = captureSubmissions();
        const user = userEvent.setup();
        await renderEmail();

        await user.click(screen.getByRole("tab", { name: /password/i }));

        expect(submissions).toEqual([
            {
                id: "auth-tab-form-password",
                action: "/realms/master/login-actions/authenticate?session_code=s1&execution=email-exec",
                method: "post",
                data: { authenticationExecution: "srv-password-exec" }
            }
        ]);
        expect(fetchSpy).toHaveBeenCalledTimes(1);
        expect(fetchSpy.mock.calls[0][0]).toBe("/realms/master/auth-methods/email-passwordless");
        stop();
    });

    it("shows passkey and social options only when offered by the authentication state", async () => {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => methodsResponse }));
        const { container } = await renderEmail({
            auth: { authenticationSelections: [passwordSelection, emailSelection, passkeySelection] },
            social: {
                providers: [
                    { alias: "microsoft", displayName: "Microsoft", loginUrl: "/broker/microsoft", providerId: "microsoft", iconClasses: "" }
                ]
            }
        });
        expect(screen.getByRole("button", { name: /sign in with a passkey/i })).toBeInTheDocument();
        const socialLink = container.querySelector("#social-microsoft");
        expect(socialLink).toHaveAttribute("href", "/broker/microsoft");
    });

    it("falls back to the generic description if configuration cannot be loaded", async () => {
        vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
        await renderEmail({ auth: { authenticationSelections: [] } });
        expect(screen.getByText(/verification code and secure sign-in links/i)).toBeInTheDocument();
        expect(screen.queryByRole("tab", { name: /password/i })).toBeNull();
    });

    it("hides remember-me and uses Chinese copy when configured for zh-CN", async () => {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => methodsResponse }));
        await renderEmail({
            showRememberMe: false,
            locale: { ...createKcContextMock("email-passwordless-email.ftl").locale, currentLanguageTag: "zh-CN" }
        });
        expect(await screen.findByRole("tab", { name: /邮件登录/ })).toBeInTheDocument();
        expect(screen.getByText("使用邮件登录")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /发送验证邮件/ })).toBeInTheDocument();
        expect(screen.queryByLabelText(/记住我/)).toBeNull();
    });
});
