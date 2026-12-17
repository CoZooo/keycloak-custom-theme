import type { Meta, StoryObj } from "@storybook/react-vite";
import { createKcPageStory } from "../KcPageStory";

const { KcPageStory } = createKcPageStory({ pageId: "email-passwordless-challenge.ftl" });

const meta = {
    title: "login/email-passwordless-challenge.ftl",
    component: KcPageStory
} satisfies Meta<typeof KcPageStory>;

export default meta;

type Story = StoryObj<typeof meta>;

const authenticationSelections = [
    {
        authExecId: "execution-password",
        displayName: "auth-username-password-form-display-name",
        helpText: "auth-username-password-form-help-text",
        authenticationExecution: {
            id: "execution-password",
            authenticator: "auth-username-password-form"
        }
    },
    {
        authExecId: "execution-email-passwordless",
        displayName: "email-passwordless-authenticator-display-name",
        helpText: "email-passwordless-authenticator-help-text",
        authenticationExecution: {
            id: "execution-email-passwordless",
            authenticator: "email-passwordless-authenticator"
        }
    }
];

const baseContext = {
    attemptedEmail: "user@example.com",
    emailOtpEnabled: true,
    magicLinkEnabled: true,
    continuationEnabled: true,
    otpLength: 6,
    otpAutofocus: true,
    otpMaxAttempts: 5,
    otpRemainingAttempts: 4,
    pollingIntervalSeconds: 3,
    expiresInSeconds: 600,
    resendCooldownRemaining: 45,
    resendsRemaining: 2,
    maxResends: 3,
    pollSecret: "demo-poll-token",
    pollingUrl: "#",
    clientDisplayName: "Nextcloud",
    displayOriginalApplication: true,
    auth: { authenticationSelections }
};

export const AllMethods: Story = {
    render: () => <KcPageStory kcContext={baseContext} />
};

export const OtpOnly: Story = {
    render: () => (
        <KcPageStory
            kcContext={{
                ...baseContext,
                emailOtpEnabled: true,
                magicLinkEnabled: false,
                continuationEnabled: false
            }}
        />
    )
};

export const MagicLinkOnly: Story = {
    render: () => (
        <KcPageStory
            kcContext={{
                ...baseContext,
                emailOtpEnabled: false,
                magicLinkEnabled: true,
                continuationEnabled: false,
                auth: {
                    authenticationSelections: [authenticationSelections[1]]
                }
            }}
        />
    )
};

export const ContinuationOnly: Story = {
    render: () => (
        <KcPageStory
            kcContext={{
                ...baseContext,
                emailOtpEnabled: false,
                magicLinkEnabled: false,
                continuationEnabled: true,
                auth: {
                    authenticationSelections: [authenticationSelections[1]]
                }
            }}
        />
    )
};

export const ResendsExhausted: Story = {
    render: () => (
        <KcPageStory
            kcContext={{
                ...baseContext,
                resendCooldownRemaining: 0,
                resendsRemaining: 0
            }}
        />
    )
};

export const WithoutPasskeyOrSocial: Story = {
    render: () => (
        <KcPageStory
            kcContext={{
                ...baseContext,
                emailOtpEnabled: false,
                magicLinkEnabled: false,
                continuationEnabled: true,
                auth: { authenticationSelections: [authenticationSelections[1]] }
            }}
        />
    )
};
