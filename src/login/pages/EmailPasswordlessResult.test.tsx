import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import userEvent from "@testing-library/user-event";
import EmailPasswordlessResult from "./EmailPasswordlessResult";
import LoginTemplate from "@/login/Template";
import { useI18n } from "@/login/i18n";
import { createKcContextMock } from "@/test/helpers";
import type { KcContext } from "@/login/KcContext";

type ResultContext = Extract<KcContext, { pageId: "email-passwordless-result.ftl" }>;

function ResultHarness({ kcContext }: { kcContext: ResultContext }) {
    const { i18n } = useI18n({ kcContext });
    return (
        <EmailPasswordlessResult
            kcContext={kcContext}
            i18n={i18n}
            doUseDefaultCss={false}
            Template={LoginTemplate}
        />
    );
}

function resultContext(overrides: Record<string, unknown> = {}) {
    return createKcContextMock("email-passwordless-result.ftl", {
        resultSuccess: true,
        sameBrowser: true,
        clientDisplayName: "Example App",
        ...overrides
    }) as ResultContext;
}

async function renderResult(overrides: Record<string, unknown> = {}) {
    const view = render(<ResultHarness kcContext={resultContext(overrides)} />);
    await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
    });
    return view;
}

describe("Email passwordless result page", () => {
    it("renders the success state for the requesting application", async () => {
        const { container } = await renderResult();
        expect(screen.getByText("Sign-in confirmed")).toBeInTheDocument();
        const success = container.querySelector("#ep-result-success");
        expect(success).not.toBeNull();
        expect(screen.getByText(/confirmed for Example App/i)).toBeInTheDocument();
        expect(container.querySelector("#ep-result-error")).toBeNull();
        expect(container.querySelector("form")).toBeNull();
    });

    it("uses the generic success copy when no application name is available", async () => {
        const { container } = await renderResult({ clientDisplayName: "" });
        expect(screen.getByText(/your sign-in has been confirmed/i)).toBeInTheDocument();
        expect(container.querySelector("#ep-result-success")).not.toBeNull();
    });

    it("renders the failure state with a retry hint", async () => {
        const { container } = await renderResult({
            resultSuccess: false,
            clientDisplayName: "Example App"
        });
        expect(screen.getByText("Unable to confirm sign-in")).toBeInTheDocument();
        expect(container.querySelector("#ep-result-error")).not.toBeNull();
        expect(container.querySelector("#ep-result-success")).toBeNull();
        expect(screen.getByText(/start a new sign-in request/i)).toBeInTheDocument();
        expect(screen.queryByText("Example App")).not.toBeInTheDocument();
    });

    it("renders Chinese copy for success and failure", async () => {
        const { unmount } = await renderResult();
        expect(screen.getByText("Sign-in confirmed")).toBeInTheDocument();
        unmount();

        await renderResult({
            resultSuccess: false,
            realm: { internationalizationEnabled: true },
            locale: {
                currentLanguageTag: "zh-CN",
                supported: [
                    { languageTag: "en", label: "English", url: "?kc_locale=en" },
                    { languageTag: "zh-CN", label: "简体中文", url: "?kc_locale=zh-CN" }
                ]
            }
        });
        expect(screen.getByText("无法完成确认")).toBeInTheDocument();
        expect(screen.getByText(/重新发起登录请求/)).toBeInTheDocument();
    });

    it("switches the displayed language locally on the result page without navigating to locale URLs", async () => {
        const user = userEvent.setup();
        await renderResult({
            realm: { internationalizationEnabled: true },
            locale: {
                currentLanguageTag: "en",
                supported: [
                    { languageTag: "en", label: "English", url: "?kc_locale=en" },
                    { languageTag: "zh-CN", label: "简体中文", url: "?kc_locale=zh-CN" }
                ]
            }
        });

        const languageButton = screen.getByRole("button", { name: "Languages" });
        expect(languageButton).toHaveTextContent("EN");

        await user.click(languageButton);
        const chineseOption = await screen.findByRole("menuitem", { name: "简体中文" });
        expect(chineseOption.tagName).toBe("BUTTON");
        expect(chineseOption).not.toHaveAttribute("href");

        await user.click(chineseOption);

        expect(screen.getByText("登录已确认")).toBeInTheDocument();
        expect(screen.getByText(/已确认 Example App 的登录/)).toBeInTheDocument();
        expect(screen.queryByText("Sign-in confirmed")).not.toBeInTheDocument();
        expect(document.documentElement.lang).toBe("zh-CN");
        expect(languageButton).toHaveTextContent("中");
    });

    it("keeps the confirmation language from the POST URL even when the server renders the result in another locale", async () => {
        window.history.replaceState(
            {},
            "",
            "/realms/demo/email-passwordless/confirm?kc_locale=zh-CN"
        );
        try {
            await renderResult({
                realm: { internationalizationEnabled: true },
                locale: {
                    currentLanguageTag: "en",
                    supported: [
                        { languageTag: "en", label: "English", url: "?kc_locale=en" },
                        { languageTag: "zh-CN", label: "简体中文", url: "?kc_locale=zh-CN" }
                    ]
                }
            });
            expect(screen.getByText("登录已确认")).toBeInTheDocument();
            expect(screen.getByText(/已确认 Example App 的登录/)).toBeInTheDocument();
            expect(screen.queryByText("Sign-in confirmed")).not.toBeInTheDocument();
            expect(document.documentElement.lang).toBe("zh-CN");
            expect(screen.getByRole("button", { name: "Languages" })).toHaveTextContent("中");
        } finally {
            window.history.replaceState({}, "", "/");
        }
    });
});
