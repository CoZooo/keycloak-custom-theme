import type { Meta, StoryObj } from "@storybook/react-vite";
import { createKcPageStory } from "../KcPageStory";

const { KcPageStory } = createKcPageStory({ pageId: "email-passwordless-result.ftl" });

const meta = {
    title: "login/email-passwordless-result.ftl",
    component: KcPageStory
} satisfies Meta<typeof KcPageStory>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Success: Story = {
    render: () => (
        <KcPageStory
            kcContext={{
                resultSuccess: true,
                sameBrowser: true,
                clientDisplayName: "Nextcloud"
            }}
        />
    )
};

export const Failure: Story = {
    render: () => (
        <KcPageStory
            kcContext={{
                resultSuccess: false,
                sameBrowser: false,
                message: {
                    type: "error",
                    summary: "The confirmation link is invalid or has expired."
                }
            }}
        />
    )
};
