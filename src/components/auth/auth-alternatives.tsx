import { Fingerprint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldSeparator } from "@/components/ui";
import {
    SocialProviderButton,
    SocialProviderButtonGroup
} from "@/components/overrides/social-provider-button";
import { cn } from "@/lib/utils";
import type { I18n } from "@/login/i18n";
import {
    findAuthenticationSelection,
    getAuthenticationExecutionId
} from "@/lib/authentication-selections";
import type { AuthenticationSelectionItem, SocialProvidersExtension } from "@/login/KcContext";

type SocialProviders = NonNullable<SocialProvidersExtension["social"]>["providers"];

export function PasskeyButton(props: {
    loginAction: string;
    auth: { authenticationSelections?: AuthenticationSelectionItem[] } | undefined;
    msgStr: I18n["msgStr"];
    className?: string;
}) {
    const { loginAction, auth, msgStr, className } = props;
    const selection = findAuthenticationSelection(auth?.authenticationSelections, "passkey");
    const executionId = getAuthenticationExecutionId(selection);
    if (!executionId) {
        return null;
    }
    return (
        <form action={loginAction} method="post" className={cn("w-full", className)}>
            <input type="hidden" name="authenticationExecution" value={executionId} />
            <Button type="submit" variant="outline" className="w-full gap-2">
                <Fingerprint className="size-4" aria-hidden="true" />
                {msgStr("authPasskeyButton")}
            </Button>
        </form>
    );
}

export function SocialLoginSection(props: {
    social: { providers: SocialProviders } | undefined;
    msgStr: I18n["msgStr"];
    className?: string;
}) {
    const { social, msgStr, className } = props;
    const providers = social?.providers ?? [];
    if (providers.length === 0) {
        return null;
    }
    return (
        <div className={cn("flex flex-col gap-4", className)}>
            <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
                {msgStr("authOrContinueWith")}
            </FieldSeparator>
            <div id="kc-social-providers" className="w-full">
                <SocialProviderButtonGroup
                    className={cn(
                        "grid gap-3 grid-cols-1",
                        providers.length > 1 && "md:grid-cols-2"
                    )}
                >
                    {providers.map(p => (
                        <SocialProviderButton
                            key={p.alias}
                            alias={p.alias}
                            displayName={p.displayName}
                            loginUrl={p.loginUrl}
                            id={`social-${p.alias}`}
                        />
                    ))}
                </SocialProviderButtonGroup>
            </div>
        </div>
    );
}
