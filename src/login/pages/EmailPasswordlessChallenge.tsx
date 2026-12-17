import { useCallback, useEffect, useRef, useState } from "react";
import { Clock, KeyRound, Link2, Loader2, MailCheck, RefreshCw } from "lucide-react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import type { PageProps } from "keycloakify/login/pages/PageProps";
import {
    Alert,
    AlertDescription,
    AlertTitle,
    Button,
    Field,
    FieldLabel,
    InputOTP,
    InputOTPGroup,
    InputOTPSlot
} from "@/components/ui";
import { cn } from "@/lib/utils";
import { TemplateContent } from "@/login/TemplateComponents";
import type { KcContext } from "@/login/KcContext";
import type { I18n } from "@/login/i18n";
import { AuthenticationTabs } from "@/components/auth/authentication-tabs";
import { PasskeyButton, SocialLoginSection } from "@/components/auth/auth-alternatives";

type PollState =
    | "pending"
    | "confirmed"
    | "completed_elsewhere"
    | "locked"
    | "expired"
    | "revoked"
    | "consumed";

function formatDuration(totalSeconds: number): string {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const minutes = Math.floor(safe / 60);
    const seconds = safe % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export default function EmailPasswordlessChallenge(
    props: PageProps<Extract<KcContext, { pageId: "email-passwordless-challenge.ftl" }>, I18n>
) {
    const { kcContext, i18n, doUseDefaultCss, Template, classes } = props;
    const { msgStr } = i18n;
    const {
        url,
        auth,
        social,
        emailOtpEnabled,
        magicLinkEnabled,
        continuationEnabled,
        attemptedEmail,
        pollSecret,
        pollingUrl,
        pollingIntervalSeconds,
        expiresInSeconds,
        resendCooldownRemaining,
        resendsRemaining: resendsRemainingProp,
        maxResends,
        otpLength,
        otpAutofocus,
        clientDisplayName,
        displayOriginalApplication
    } = kcContext;

    const [otpValue, setOtpValue] = useState("");
    const [pollState, setPollState] = useState<PollState>("pending");
    const [expiresRemaining, setExpiresRemaining] = useState<number | null>(
        typeof expiresInSeconds === "number" ? expiresInSeconds : null
    );
    const [cooldown, setCooldown] = useState<number>(
        typeof resendCooldownRemaining === "number" ? resendCooldownRemaining : 0
    );
    const completeFormRef = useRef<HTMLFormElement | null>(null);
    const pendingContinuationRef = useRef(false);

    const submitCompleteForm = useCallback((form: HTMLFormElement) => {
        if (typeof form.requestSubmit === "function") {
            form.requestSubmit();
        } else {
            form.submit();
        }
    }, []);

    const setCompleteForm = useCallback(
        (form: HTMLFormElement | null) => {
            completeFormRef.current = form;
            if (form && pendingContinuationRef.current) {
                pendingContinuationRef.current = false;
                submitCompleteForm(form);
            }
        },
        [submitCompleteForm]
    );

    const hasCooldown = cooldown > 0;
    useEffect(() => {
        if (!hasCooldown) return;
        const id = window.setInterval(() => {
            setCooldown(prev => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => window.clearInterval(id);
    }, [hasCooldown]);

    const hasExpiry = expiresRemaining !== null && expiresRemaining > 0;
    useEffect(() => {
        if (!hasExpiry) return;
        const id = window.setInterval(() => {
            setExpiresRemaining(prev => (prev === null ? null : Math.max(0, prev - 1)));
        }, 1000);
        return () => window.clearInterval(id);
    }, [hasExpiry]);

    useEffect(() => {
        if (!continuationEnabled || !pollingUrl) return;

        let stopped = false;
        let inFlight = false;
        let timerId: number | undefined;
        const controller = new AbortController();
        const intervalMs = Math.max(1000, (pollingIntervalSeconds ?? 0) * 1000);

        const clearTimer = () => {
            if (timerId !== undefined) {
                window.clearTimeout(timerId);
                timerId = undefined;
            }
        };

        const schedule = (delay: number) => {
            if (stopped || document.hidden) return;
            clearTimer();
            timerId = window.setTimeout(() => void tick(), delay);
        };

        const submitContinuation = () => {
            const form = completeFormRef.current;
            if (!form) {
                // The page shell mounts its children asynchronously on some Keycloakify flows;
                // keep the confirmation pending so the form submits as soon as it is attached.
                pendingContinuationRef.current = true;
                return;
            }
            pendingContinuationRef.current = false;
            submitCompleteForm(form);
        };

        const tick = async () => {
            if (stopped || inFlight || document.hidden) return;
            inFlight = true;
            try {
                const response = await fetch(pollingUrl, {
                    method: "GET",
                    cache: "no-store",
                    credentials: "same-origin",
                    headers: {
                        Accept: "application/json",
                        "X-Poll-Token": pollSecret ?? ""
                    },
                    signal: controller.signal
                });
                if (stopped) return;
                if (!response.ok) {
                    if (response.status === 401 || response.status === 403 || response.status === 404) {
                        stopped = true;
                        clearTimer();
                        setPollState("expired");
                        return;
                    }
                    schedule(intervalMs * 2);
                    return;
                }
                const data = (await response.json()) as { state?: unknown; expires_in?: unknown };
                if (stopped) return;
                if (typeof data.expires_in === "number" && data.expires_in >= 0) {
                    setExpiresRemaining(data.expires_in);
                }
                const state = typeof data.state === "string" ? data.state : "pending";
                if (state === "confirmed") {
                    stopped = true;
                    clearTimer();
                    setPollState("confirmed");
                    submitContinuation();
                    return;
                }
                if (
                    state === "completed_elsewhere" ||
                    state === "locked" ||
                    state === "expired" ||
                    state === "revoked" ||
                    state === "consumed"
                ) {
                    stopped = true;
                    clearTimer();
                    setPollState(state);
                    return;
                }
                setPollState("pending");
                schedule(intervalMs);
            } catch {
                if (!stopped) {
                    schedule(intervalMs * 2);
                }
            } finally {
                inFlight = false;
            }
        };

        const onVisibilityChange = () => {
            if (document.hidden) {
                clearTimer();
            } else if (!stopped && !inFlight) {
                void tick();
            }
        };

        document.addEventListener("visibilitychange", onVisibilityChange);
        void tick();

        return () => {
            stopped = true;
            clearTimer();
            controller.abort();
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, [continuationEnabled, pollingUrl, pollSecret, pollingIntervalSeconds, submitCompleteForm]);

    const handleOtpChange = (value: string) => {
        const digits = value.replace(/\D+/g, "");
        setOtpValue(otpLength !== undefined ? digits.slice(0, otpLength) : digits);
    };

    const hasOtp = emailOtpEnabled === true && typeof otpLength === "number" && otpLength > 0;
    const hasMagicLinkOnlyNotice = magicLinkEnabled === true && continuationEnabled !== true;
    const hasContinuation = continuationEnabled === true;
    const hasResend = typeof maxResends === "number" && maxResends > 0;
    const resendsRemaining = resendsRemainingProp ?? maxResends ?? 0;
    const resendsExhausted = resendsRemaining <= 0;
    const isTerminal =
        pollState === "completed_elsewhere" ||
        pollState === "locked" ||
        pollState === "expired" ||
        pollState === "revoked" ||
        pollState === "consumed";

    const terminalMessage =
        pollState === "completed_elsewhere"
            ? msgStr("authCompletedElsewhere")
            : pollState === "locked"
              ? msgStr("authChallengeLocked")
              : pollState === "expired" || pollState === "revoked" || pollState === "consumed"
                ? msgStr("authSessionExpired")
                : null;

    const showRequestingApp =
        displayOriginalApplication !== false &&
        typeof clientDisplayName === "string" &&
        clientDisplayName.length > 0;

    const slotWidthClass =
        typeof otpLength === "number" && otpLength > 8 ? "w-7 sm:w-8" : "w-9 sm:w-10";

    return (
        <Template
            kcContext={kcContext}
            i18n={i18n}
            doUseDefaultCss={doUseDefaultCss}
            classes={classes}
            displayMessage
            displayInfo={false}
            headerNode={
                <span className="flex items-center gap-2">
                    <MailCheck className="size-5" aria-hidden="true" />
                    {msgStr("authCheckEmailTitle")}
                </span>
            }
        >
            <TemplateContent className="space-y-6">
                <AuthenticationTabs
                    current="email"
                    loginAction={url.loginAction}
                    auth={auth}
                    msgStr={msgStr}
                />

                <div className="rounded-lg border border-border/60 bg-muted/40 p-3.5 text-sm">
                    <p className="text-foreground">
                        {msgStr("authCheckEmailDesc", attemptedEmail ?? "")}
                    </p>
                    {showRequestingApp && (
                        <p className="mt-2 text-xs text-muted-foreground">
                            {msgStr("authRequestingApp", clientDisplayName)}
                        </p>
                    )}
                </div>

                {hasOtp && (
                    <form
                        id="kc-ep-otp-form"
                        action={url.loginAction}
                        method="post"
                        className="flex flex-col gap-4"
                    >
                        <Field>
                            <FieldLabel
                                htmlFor="otp"
                                className="flex items-center gap-1.5 text-sm font-medium"
                            >
                                <KeyRound className="size-4" aria-hidden="true" />
                                {msgStr("authOtpLabel")}
                            </FieldLabel>
                            <div className="flex justify-center py-1">
                                <InputOTP
                                    id="otp"
                                    name="otp"
                                    value={otpValue}
                                    onChange={handleOtpChange}
                                    maxLength={otpLength}
                                    pattern={REGEXP_ONLY_DIGITS}
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    autoFocus={otpAutofocus === true}
                                    required
                                    pasteTransformer={pasted =>
                                        pasted.replace(/\D+/g, "").slice(0, otpLength)
                                    }
                                    aria-label={msgStr("authOtpLabel")}
                                    containerClassName="justify-center"
                                >
                                    <InputOTPGroup className="flex-wrap justify-center gap-1.5 sm:gap-2">
                                        {Array.from({ length: otpLength }, (_, index) => (
                                            <InputOTPSlot
                                                key={index}
                                                index={index}
                                                className={cn(
                                                    "h-11 rounded-md border text-base font-semibold shadow-xs",
                                                    slotWidthClass
                                                )}
                                            />
                                        ))}
                                    </InputOTPGroup>
                                </InputOTP>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {msgStr("authOtpInstructions")}
                            </p>
                        </Field>
                        <Button id="kc-ep-otp-submit" type="submit" className="w-full">
                            {msgStr("authOtpVerify")}
                        </Button>
                    </form>
                )}

                {hasMagicLinkOnlyNotice && (
                    <Alert id="ep-magic-link-notice" className="border-border/60 bg-muted/40">
                        <Link2 className="size-4" aria-hidden="true" />
                        <AlertTitle>{msgStr("authMagicLinkTitle")}</AlertTitle>
                        <AlertDescription>
                            <p className="text-xs leading-relaxed text-muted-foreground">
                                {msgStr("authMagicLinkInstructions")}
                            </p>
                        </AlertDescription>
                    </Alert>
                )}

                {hasContinuation && (
                    <div
                        id="ep-continuation-panel"
                        className="rounded-lg border border-border/60 bg-muted/40 p-3.5 text-sm"
                    >
                        {isTerminal && terminalMessage ? (
                            <Alert className="border-destructive/40 bg-destructive/5">
                                <AlertDescription>
                                    <p className="text-xs text-destructive">{terminalMessage}</p>
                                </AlertDescription>
                            </Alert>
                        ) : (
                            <div className="flex flex-col gap-1.5">
                                <div
                                    id="ep-cont-status"
                                    role="status"
                                    aria-live="polite"
                                    className="flex items-center gap-2 font-medium text-primary"
                                >
                                    <Loader2
                                        className="size-4 animate-spin"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        {pollState === "confirmed"
                                            ? msgStr("authContinuationRedirecting")
                                            : msgStr("authContinuationWaiting")}
                                    </span>
                                </div>
                                <p id="ep-cont-detail" className="text-xs text-muted-foreground">
                                    {magicLinkEnabled === true && hasOtp
                                        ? msgStr("authContinuationHintWithOtp")
                                        : msgStr("authContinuationHint")}
                                </p>
                                {expiresRemaining !== null && (
                                    <p
                                        id="ep-cont-exp"
                                        className="flex items-center gap-1 text-xs text-muted-foreground"
                                    >
                                        <Clock className="size-3.5" aria-hidden="true" />
                                        {msgStr(
                                            "authExpiresIn",
                                            formatDuration(expiresRemaining)
                                        )}
                                    </p>
                                )}
                            </div>
                        )}
                        <form
                            ref={setCompleteForm}
                            id="ep-cont-complete-form"
                            action={url.loginAction}
                            method="post"
                            className="hidden"
                            aria-hidden="true"
                        >
                            <input type="hidden" name="action" value="complete_continuation" />
                        </form>
                    </div>
                )}

                {hasResend && (
                    <form id="kc-ep-resend-form" action={url.loginAction} method="post">
                        <Button
                            id="kc-ep-resend"
                            type="submit"
                            name="resend"
                            value="true"
                            variant="outline"
                            className="w-full gap-2"
                            disabled={cooldown > 0 || resendsExhausted}
                        >
                            <RefreshCw className="size-4" aria-hidden="true" />
                            {resendsExhausted
                                ? msgStr("authResendLimitReached")
                                : cooldown > 0
                                  ? msgStr("authResendIn", String(cooldown))
                                  : msgStr("authResend")}
                        </Button>
                    </form>
                )}

                <div className="flex flex-col gap-4">
                    <PasskeyButton loginAction={url.loginAction} auth={auth} msgStr={msgStr} />
                    <SocialLoginSection social={social} msgStr={msgStr} />
                </div>
            </TemplateContent>
        </Template>
    );
}
