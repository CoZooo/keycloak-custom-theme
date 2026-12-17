/* eslint-disable @typescript-eslint/no-empty-object-type */
import type { ExtendKcContext } from "keycloakify/login";
import type { KcEnvName, ThemeName } from "../kc.gen";

export type AuthenticationSelectionItem = {
    authExecId?: string;
    displayName?: string;
    helpText?: string;
    iconCssClass?: string;
    authenticationExecution?: {
        id?: string;
        authenticator?: string;
        authenticatorConfig?: string;
        requirement?: string;
    };
};

export type AuthenticationSelectionsExtension = {
    auth?: {
        authenticationSelections?: AuthenticationSelectionItem[];
    };
};

export type SocialProvidersExtension = {
    social?: {
        displayInfo?: boolean;
        providers: {
            alias: string;
            displayName: string;
            loginUrl: string;
            providerId: string;
            iconClasses: string;
        }[];
    };
};

export type KcContextExtension = {
    themeName: ThemeName;
    properties: Record<KcEnvName, string> & {};
    // NOTE: Here you can declare more properties to extend the KcContext
    // See: https://docs.keycloakify.dev/faq-and-help/some-values-you-need-are-missing-from-in-kccontext
};

export type KcContextExtensionPerPage = {
    "login.ftl": AuthenticationSelectionsExtension;
    "email-passwordless-email.ftl": {
        showRememberMe?: boolean;
    } & AuthenticationSelectionsExtension &
        SocialProvidersExtension;
    "email-passwordless-challenge.ftl": {
        emailOtpEnabled?: boolean;
        magicLinkEnabled?: boolean;
        continuationEnabled?: boolean;
        unifiedMode?: boolean;
        attemptedEmail?: string;
        challengeId?: string;
        pollSecret?: string;
        pollingUrl?: string;
        pollingIntervalSeconds?: number;
        expiresInSeconds?: number;
        resendCooldownSeconds?: number;
        resendCooldownRemaining?: number;
        resendsRemaining?: number;
        maxResends?: number;
        otpLength?: number;
        otpAutofocus?: boolean;
        otpMaxAttempts?: number;
        otpRemainingAttempts?: number;
        allowLoginOnAnotherDevice?: boolean;
        clientDisplayName?: string;
        displayOriginalApplication?: boolean;
    } & AuthenticationSelectionsExtension &
        SocialProvidersExtension;
    "email-passwordless-confirm.ftl": {
        rawToken?: string;
        csrfToken?: string;
        clientDisplayName?: string;
        displayOriginalApplication?: boolean;
        requestedAtIso?: string;
        deviceSummary?: string;
        sameBrowser?: boolean;
        canMagicLink?: boolean;
        canContinuation?: boolean;
        unifiedMode?: boolean;
        pkceCrossDeviceAdvisory?: boolean;
        userSwitchCurrentUsername?: string;
        targetUserLabel?: string;
        realmDisplayName?: string;
    };
    "email-passwordless-result.ftl": {
        resultSuccess?: boolean;
        sameBrowser?: boolean;
        clientDisplayName?: string;
        rawToken?: string;
    };
};

export type KcContext = ExtendKcContext<KcContextExtension, KcContextExtensionPerPage>;
