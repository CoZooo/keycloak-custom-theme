import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import EmailPasswordlessChallenge from "./EmailPasswordlessChallenge";
import LoginTemplate from "@/login/Template";
import { useI18n } from "@/login/i18n";
import { captureSubmissions, createKcContextMock } from "@/test/helpers";
import type { KcContext } from "@/login/KcContext";
import { hasEmailLoginRestartRequest } from "@/lib/email-login-restart";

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

function ChallengeHarness({ kcContext }: { kcContext: Extract<KcContext, { pageId: "email-passwordless-challenge.ftl" }> }) {
    const { i18n } = useI18n({ kcContext });
    return (
        <EmailPasswordlessChallenge
            kcContext={kcContext}
            i18n={i18n}
            doUseDefaultCss={false}
            Template={LoginTemplate}
        />
    );
}

type ChallengeOverrides = Record<string, unknown>;

function challengeContext(overrides: ChallengeOverrides = {}) {
    return createKcContextMock("email-passwordless-challenge.ftl", {
        url: { loginAction: "/realms/master/login-actions/authenticate?session_code=s1&execution=e1" },
        auth: { authenticationSelections: [passwordSelection, emailSelection] },
        attemptedEmail: "user@example.com",
        clientDisplayName: "Example App",
        displayOriginalApplication: true,
        emailOtpEnabled: true,
        magicLinkEnabled: true,
        continuationEnabled: false,
        otpLength: 6,
        otpAutofocus: true,
        otpMaxAttempts: 5,
        otpRemainingAttempts: 3,
        expiresInSeconds: 600,
        resendCooldownSeconds: 60,
        resendCooldownRemaining: 0,
        resendsRemaining: 2,
        maxResends: 3,
        pollingIntervalSeconds: 3,
        ...overrides
    }) as Extract<KcContext, { pageId: "email-passwordless-challenge.ftl" }>;
}

async function renderChallenge(overrides: ChallengeOverrides = {}) {
    const view = render(<ChallengeHarness kcContext={challengeContext(overrides)} />);
    await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
    });
    return view;
}

const jsonFetch = (value: unknown, status = 200) =>
    vi.fn().mockResolvedValue({
        ok: status >= 200 && status < 300,
        status,
        json: async () => value
    });

async function flushMicrotasks(times = 4) {
    for (let i = 0; i < times; i += 1) {
        await act(async () => {
            await Promise.resolve();
        });
    }
}

describe("Email challenge page", () => {
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
        window.sessionStorage.clear();
    });

    it("renders the server-driven OTP length and accepts digits only", async () => {
        const user = userEvent.setup();
        const { container } = await renderChallenge({ otpLength: 8, resendCooldownRemaining: 0 });

        const input = container.querySelector("#otp") as HTMLInputElement;
        expect(input).not.toBeNull();
        expect(input).toHaveAttribute("inputmode", "numeric");
        expect(input).toHaveAttribute("autocomplete", "one-time-code");
        expect(document.activeElement).toBe(input);
        expect(container.querySelectorAll('[data-slot="input-otp-slot"]')).toHaveLength(8);

        await user.type(input, "1a2-3 4");
        expect(input).toHaveValue("1234");

        await user.type(input, "567890");
        expect(input).toHaveValue("12345678");
    });

    it("slices pasted codes to the configured length and keeps only digits", async () => {
        const { container } = await renderChallenge({ otpLength: 4 });
        const input = container.querySelector("#otp") as HTMLInputElement;
        fireEvent.paste(input, {
            clipboardData: { getData: () => "12-34-56" }
        });
        expect(input).toHaveValue("1234");
    });

    it("submits the entered OTP to the native login action only on request", async () => {
        const user = userEvent.setup();
        const { stop, submissions } = captureSubmissions();
        const { container } = await renderChallenge({ otpLength: 6 });
        expect(submissions).toHaveLength(0);

        const input = container.querySelector("#otp") as HTMLInputElement;
        await user.type(input, "654321");
        expect(submissions).toHaveLength(0);
        await user.click(screen.getByRole("button", { name: /verify code/i }));

        expect(submissions).toHaveLength(1);
        expect(submissions[0]).toMatchObject({
            id: "kc-ep-otp-form",
            method: "post",
            action: "/realms/master/login-actions/authenticate?session_code=s1&execution=e1",
            data: { otp: "654321" }
        });
        stop();
    });

    it("shows only server-enabled methods and never shows remaining attempts", async () => {
        const { container } = await renderChallenge({
            emailOtpEnabled: false,
            magicLinkEnabled: true,
            continuationEnabled: false,
            otpRemainingAttempts: 0
        });
        expect(container.querySelector("#kc-ep-otp-form")).toBeNull();
        expect(screen.getByText(/magic link sent/i)).toBeInTheDocument();
        expect(screen.getByText(/click the sign-in link/i)).toBeInTheDocument();
        expect(container.querySelector("#ep-continuation-panel")).toBeNull();

        const { container: otpOnly } = await renderChallenge({
            emailOtpEnabled: true,
            magicLinkEnabled: false,
            continuationEnabled: true,
            otpRemainingAttempts: 2
        });
        expect(otpOnly.querySelector("#ep-magic-link-notice")).toBeNull();
        expect(otpOnly.querySelector("#otp-attempts-remaining")).toBeNull();
        expect(screen.queryByText(/attempts remaining/i)).toBeNull();
    });

    it("does not render an exhausted-attempts message for zero remaining attempts", async () => {
        await renderChallenge({ otpRemainingAttempts: 0 });
        expect(screen.queryByText(/too many incorrect attempts/i)).toBeNull();
        expect(screen.queryByText(/attempts remaining/i)).toBeNull();
    });

    it("hides the resend form when the server disables resends", async () => {
        const { container } = await renderChallenge({ maxResends: 0, resendsRemaining: 0 });
        expect(container.querySelector("#kc-ep-resend-form")).toBeNull();
    });

    it("counts down the server-provided resend cooldown and disables the button until it elapses", async () => {
        vi.useFakeTimers();
        const { container } = await renderChallenge({ resendCooldownRemaining: 3, resendsRemaining: 2, maxResends: 3 });
        const button = screen.getByRole("button", { name: /resend email in 3s/i }) as HTMLButtonElement;
        expect(button).toBeDisabled();
        expect(screen.queryByText(/resends remaining/i)).toBeNull();

        await act(async () => {
            await vi.advanceTimersByTimeAsync(1000);
        });
        expect(button).toBeDisabled();
        expect(button.textContent).toContain("2s");

        await act(async () => {
            await vi.advanceTimersByTimeAsync(2000);
        });
        expect(button).not.toBeDisabled();
        expect(button.textContent).toContain("Resend email");
        expect(container.querySelector("#kc-ep-resend-form")).not.toBeNull();
    });

    it("disables resending once the server-provided attempts are exhausted and hides counts", async () => {
        vi.useFakeTimers();
        await renderChallenge({ resendCooldownRemaining: 0, resendsRemaining: 0, maxResends: 3 });
        const button = screen.getByRole("button", { name: /resend limit reached/i }) as HTMLButtonElement;
        expect(button).toBeDisabled();
        expect(screen.queryByText(/resends remaining/i)).toBeNull();
    });

    it("submits the resend request only after the enabled button is clicked", async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
        const { stop, submissions } = captureSubmissions();
        const { container } = await renderChallenge({ resendCooldownRemaining: 0, resendsRemaining: 2 });
        const button = container.querySelector("#kc-ep-resend") as HTMLButtonElement;
        expect(submissions).toHaveLength(0);
        await user.click(button);
        expect(submissions).toHaveLength(1);
        expect(submissions[0]).toMatchObject({
            id: "kc-ep-resend-form",
            method: "post",
            data: { resend: "true" }
        });
        stop();
    });

    it("uses the header restart icon without adding a duplicate bottom button", async () => {
        const { container } = await renderChallenge({
            url: {
                loginAction: "/realms/master/login-actions/authenticate?session_code=s1&execution=e1",
                loginRestartFlowUrl: "/realms/master/login-actions/restart?client_id=app"
            },
            auth: {
                showUsername: true,
                showResetCredentials: false,
                attemptedUsername: "user@example.com",
                authenticationSelections: [passwordSelection, emailSelection]
            }
        });
        expect(container.querySelector("#ep-change-email")).toBeNull();
        expect(container.querySelector("#ep-restart-login")).toBeNull();
        const restart = screen.getByRole("link", { name: /restart login/i });
        expect(restart).toHaveAttribute(
            "href",
            "/realms/master/login-actions/restart?client_id=app"
        );
        restart.addEventListener("click", event => event.preventDefault(), { once: true });
        fireEvent.click(restart);
        expect(hasEmailLoginRestartRequest()).toBe(true);
    });

    it("shows the continuation panel and expires countdown for server-provided values", async () => {
        vi.useFakeTimers();
        vi.stubGlobal(
            "fetch",
            jsonFetch({ state: "pending", expires_in: 65 })
        );
        const { container } = await renderChallenge({
            continuationEnabled: true,
            pollingUrl: "/realms/master/email-passwordless/status/challenge-1",
            pollSecret: "poll-secret-value",
            expiresInSeconds: 61
        });
        await flushMicrotasks();
        expect(container.querySelector("#ep-continuation-panel")).not.toBeNull();
        expect(screen.getByText(/expires in 1:05/i)).toBeInTheDocument();
        await act(async () => {
            await vi.advanceTimersByTimeAsync(1000);
        });
        expect(screen.getByText(/expires in 1:04/i)).toBeInTheDocument();
    });

    it("polls the status endpoint without duplicates, with the poll token and a clean stop on unmount", async () => {
        vi.useFakeTimers();
        let resolveFetch: ((value: unknown) => void) | undefined;
        const fetchMock = vi
            .fn()
            .mockImplementationOnce(
                () =>
                    new Promise(resolve => {
                        resolveFetch = resolve;
                    })
            )
            .mockResolvedValue({ ok: true, status: 200, json: async () => ({ state: "pending" }) });
        vi.stubGlobal("fetch", fetchMock);
        const { unmount } = await renderChallenge({
            continuationEnabled: true,
            pollingUrl: "/realms/master/email-passwordless/status/challenge-1",
            pollSecret: "poll-secret-value",
            pollingIntervalSeconds: 3
        });

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith(
            "/realms/master/email-passwordless/status/challenge-1",
            expect.objectContaining({
                method: "GET",
                credentials: "same-origin",
                cache: "no-store",
                headers: expect.objectContaining({
                    Accept: "application/json",
                    "X-Poll-Token": "poll-secret-value"
                })
            })
        );

        await act(async () => {
            await vi.advanceTimersByTimeAsync(9000);
        });
        expect(fetchMock).toHaveBeenCalledTimes(1);

        await act(async () => {
            resolveFetch?.({ ok: true, status: 200, json: async () => ({ state: "pending" }) });
            await Promise.resolve();
            await Promise.resolve();
        });
        await act(async () => {
            await vi.advanceTimersByTimeAsync(2999);
        });
        expect(fetchMock).toHaveBeenCalledTimes(1);
        await act(async () => {
            await vi.advanceTimersByTimeAsync(1);
        });
        expect(fetchMock).toHaveBeenCalledTimes(2);

        unmount();
        await act(async () => {
            await vi.advanceTimersByTimeAsync(20000);
        });
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("completes the continuation by submitting the hidden action form when confirmed", async () => {
        vi.useFakeTimers();
        let resolvePoll: ((value: unknown) => void) | undefined;
        const fetchMock = vi.fn(
            () =>
                new Promise(resolve => {
                    resolvePoll = resolve;
                })
        );
        vi.stubGlobal("fetch", fetchMock);
        const { stop, submissions } = captureSubmissions();
        await renderChallenge({
            continuationEnabled: true,
            pollingUrl: "/realms/master/email-passwordless/status/challenge-1",
            pollSecret: "s",
            pollingIntervalSeconds: 3
        });
        expect(submissions).toHaveLength(0);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        await act(async () => {
            resolvePoll?.({ ok: true, status: 200, json: async () => ({ state: "confirmed" }) });
            await Promise.resolve();
        });
        await flushMicrotasks();
        expect(submissions).toEqual([
            {
                id: "ep-cont-complete-form",
                action: "/realms/master/login-actions/authenticate?session_code=s1&execution=e1",
                method: "post",
                data: { action: "complete_continuation" }
            }
        ]);
        expect(screen.getByText(/completing sign-in/i)).toBeInTheDocument();
        await act(async () => {
            await vi.advanceTimersByTimeAsync(10000);
        });
        expect(submissions).toHaveLength(1);
        stop();
    });

    it.each([
        ["completed_elsewhere", /completed on another device/i],
        ["locked", /too many incorrect verification attempts/i],
        ["expired", /session has expired or is no longer valid/i],
        ["revoked", /session has expired or is no longer valid/i],
        ["consumed", /session has expired or is no longer valid/i]
    ])("stops polling and shows a terminal state for %s", async (state, pattern) => {
        vi.useFakeTimers();
        const fetchMock = jsonFetch({ state });
        vi.stubGlobal("fetch", fetchMock);
        await renderChallenge({
            continuationEnabled: true,
            pollingUrl: "/realms/master/email-passwordless/status/challenge-1",
            pollSecret: "s",
            pollingIntervalSeconds: 3,
            auth: {
                showUsername: true,
                showResetCredentials: false,
                attemptedUsername: "user@example.com",
                authenticationSelections: [passwordSelection, emailSelection]
            }
        });
        await flushMicrotasks();
        expect(screen.getByText(pattern)).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /restart login/i })).toBeInTheDocument();
        const calls = fetchMock.mock.calls.length;
        await act(async () => {
            await vi.advanceTimersByTimeAsync(10000);
        });
        expect(fetchMock).toHaveBeenCalledTimes(calls);
    });

    it("treats unauthorized or missing polling resources as expired", async () => {
        vi.useFakeTimers();
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 403 }));
        await renderChallenge({
            continuationEnabled: true,
            pollingUrl: "/realms/master/email-passwordless/status/challenge-1",
            pollSecret: "s"
        });
        await flushMicrotasks();
        expect(screen.getByText(/session has expired or is no longer valid/i)).toBeInTheDocument();
    });

    it("backs off on polling failures and stops after unmount", async () => {
        vi.useFakeTimers();
        const fetchMock = vi.fn().mockRejectedValue(new Error("network"));
        vi.stubGlobal("fetch", fetchMock);
        const { unmount } = await renderChallenge({
            continuationEnabled: true,
            pollingUrl: "/realms/master/email-passwordless/status/status-1",
            pollSecret: "s",
            pollingIntervalSeconds: 2
        });
        expect(fetchMock).toHaveBeenCalledTimes(1);
        await flushMicrotasks();
        await act(async () => {
            await vi.advanceTimersByTimeAsync(4000);
        });
        expect(fetchMock).toHaveBeenCalledTimes(2);
        unmount();
        await act(async () => {
            await vi.advanceTimersByTimeAsync(20000);
        });
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("pauses polling while hidden and resumes without overlapping requests", async () => {
        vi.useFakeTimers();
        const fetchMock = jsonFetch({ state: "pending" });
        vi.stubGlobal("fetch", fetchMock);
        const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
        await renderChallenge({
            continuationEnabled: true,
            pollingUrl: "/realms/master/email-passwordless/status/status-2",
            pollSecret: "s",
            pollingIntervalSeconds: 2
        });
        await flushMicrotasks();
        expect(fetchMock).toHaveBeenCalledTimes(1);

        hidden.mockReturnValue(true);
        await act(async () => {
            document.dispatchEvent(new Event("visibilitychange"));
        });
        await act(async () => {
            await vi.advanceTimersByTimeAsync(8000);
        });
        expect(fetchMock).toHaveBeenCalledTimes(1);

        hidden.mockReturnValue(false);
        await act(async () => {
            document.dispatchEvent(new Event("visibilitychange"));
        });
        await flushMicrotasks();
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("switches back to password using the server-provided password execution id", async () => {
        const { stop, submissions } = captureSubmissions();
        await renderChallenge({ continuationEnabled: false });
        const passwordTab = screen.getByRole("tab", { name: /password/i });
        fireEvent.click(passwordTab);
        expect(submissions).toEqual([
            {
                id: "auth-tab-form-password",
                action: "/realms/master/login-actions/authenticate?session_code=s1&execution=e1",
                method: "post",
                data: { authenticationExecution: "srv-password-exec" }
            }
        ]);
        stop();
    });

    it("renders Chinese copy when the realm locale is zh-CN", async () => {
        await renderChallenge({
            locale: { ...challengeContext().locale, currentLanguageTag: "zh-CN" }
        });
        expect(screen.getByText("请查收你的邮件")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /验证并登录/ })).toBeInTheDocument();
        expect(screen.queryByText(/剩余尝试次数/)).toBeNull();
        expect(screen.queryByText(/剩余重发次数/)).toBeNull();
        expect(screen.getByRole("button", { name: /重新发送邮件/ })).toBeInTheDocument();
    });
});
