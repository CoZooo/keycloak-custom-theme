import { CheckCircle2, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import type { PageProps } from "keycloakify/login/pages/PageProps";
import { Alert, AlertDescription } from "@/components/ui";
import { LocaleOverrideContext } from "@/components/auth/locale-override-context";
import { TemplateContent } from "@/login/TemplateComponents";
import type { KcContext } from "@/login/KcContext";
import type { I18n } from "@/login/i18n";
import { resolveResultMessage, type ResultMessageKey } from "@/login/result-messages";

export default function EmailPasswordlessResult(
    props: PageProps<Extract<KcContext, { pageId: "email-passwordless-result.ftl" }>, I18n>
) {
    const { kcContext, i18n, doUseDefaultCss, Template, classes } = props;
    const { currentLanguage, enabledLanguages } = i18n;
    const { resultSuccess, clientDisplayName } = kcContext;
    const success = resultSuccess === true;
    const [languageTag, setLanguageTag] = useState<string>(() => {
        const requestedLanguageTag = new URLSearchParams(window.location.search).get("kc_locale");
        if (
            requestedLanguageTag !== null &&
            enabledLanguages.some(language => language.languageTag === requestedLanguageTag)
        ) {
            return requestedLanguageTag;
        }
        return currentLanguage.languageTag;
    });
    const tr = (key: ResultMessageKey, ...args: string[]) =>
        resolveResultMessage(languageTag, key, ...args);

    useEffect(() => {
        document.documentElement.lang = languageTag;
    }, [languageTag]);

    return (
        <LocaleOverrideContext.Provider value={{ languageTag, setLanguageTag }}>
        <Template
            kcContext={kcContext}
            i18n={i18n}
            doUseDefaultCss={doUseDefaultCss}
            classes={classes}
            displayMessage
            displayInfo={false}
            headerNode={
                <span className="flex items-center gap-2">
                    {success ? (
                        <CheckCircle2
                            className="size-5 text-emerald-600 dark:text-emerald-400"
                            aria-hidden="true"
                        />
                    ) : (
                        <XCircle className="size-5 text-destructive" aria-hidden="true" />
                    )}
                    {success ? tr("authResultSuccessTitle") : tr("authResultErrorTitle")}
                </span>
            }
        >
            <TemplateContent className="space-y-4">
                <div id="ep-result-box">
                    {success ? (
                        <Alert
                            id="ep-result-success"
                            className="border-emerald-500/40 bg-emerald-500/10"
                        >
                            <CheckCircle2
                                className="size-4 text-emerald-600 dark:text-emerald-400"
                                aria-hidden="true"
                            />
                            <AlertDescription>
                                <p className="text-sm leading-relaxed text-foreground">
                                    {typeof clientDisplayName === "string" &&
                                    clientDisplayName.length > 0
                                        ? tr("authResultSuccessBodyApp", clientDisplayName)
                                        : tr("authResultSuccessBody")}
                                </p>
                            </AlertDescription>
                        </Alert>
                    ) : (
                        <Alert
                            id="ep-result-error"
                            variant="destructive"
                            className="border-destructive/40"
                        >
                            <XCircle className="size-4" aria-hidden="true" />
                            <AlertDescription>
                                <p className="text-sm leading-relaxed">
                                    {tr("authResultErrorHint")}
                                </p>
                            </AlertDescription>
                        </Alert>
                    )}
                </div>
            </TemplateContent>
        </Template>
        </LocaleOverrideContext.Provider>
    );
}
