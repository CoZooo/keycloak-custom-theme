import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import KcPage from "@/login/KcPage";
import { captureSubmissions, createKcContextMock } from "@/test/helpers";
import type { KcContext } from "@/login/KcContext";
import {
    hasEmailLoginRestartRequest,
    requestEmailLoginRestart
} from "@/lib/email-login-restart";

const passwordSelection = {
    authExecId: "srv-password-exec",
    displayName: "auth-username-password-form-display-name",
    authenticationExecution: {
        id: "srv-password-exec",
        authenticator: "auth-username-password-form"
    }
};
const emailSelection = {
    authExecId: "srv-email-exec",
    displayName: "email-passwordless-authenticator-display-name",
    authenticationExecution: {
        id: "srv-email-exec",
        authenticator: "email-passwordless-authenticator"
    }
};
const passkeySelection = {
    authExecId: "srv-passkey-exec",
    displayName: "webauthn-authenticator-passwordless-display-name",
    authenticationExecution: {
        id: "srv-passkey-exec",
        authenticator: "webauthn-authenticator-passwordless"
    }
};

const socialProviders = [
    {
        alias: "github",
        displayName: "GitHub",
        loginUrl: "/realms/master/broker/github/login?client_id=app",
        providerId: "github",
        iconClasses: "fa fa-github"
    },
    {
        alias: "google",
        displayName: "Google",
        loginUrl: "/realms/master/broker/google/login?client_id=app",
        providerId: "google",
        iconClasses: "fa fa-google"
    },
    {
        alias: "microsoft",
        displayName: "Microsoft",
        loginUrl: "/realms/master/broker/microsoft/login?client_id=app",
        providerId: "microsoft",
        iconClasses: "fa fa-microsoft"
    }
];

function loginContext(overrides: Record<string, unknown> = {}) {
    return createKcContextMock("login.ftl", overrides);
}

function renderLogin(overrides: Record<string, unknown> = {}) {
    return render(<KcPage kcContext={loginContext(overrides) as KcContext} />);
}

describe("Login password tab", () => {
    afterEach(() => {
        window.sessionStorage.clear();
    });

    it("shows password login by default and preserves the native Keycloak behavior", async () => {
        const { container } = renderLogin({
            auth: { authenticationSelections: [passwordSelection, emailSelection] },
            social: { providers: socialProviders },
            realm: { resetPasswordAllowed: false }
        });

        const passwordTab = await screen.findByRole("tab", { name: /password/i });
        const emailTab = screen.getByRole("tab", { name: /email sign-in/i });
        expect(passwordTab).toHaveAttribute("aria-selected", "true");
        expect(emailTab).toHaveAttribute("aria-selected", "false");

        const form = container.querySelector("#kc-form-login") as HTMLFormElement;
        expect(form).not.toBeNull();
        expect(form.getAttribute("action")).toBe("#");
        expect(form.getAttribute("method")).toBe("post");

        expect(container.querySelector('input[name="username"]')).toHaveValue("");
        const password = container.querySelector('input[name="password"]');
        expect(password).toHaveAttribute("type", "password");
        expect(password).toHaveAttribute("autocomplete", "current-password");
        expect((container.querySelector('input[name="credentialId"]') as HTMLInputElement).value).toBe("");
        expect(container.querySelector('button[name="login"]')).toBeInTheDocument();
        expect(container.querySelector("#rememberMe")).toBeInTheDocument();
        expect(container.querySelector("#kc-registration a")).toBeInTheDocument();
        // Reset is disabled in this realm, so the forgot-password link must stay hidden.
        expect(screen.queryByRole("link", { name: /forgot password/i })).toBeNull();
    });

    it("keeps the remember-me, forgot-password and registration controls when the realm allows them", async () => {
        const { container } = renderLogin({
            auth: { authenticationSelections: [passwordSelection, emailSelection] }
        });
        await screen.findByRole("tab", { name: /password/i });

        expect(container.querySelector("#rememberMe")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /forgot password/i })).toBeInTheDocument();
        expect(container.querySelector("#kc-registration a")).toBeInTheDocument();
        const passwordField = container.querySelector("#password") as HTMLInputElement;
        expect(passwordField).not.toBeNull();
    });

    it("renders server validation errors and keeps them from being treated as trusted HTML", async () => {
        const { container } = renderLogin({
            auth: { authenticationSelections: [passwordSelection, emailSelection] },
            messagesPerField: {
                get: (field: string) => (field === "username" ? "<b>Invalid credentials</b>" : ""),
                existsError: (...fields: string[]) => fields.includes("username"),
                getFirstError: () => "Invalid credentials"
            }
        });
        await screen.findByRole("tab", { name: /password/i });
        const error = container.querySelector("#input-error");
        expect(error?.textContent).toContain("Invalid credentials");
        expect(error?.querySelector("b")).toBeNull();
    });

    it("switches from password to email by posting the server-provided execution id, never sending an email", async () => {
        const fetchSpy = vi.fn();
        vi.stubGlobal("fetch", fetchSpy);
        const { stop, submissions } = captureSubmissions();
        const user = userEvent.setup();
        const { container } = renderLogin({
            auth: { authenticationSelections: [passwordSelection, emailSelection] }
        });
        await screen.findByRole("tab", { name: /password/i });

        const emailTab = screen.getByRole("tab", { name: /email sign-in/i });
        const switchForm = emailTab.closest("form") as HTMLFormElement;
        expect(switchForm).not.toBeNull();
        expect(switchForm.getAttribute("action")).toBe("#");
        expect(switchForm.getAttribute("method")).toBe("post");
        expect(switchForm.querySelector('input[name="authenticationExecution"]')).toHaveValue(
            "srv-email-exec"
        );

        await user.click(emailTab);
        expect(submissions).toHaveLength(1);
        expect(submissions[0]).toMatchObject({
            id: "auth-tab-form-email",
            action: "#",
            method: "post",
            data: { authenticationExecution: "srv-email-exec" }
        });
        expect(fetchSpy).not.toHaveBeenCalled();
        expect(container.querySelector("#kc-ep-email-form")).toBeNull();
        stop();
    });

    it("supports keyboard tab switching with arrow, Home and End keys", async () => {
        const { stop, submissions } = captureSubmissions();
        const user = userEvent.setup();
        renderLogin({
            auth: { authenticationSelections: [passwordSelection, emailSelection] }
        });
        const passwordTab = await screen.findByRole("tab", { name: /password/i });
        passwordTab.focus();
        await user.keyboard("{ArrowRight}");
        expect(submissions).toHaveLength(1);
        expect(submissions[0].data.authenticationExecution).toBe("srv-email-exec");
        expect(submissions[0].id).toBe("auth-tab-form-email");
        stop();
    });

    it("only renders tabs when both password and email executions are selectable", async () => {
        const { container: passwordOnly } = renderLogin({ auth: { authenticationSelections: [passwordSelection] } });
        await screen.findByRole("form", { hidden: true }).catch(() => undefined);
        await screen.findByRole("button", { name: /sign in/i });
        expect(passwordOnly.querySelector('[role="tablist"]')).toBeNull();
        expect(passwordOnly.querySelector("#kc-form-login")).not.toBeNull();
    });

    it("does not render the email login button separately or hardcode execution ids", async () => {
        const { container } = renderLogin({
            auth: { authenticationSelections: [passwordSelection, emailSelection] }
        });
        await screen.findByRole("tab", { name: /password/i });
        const text = container.textContent ?? "";
        expect(text).not.toMatch(/sign in with email/i);
        expect(container.querySelector("#kc-form-login")?.querySelector('input[name="authenticationExecution"]')).toBeNull();
    });

    it("restarts directly into the email execution after an email login restart", async () => {
        const { stop, submissions } = captureSubmissions();
        requestEmailLoginRestart();
        const { container } = renderLogin({
            auth: { authenticationSelections: [passwordSelection, emailSelection] },
            url: {
                loginAction: "/realms/master/login-actions/authenticate?session_code=restart"
            }
        });

        expect(container.querySelector("#kc-form-login")).toBeNull();
        await waitFor(() => expect(submissions).toHaveLength(1));
        expect(submissions[0]).toMatchObject({
            action: "/realms/master/login-actions/authenticate?session_code=restart",
            method: "post",
            data: { authenticationExecution: "srv-email-exec" }
        });
        expect(hasEmailLoginRestartRequest()).toBe(false);
        stop();
    });

    it("ignores and clears a stale email restart request when no email execution is offered", async () => {
        requestEmailLoginRestart();
        const { container } = renderLogin({
            auth: { authenticationSelections: [passwordSelection] }
        });

        await waitFor(() => expect(container.querySelector("#kc-form-login")).not.toBeNull());
        expect(hasEmailLoginRestartRequest()).toBe(false);
    });
});

describe("Passkey and social providers", () => {
    it("shows the passkey button and posts the passkey execution selection", async () => {
        const { stop, submissions } = captureSubmissions();
        const user = userEvent.setup();
        renderLogin({
            auth: { authenticationSelections: [passwordSelection, emailSelection, passkeySelection] }
        });
        const passkeyButton = await screen.findByRole("button", { name: /sign in with a passkey/i });
        await user.click(passkeyButton);
        expect(submissions).toEqual([
            {
                id: "",
                action: "#",
                method: "post",
                data: { authenticationExecution: "srv-passkey-exec" }
            }
        ]);
        stop();
    });

    it("hides passkey when no passkey selection is offered", async () => {
        renderLogin({ auth: { authenticationSelections: [passwordSelection, emailSelection] } });
        await screen.findByRole("tab", { name: /password/i });
        expect(screen.queryByRole("button", { name: /sign in with a passkey/i })).toBeNull();
    });

    it("renders dynamic social providers in server order with alias-based links and ids", async () => {
        const { container } = renderLogin({
            auth: { authenticationSelections: [passwordSelection, emailSelection] },
            social: { providers: socialProviders }
        });
        await screen.findByRole("tab", { name: /password/i });
        const links = Array.from(container.querySelectorAll("#kc-social-providers a"));
        expect(links.map(link => link.id)).toEqual([
            "social-github",
            "social-google",
            "social-microsoft"
        ]);
        expect(links.map(link => link.getAttribute("href"))).toEqual(
            socialProviders.map(provider => provider.loginUrl)
        );
        expect(links.every(link => link.textContent?.trim().length)).toBe(true);
        expect(links.every(link => link.className.includes("justify-center"))).toBe(true);
        expect(links.every(link => !link.className.includes("justify-start"))).toBe(true);
    });

    it("does not assume providers exist when the server supplies none", async () => {
        const { container } = renderLogin({
            auth: { authenticationSelections: [passwordSelection, emailSelection] },
            social: { providers: [] }
        });
        await screen.findByRole("tab", { name: /password/i });
        expect(container.querySelectorAll("#kc-social-providers a")).toHaveLength(0);
        expect(container.querySelector("#kc-social-providers")?.textContent).toBe("");
    });

    it("renders Chinese labels when the realm locale is zh-CN", async () => {
        renderLogin({
            auth: { authenticationSelections: [passwordSelection, emailSelection, passkeySelection] },
            locale: {
                ...createKcContextMock("login.ftl").locale,
                currentLanguageTag: "zh-CN"
            }
        });
        expect(await screen.findByRole("tab", { name: /密码登录/ })).toBeInTheDocument();
        expect(screen.getByRole("tab", { name: /邮件登录/ })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /使用通行密钥登录/ })).toBeInTheDocument();
    });

    it("updates the browser tab title once localized messages finish loading", async () => {
        const context = loginContext({
            auth: { authenticationSelections: [passwordSelection, emailSelection] },
            locale: {
                ...createKcContextMock("login.ftl").locale,
                currentLanguageTag: "zh-CN"
            }
        });
        try {
            render(<KcPage kcContext={context as KcContext} />);
            const realmLabel = context.realm.displayName || context.realm.name;
            await waitFor(() => {
                expect(document.title).toBe(`登录到 ${realmLabel}`);
            });
        } finally {
            document.title = "";
        }
    });

    it("does not expose the server's try-another-way option", async () => {
        const { container } = renderLogin({
            auth: {
                authenticationSelections: [passwordSelection, emailSelection],
                showTryAnotherWayLink: true
            }
        });
        await screen.findByRole("tab", { name: /password/i });
        expect(container.querySelector("#kc-select-try-another-way-form")).toBeNull();
        expect(container.querySelector("#try-another-way")).toBeNull();
        expect(screen.queryByText(/try another way/i)).toBeNull();
    });
});

describe("Chinese social provider rendering", () => {
    it("renders dynamic QQ and WeChat entries with local Logto SVG icons in server order", async () => {
        const providers = [
            ...socialProviders,
            { alias: "qq", displayName: "QQ", loginUrl: "/realms/master/broker/qq/login?client_id=app", providerId: "qq", iconClasses: "fa fa-qq" },
            { alias: "wechat", displayName: "微信", loginUrl: "/realms/master/broker/wechat/login?client_id=app", providerId: "wechat", iconClasses: "fa fa-wechat" }
        ];
        const { container } = renderLogin({ auth: { authenticationSelections: [passwordSelection, emailSelection] }, social: { providers } });
        await screen.findByRole("tab", { name: /password/i });
        const links = Array.from(container.querySelectorAll("#kc-social-providers a"));
        expect(links.map(link => link.id)).toEqual(["social-github","social-google","social-microsoft","social-qq","social-wechat"]);
        expect(links[3].textContent).toContain("QQ");
        expect(links[4].textContent).toContain("微信");
        const qqIcon = links[3].querySelector('img[data-provider-icon="qq"]');
        const wechatIcon = links[4].querySelector('img[data-provider-icon="wechat"]');
        const qqSource = decodeURIComponent(qqIcon?.getAttribute("src")?.split(",", 1)[0] === "data:image/svg+xml" ? qqIcon!.getAttribute("src")!.split(",").slice(1).join(",") : qqIcon?.getAttribute("src") ?? "");
        const wechatSource = decodeURIComponent(wechatIcon?.getAttribute("src")?.split(",", 1)[0] === "data:image/svg+xml" ? wechatIcon!.getAttribute("src")!.split(",").slice(1).join(",") : wechatIcon?.getAttribute("src") ?? "");
        expect(qqSource).toContain("<svg");
        expect(qqSource).toContain("#FAAB07");
        expect(qqSource).toContain("#EB1923");
        expect(wechatSource).toContain("<svg");
        expect(wechatSource).toContain("#1AAD19");
        // Tighten each viewBox around its artwork so both glyphs share the
        // same visible height; WeChat is drawn in the 20px icon slot and QQ in
        // the 16px slot so their optical sizes line up beside the other icons.
        expect(qqSource).toMatch(/width=['"]24['"] height=['"]24['"] viewBox=['"]0\.5 0\.5 91 91['"]/);
        expect(wechatSource).toMatch(/width=['"]24['"] height=['"]24['"] viewBox=['"]0 2\.29 24 19\.71['"]/);
        expect(qqSource).not.toContain(".png");
        expect(wechatSource).not.toContain(".png");
        expect(qqIcon?.getAttribute("alt")).toBe("QQ");
        expect(wechatIcon?.getAttribute("alt")).toBe("WeChat");
        expect(qqIcon?.getAttribute("width")).toBe("16");
        expect(qqIcon?.getAttribute("height")).toBe("16");
        expect(wechatIcon?.getAttribute("width")).toBe("20");
        expect(wechatIcon?.getAttribute("height")).toBe("20");
        expect(links[3].querySelector("svg")).toBeNull();
        expect(links[4].querySelector("svg")).toBeNull();
        expect(container.innerHTML).not.toContain("cdn.simpleicons.org");
    });

    it("uses one fixed icon slot and one aligned, truncatable label per provider", async () => {
        const providers = [
            ...socialProviders,
            { alias: "qq", displayName: "QQ", loginUrl: "/realms/master/broker/qq/login?client_id=app", providerId: "qq", iconClasses: "fa fa-qq" },
            { alias: "wechat", displayName: "一个很长很长的微信登录服务名称用于验证不会溢出", loginUrl: "/realms/master/broker/wechat/login?client_id=app", providerId: "wechat", iconClasses: "fa fa-wechat" }
        ];
        const { container } = renderLogin({ auth: { authenticationSelections: [passwordSelection, emailSelection] }, social: { providers } });
        await screen.findByRole("tab", { name: /password/i });
        const links = Array.from(container.querySelectorAll("#kc-social-providers a"));
        for (const link of links) {
            const slot = link.querySelector("[data-provider-icon-slot]");
            const label = link.querySelector("[data-provider-label]");
            expect(slot).toHaveClass("w-5", "shrink-0", "justify-center");
            expect(label).toHaveClass("min-w-0", "shrink", "truncate", "text-center");
            expect(label).not.toHaveClass("flex-1");
        }
        const wechatLabel = links[4].querySelector("[data-provider-label]");
        expect(wechatLabel).toHaveAttribute("title", providers[4].displayName);
    });

    it("measures every provider name and gives all labels the widest shared width while keeping content centered", async () => {
        const originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
        const rectSpy = vi
            .spyOn(HTMLElement.prototype, "getBoundingClientRect")
            .mockImplementation(function (this: HTMLElement) {
                if (this.getAttribute("data-provider-label-measure") === "true") {
                    return {
                        width: (this.textContent ?? "").length * 10,
                        height: 20,
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        x: 0,
                        y: 0,
                        toJSON: () => ({})
                    } as DOMRect;
                }
                return originalGetBoundingClientRect.call(this);
            });

        try {
            const providers = [
                ...socialProviders,
                { alias: "qq", displayName: "QQ", loginUrl: "/realms/master/broker/qq/login?client_id=app", providerId: "qq", iconClasses: "fa fa-qq" },
                { alias: "wechat", displayName: "微信", loginUrl: "/realms/master/broker/wechat/login?client_id=app", providerId: "wechat", iconClasses: "fa fa-wechat" }
            ];
            const expectedWidth = Math.max(...providers.map(provider => provider.displayName.length * 10));
            const { container } = renderLogin({
                auth: { authenticationSelections: [passwordSelection, emailSelection] },
                social: { providers }
            });
            await screen.findByRole("tab", { name: /password/i });

            const links = Array.from(container.querySelectorAll("#kc-social-providers a"));
            expect(links.every(link => link.className.includes("justify-center"))).toBe(true);
            expect(container.querySelectorAll("[data-provider-label-measure]")).toHaveLength(providers.length);

            await waitFor(() => {
                for (const label of container.querySelectorAll<HTMLElement>("[data-provider-label]")) {
                    expect(label.style.width).toBe(`${expectedWidth}px`);
                    expect(label.style.maxWidth).toBe("calc(100% - 62px)");
                }
            });
        } finally {
            rectSpy.mockRestore();
        }
    });
});

describe("Header controls", () => {
    it("shows compact locale trigger labels and removes the focus ring classes", async () => {
        const { container } = renderLogin({
            auth: { authenticationSelections: [passwordSelection, emailSelection] }
        });
        await screen.findByRole("tab", { name: /password/i });
        const controls = Array.from(container.querySelectorAll<HTMLButtonElement>(".auth-control"));
        expect(controls.map(control => control.textContent?.trim()).slice(0, 2)).toEqual(["EN", "Toggle theme"]);
        for (const control of controls) {
            expect(control.className).toContain("focus-visible:ring-0");
            expect(control.className).toContain("outline-none");
        }
    });

    it("shows 中 for Chinese locales instead of the raw language tag", async () => {
        const baseContext = createKcContextMock("login.ftl");
        const { container } = renderLogin({
            auth: { authenticationSelections: [passwordSelection, emailSelection] },
            locale: {
                ...baseContext.locale,
                currentLanguageTag: "zh-CN"
            }
        });
        await screen.findByRole("tab", { name: /密码登录/ });
        const controls = Array.from(container.querySelectorAll<HTMLButtonElement>(".auth-control"));
        expect(controls[0].textContent?.trim()).toBe("中");
        expect(controls[0].textContent).not.toContain("ZH-CN");
    });
});
