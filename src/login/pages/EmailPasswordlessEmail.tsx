import { useEffect, useState } from "react";
import { Mail } from "lucide-react";
import type { PageProps } from "keycloakify/login/pages/PageProps";
import { Button, Checkbox, Field, FieldLabel, Input } from "@/components/ui";
import { TemplateContent } from "@/login/TemplateComponents";
import type { KcContext } from "@/login/KcContext";
import type { I18n } from "@/login/i18n";
import { AuthenticationTabs } from "@/components/auth/authentication-tabs";
import { PasskeyButton, SocialLoginSection } from "@/components/auth/auth-alternatives";
import {
    findAuthenticationSelection,
    getAuthenticationExecutionId
} from "@/lib/authentication-selections";
import {
    fetchEmailPasswordlessMethods,
    getEmailIntroMessageKey,
    type EmailPasswordlessMethods
} from "@/lib/email-passwordless-config";
import { consumeEmailLoginRestartRequest } from "@/lib/email-login-restart";

export default function EmailPasswordlessEmail(
    props: PageProps<Extract<KcContext, { pageId: "email-passwordless-email.ftl" }>, I18n>
) {
    const { kcContext, i18n, doUseDefaultCss, Template, classes } = props;
    const { url, auth, showRememberMe, social } = kcContext;
    const { msgStr } = i18n;

    const [methods, setMethods] = useState<EmailPasswordlessMethods | null>(null);

    const emailSelection = findAuthenticationSelection(auth?.authenticationSelections, "email");
    const emailExecId = emailSelection ? getAuthenticationExecutionId(emailSelection) : undefined;

    useEffect(() => {
        consumeEmailLoginRestartRequest();
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        void fetchEmailPasswordlessMethods(url.loginAction, controller.signal, emailExecId).then(
            result => {
                if (!controller.signal.aborted) {
                    setMethods(result);
                }
            }
        );
        return () => controller.abort();
    }, [url.loginAction, emailExecId]);

    const introMessageKey = getEmailIntroMessageKey(methods);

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
                    <Mail className="size-5" aria-hidden="true" />
                    {msgStr("authEmailHeading")}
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
                <p className="text-sm leading-relaxed text-muted-foreground">{msgStr(introMessageKey)}</p>
                <form
                    id="kc-ep-email-form"
                    action={url.loginAction}
                    method="post"
                    className="flex flex-col gap-4"
                >
                    <Field>
                        <FieldLabel htmlFor="username">{msgStr("authEmailAddressLabel")}</FieldLabel>
                        <Input
                            id="username"
                            name="username"
                            type="email"
                            defaultValue={auth?.attemptedUsername ?? ""}
                            autoComplete="email"
                            autoFocus
                            required
                            placeholder="name@example.com"
                        />
                    </Field>
                    {showRememberMe && (
                        <div className="flex items-center space-x-2">
                            <Checkbox id="rememberMe" name="rememberMe" />
                            <label
                                htmlFor="rememberMe"
                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                                {msgStr("rememberMe")}
                            </label>
                        </div>
                    )}
                    <Button id="kc-login" type="submit" className="w-full">
                        {msgStr("authEmailSend")}
                    </Button>
                </form>
                <PasskeyButton loginAction={url.loginAction} auth={auth} msgStr={msgStr} />
                <SocialLoginSection social={social} msgStr={msgStr} />
            </TemplateContent>
        </Template>
    );
}
