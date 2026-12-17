import { AlertTriangle, Laptop, ShieldCheck } from "lucide-react";
import type { PageProps } from "keycloakify/login/pages/PageProps";
import { Alert, AlertDescription, Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { useOriginReferrerPolicy } from "@/lib/use-origin-referrer-policy";
import { withLocaleParam } from "@/lib/locale-url";
import { TemplateContent } from "@/login/TemplateComponents";
import type { KcContext } from "@/login/KcContext";
import type { I18n } from "@/login/i18n";

export default function EmailPasswordlessConfirm(
    props: PageProps<Extract<KcContext, { pageId: "email-passwordless-confirm.ftl" }>, I18n>
) {
    const { kcContext, i18n, doUseDefaultCss, Template, classes } = props;
    const { msgStr, currentLanguage } = i18n;
    useOriginReferrerPolicy();
    const {
        url,
        rawToken,
        csrfToken,
        clientDisplayName,
        displayOriginalApplication,
        requestedAtIso,
        deviceSummary,
        sameBrowser,
        canMagicLink,
        canContinuation,
        pkceCrossDeviceAdvisory,
        userSwitchCurrentUsername,
        targetUserLabel
    } = kcContext;
    const confirmAction = withLocaleParam(url.loginAction, currentLanguage.languageTag);

    const showApp =
        displayOriginalApplication !== false &&
        typeof clientDisplayName === "string" &&
        clientDisplayName.length > 0;

    const rows: { label: string; value: React.ReactNode; id?: string }[] = [];

    if (showApp) {
        rows.push({
            label: msgStr("authConfirmApp"),
            value: clientDisplayName,
            id: "ep-confirm-app"
        });
    }
    rows.push({
        label: msgStr("authConfirmAccount"),
        value: targetUserLabel ?? ""
    });
    rows.push({
        label: msgStr("authConfirmTime"),
        value: <span className="font-mono text-xs">{requestedAtIso ?? ""}</span>
    });
    rows.push({
        label: msgStr("authConfirmDevice"),
        value: (
            <span className="inline-flex items-center gap-1.5">
                <Laptop className="size-3.5" aria-hidden="true" />
                {deviceSummary ?? ""}
            </span>
        )
    });
    rows.push({
        label: msgStr("authConfirmMethod"),
        value: (
            <span
                className={cn(
                    "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
                    sameBrowser === true
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-border bg-muted text-muted-foreground"
                )}
            >
                {sameBrowser === true ? msgStr("authSameBrowser") : msgStr("authDifferentDevice")}
            </span>
        )
    });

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
                    <ShieldCheck className="size-5" aria-hidden="true" />
                    {msgStr("authConfirmTitle")}
                </span>
            }
        >
            <TemplateContent className="space-y-5">
                <dl className="divide-y divide-border/60 rounded-lg border border-border/60 bg-muted/40 px-4 text-sm">
                    {rows.map(row => (
                        <div
                            key={row.label}
                            className="flex items-center justify-between gap-4 py-2.5"
                        >
                            <dt className="shrink-0 text-muted-foreground">{row.label}</dt>
                            <dd
                                id={row.id}
                                className="min-w-0 break-words text-right font-medium"
                            >
                                {row.value}
                            </dd>
                        </div>
                    ))}
                </dl>

                {typeof userSwitchCurrentUsername === "string" &&
                    userSwitchCurrentUsername.length > 0 && (
                        <Alert
                            id="ep-user-switch-warning"
                            className="border-amber-500/40 bg-amber-500/10"
                        >
                            <AlertTriangle
                                className="size-4 text-amber-600 dark:text-amber-400"
                                aria-hidden="true"
                            />
                            <AlertDescription>
                                <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-200">
                                    {msgStr(
                                        "authUserSwitchWarning",
                                        userSwitchCurrentUsername,
                                        targetUserLabel ?? ""
                                    )}
                                </p>
                            </AlertDescription>
                        </Alert>
                    )}

                {pkceCrossDeviceAdvisory === true && (
                    <Alert id="ep-pkce-advisory" className="border-amber-500/40 bg-amber-500/10">
                        <AlertTriangle
                            className="size-4 text-amber-600 dark:text-amber-400"
                            aria-hidden="true"
                        />
                        <AlertDescription>
                            <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-200">
                                {msgStr("authPkceAdvisory")}
                            </p>
                        </AlertDescription>
                    </Alert>
                )}

                <p className="text-xs leading-relaxed text-muted-foreground">
                    {msgStr("authConfirmSecurityNotice")}
                </p>

                <form
                    id="ep-confirm-form"
                    action={confirmAction}
                    method="post"
                    className="flex flex-col gap-4"
                >
                    <input type="hidden" name="token" value={rawToken ?? ""} />
                    <input type="hidden" name="csrf_token" value={csrfToken ?? ""} />
                    <div className="flex w-full flex-col gap-2.5">
                        {canContinuation === true && (
                            <Button
                                id="ep-confirm-continuation-btn"
                                type="submit"
                                name="confirm_action"
                                value="continuation"
                                className="h-auto min-h-9 w-full whitespace-normal py-2 text-center leading-snug"
                            >
                                {msgStr("authConfirmOriginalDevice")}
                            </Button>
                        )}
                        {canMagicLink === true && (
                            <Button
                                id="ep-confirm-magic-link-btn"
                                type="submit"
                                name="confirm_action"
                                value="magic_link"
                                variant={canContinuation === true ? "outline" : "default"}
                                className="h-auto min-h-9 w-full whitespace-normal py-2 text-center leading-snug"
                            >
                                {msgStr("authConfirmThisDevice")}
                            </Button>
                        )}
                    </div>
                </form>
            </TemplateContent>
        </Template>
    );
}
