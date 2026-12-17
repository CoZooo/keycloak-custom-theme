import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import EmailPasswordlessConfirm from "./EmailPasswordlessConfirm";
import LoginTemplate from "@/login/Template";
import { useI18n } from "@/login/i18n";
import { captureSubmissions, createKcContextMock } from "@/test/helpers";
import type { KcContext } from "@/login/KcContext";

type ConfirmContext = Extract<KcContext, { pageId: "email-passwordless-confirm.ftl" }>;

function ConfirmHarness({ kcContext }: { kcContext: ConfirmContext }) {
    const { i18n } = useI18n({ kcContext });
    return (
        <EmailPasswordlessConfirm
            kcContext={kcContext}
            i18n={i18n}
            doUseDefaultCss={false}
            Template={LoginTemplate}
        />
    );
}

function confirmContext(overrides: Record<string, unknown> = {}) {
    return createKcContextMock("email-passwordless-confirm.ftl", {
        url: { loginAction: "/realms/master/email-passwordless/confirm?token=raw-token" },
        rawToken: "raw-token",
        csrfToken: "csrf-value",
        clientDisplayName: "Example App",
        displayOriginalApplication: true,
        requestedAtIso: "2026-01-02T03:04:05Z",
        deviceSummary: "Chrome on Linux",
        sameBrowser: true,
        canMagicLink: true,
        canContinuation: true,
        targetUserLabel: "user@example.com",
        ...overrides
    }) as ConfirmContext;
}

async function renderConfirm(overrides: Record<string, unknown> = {}) {
    const view = render(<ConfirmHarness kcContext={confirmContext(overrides)} />);
    await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
    });
    return view;
}

describe("Email passwordless confirmation page", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("renders the request details and posts the original token, CSRF token and chosen action to the generated endpoint", async () => {
        const user = userEvent.setup();
        const { stop, submissions } = captureSubmissions();
        const { container } = await renderConfirm();

        expect(screen.getByText("Example App")).toBeInTheDocument();
        expect(screen.getByText("user@example.com")).toBeInTheDocument();
        expect(screen.getByText("2026-01-02T03:04:05Z")).toBeInTheDocument();
        expect(screen.getByText("Chrome on Linux")).toBeInTheDocument();
        expect(screen.getByText("Same browser session")).toBeInTheDocument();

        const form = container.querySelector("#ep-confirm-form") as HTMLFormElement;
        expect(form.getAttribute("action")).toBe(
            "/realms/master/email-passwordless/confirm?token=raw-token&kc_locale=en"
        );
        expect(form.getAttribute("method")).toBe("post");
        expect(submissions).toHaveLength(0);

        const token = container.querySelector('input[name="token"]') as HTMLInputElement;
        const csrf = container.querySelector('input[name="csrf_token"]') as HTMLInputElement;
        expect(token.type).toBe("hidden");
        expect(token.value).toBe("raw-token");
        expect(csrf.type).toBe("hidden");
        expect(csrf.value).toBe("csrf-value");

        const originalDevice = container.querySelector("#ep-confirm-continuation-btn") as HTMLButtonElement;
        expect(originalDevice.name).toBe("confirm_action");
        expect(originalDevice.value).toBe("continuation");
        expect(originalDevice.type).toBe("submit");

        await user.click(originalDevice);

        expect(submissions).toHaveLength(1);
        expect(submissions[0]).toMatchObject({
            id: "ep-confirm-form",
            action: "/realms/master/email-passwordless/confirm?token=raw-token&kc_locale=en",
            method: "post",
            data: {
                token: "raw-token",
                csrf_token: "csrf-value",
                confirm_action: "continuation"
            }
        });
        stop();
    });

    it("submits magic_link only when the server enables that option", async () => {
        const user = userEvent.setup();
        const { stop, submissions } = captureSubmissions();
        const { container } = await renderConfirm({ canContinuation: false });

        expect(container.querySelector("#ep-confirm-continuation-btn")).toBeNull();
        const magicButton = container.querySelector("#ep-confirm-magic-link-btn") as HTMLButtonElement;
        expect(magicButton.name).toBe("confirm_action");
        expect(magicButton.value).toBe("magic_link");

        await user.click(magicButton);

        expect(submissions).toHaveLength(1);
        expect(submissions[0].data).toMatchObject({
            token: "raw-token",
            csrf_token: "csrf-value",
            confirm_action: "magic_link"
        });
        stop();
    });

    it("keeps explicit confirmation mandatory: it only renders continuation when enabled and never auto-submits", async () => {
        const { stop, submissions } = captureSubmissions();
        vi.useFakeTimers();
        try {
            const { container } = await renderConfirm({ canMagicLink: false, sameBrowser: false });
            expect(container.querySelector("#ep-confirm-magic-link-btn")).toBeNull();
            expect(container.querySelector("#ep-confirm-continuation-btn")).not.toBeNull();
            expect(screen.getByText("Different device or browser")).toBeInTheDocument();
            await act(async () => {
                await vi.advanceTimersByTimeAsync(10000);
            });
            expect(submissions).toHaveLength(0);
        } finally {
            vi.useRealTimers();
            stop();
        }
    });

    it("does not render action buttons when the server allows neither method", async () => {
        const { container } = await renderConfirm({ canContinuation: false, canMagicLink: false });
        expect(container.querySelector("#ep-confirm-continuation-btn")).toBeNull();
        expect(container.querySelector("#ep-confirm-magic-link-btn")).toBeNull();
        expect(container.querySelector("#ep-confirm-form")).not.toBeNull();
    });

    it("shows the account-switch and PKCE advisories only when the server includes them", async () => {
        const { container } = await renderConfirm({
            userSwitchCurrentUsername: "current@example.com",
            targetUserLabel: "target@example.com",
            pkceCrossDeviceAdvisory: true
        });
        const switchWarning = screen.getByText(/currently signed in as current@example.com/i);
        expect(switchWarning).toBeInTheDocument();
        expect(screen.getByText(/signing in as target@example.com/i)).toBeInTheDocument();
        expect(screen.getByText(/PKCE security verification/i)).toBeInTheDocument();
        expect(container.querySelector("#ep-user-switch-warning")).not.toBeNull();
        expect(container.querySelector("#ep-pkce-advisory")).not.toBeNull();
        expect(screen.getByText(/only confirm if you initiated/i)).toBeInTheDocument();
    });

    it("hides the application row when the server disables it or no name is provided", async () => {
        const { container } = await renderConfirm({
            displayOriginalApplication: false,
            clientDisplayName: "Hidden App"
        });
        expect(container.querySelector("#ep-confirm-app")).toBeNull();
        expect(screen.queryByText("Hidden App")).not.toBeInTheDocument();
        expect(container.querySelector("#ep-pkce-advisory")).toBeNull();
        expect(container.querySelector("#ep-user-switch-warning")).toBeNull();
    });

    it("renders Chinese copy and preserves the submitted fields", async () => {
        const { container } = await renderConfirm({
            realm: { internationalizationEnabled: true },
            locale: {
                currentLanguageTag: "zh-CN",
                supported: [
                    { languageTag: "en", label: "English", url: "?kc_locale=en" },
                    { languageTag: "zh-CN", label: "简体中文", url: "?kc_locale=zh-CN" }
                ]
            }
        });
        expect(screen.getByText("确认登录请求")).toBeInTheDocument();
        expect(screen.getByText("请求应用")).toBeInTheDocument();
        expect(screen.getByText("确认原设备登录")).toBeInTheDocument();
        expect(screen.getByText("在此设备上登录")).toBeInTheDocument();
        const token = container.querySelector('input[name="token"]') as HTMLInputElement;
        const csrf = container.querySelector('input[name="csrf_token"]') as HTMLInputElement;
        expect(token.value).toBe("raw-token");
        expect(csrf.value).toBe("csrf-value");
    });

    it("carries the current page locale into the confirmation POST without dropping the token", async () => {
        const { container } = await renderConfirm({
            realm: { internationalizationEnabled: true },
            locale: {
                currentLanguageTag: "zh-CN",
                supported: [
                    { languageTag: "en", label: "English", url: "?kc_locale=en" },
                    { languageTag: "zh-CN", label: "简体中文", url: "?kc_locale=zh-CN" }
                ]
            }
        });
        const form = container.querySelector("#ep-confirm-form") as HTMLFormElement;
        expect(form.getAttribute("action")).toBe(
            "/realms/master/email-passwordless/confirm?token=raw-token&kc_locale=zh-CN"
        );
    });

    it("uses an origin-only referrer policy so the browser Origin reaches the plugin CSRF check without leaking the token", async () => {
        document.head.querySelectorAll('meta[name="referrer"]').forEach(el => el.remove());
        const existing = document.createElement("meta");
        existing.name = "referrer";
        existing.content = "no-referrer";
        document.head.appendChild(existing);

        await renderConfirm();

        const meta = document.head.querySelector<HTMLMetaElement>('meta[name="referrer"]');
        expect(meta?.getAttribute("content")).toBe("origin");
        expect(document.head.querySelectorAll('meta[name="referrer"]')).toHaveLength(1);
    });
});
