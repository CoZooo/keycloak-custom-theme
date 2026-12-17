import type { Meta, StoryObj } from "@storybook/react-vite";
import { createKcPageStory } from "../KcPageStory";

const { KcPageStory } = createKcPageStory({ pageId: "email-passwordless-email.ftl" });

const meta = {
    title: "login/email-passwordless-email.ftl",
    component: KcPageStory
} satisfies Meta<typeof KcPageStory>;

export default meta;

type Story = StoryObj<typeof meta>;

const authenticationSelections = [
    {
        authExecId: "execution-password",
        displayName: "auth-username-password-form-display-name",
        helpText: "auth-username-password-form-help-text",
        iconCssClass: "fa fa-password",
        authenticationExecution: {
            id: "execution-password",
            authenticator: "auth-username-password-form"
        }
    },
    {
        authExecId: "execution-email-passwordless",
        displayName: "email-passwordless-authenticator-display-name",
        helpText: "email-passwordless-authenticator-help-text",
        iconCssClass: "fa fa-envelope",
        authenticationExecution: {
            id: "execution-email-passwordless",
            authenticator: "email-passwordless-authenticator"
        }
    }
];

const social = {
    providers: [
        {
            alias: "google",
            displayName: "Google",
            loginUrl: "#",
            providerId: "google",
            iconClasses: "fa fa-google"
        },
        {
            alias: "github",
            displayName: "GitHub",
            loginUrl: "#",
            providerId: "github",
            iconClasses: "fa fa-github"
        },
        {
            alias: "microsoft",
            displayName: "Microsoft",
            loginUrl: "#",
            providerId: "microsoft",
            iconClasses: "fa fa-microsoft"
        }
    ]
};

export const Default: Story = {
    render: () => (
        <KcPageStory
            kcContext={{
                showRememberMe: true,
                auth: { authenticationSelections },
                social
            }}
        />
    )
};

export const WithoutRememberMe: Story = {
    render: () => (
        <KcPageStory
            kcContext={{
                showRememberMe: false,
                auth: { authenticationSelections: [authenticationSelections[1]] },
                social
            }}
        />
    )
};

export const WithAttemptedEmail: Story = {
    render: () => (
        <KcPageStory
            kcContext={{
                showRememberMe: true,
                auth: {
                    attemptedUsername: "user@example.com",
                    authenticationSelections
                },
                social
            }}
        />
    )
};
