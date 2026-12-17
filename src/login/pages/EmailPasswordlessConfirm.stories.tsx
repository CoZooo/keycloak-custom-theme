import type { Meta, StoryObj } from "@storybook/react-vite";
import { createKcPageStory } from "../KcPageStory";

const { KcPageStory } = createKcPageStory({ pageId: "email-passwordless-confirm.ftl" });

const meta = {
    title: "login/email-passwordless-confirm.ftl",
    component: KcPageStory
} satisfies Meta<typeof KcPageStory>;

export default meta;

type Story = StoryObj<typeof meta>;

const baseContext = {
    rawToken: "demo-token",
    csrfToken: "demo-csrf-token",
    clientDisplayName: "Nextcloud",
    displayOriginalApplication: true,
    requestedAtIso: "2026-01-02T10:15:00Z",
    deviceSummary: "Chrome on macOS",
    sameBrowser: true,
    canMagicLink: true,
    canContinuation: true,
    targetUserLabel: "user@example.com"
};

export const Default: Story = {
    render: () => <KcPageStory kcContext={baseContext} />
};

export const OtherDevice: Story = {
    render: () => (
        <KcPageStory
            kcContext={{
                ...baseContext,
                sameBrowser: false,
                canContinuation: true,
                canMagicLink: true
            }}
        />
    )
};

export const MagicLinkOnly: Story = {
    render: () => (
        <KcPageStory
            kcContext={{
                ...baseContext,
                canContinuation: false,
                canMagicLink: true
            }}
        />
    )
};

export const ContinuationOnly: Story = {
    render: () => (
        <KcPageStory
            kcContext={{
                ...baseContext,
                canContinuation: true,
                canMagicLink: false
            }}
        />
    )
};

export const WithWarnings: Story = {
    render: () => (
        <KcPageStory
            kcContext={{
                ...baseContext,
                userSwitchCurrentUsername: "previous@example.com",
                pkceCrossDeviceAdvisory: true
            }}
        />
    )
};
