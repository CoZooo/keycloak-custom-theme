import { getKcContextMock } from "@/login/KcPageStory";
import type { KcContext } from "@/login/KcContext";

export function createKcContextMock<PageId extends KcContext["pageId"]>(
    pageId: PageId,
    overrides: Record<string, unknown> = {}
): Extract<KcContext, { pageId: PageId }> {
    return getKcContextMock({
        pageId,
        overrides
    } as Parameters<typeof getKcContextMock>[0]) as Extract<KcContext, { pageId: PageId }>;
}

export type CapturedSubmission = {
    id: string;
    action: string;
    method: string;
    data: Record<string, string>;
};

export function captureSubmissions() {
    const submissions: CapturedSubmission[] = [];
    const handler = (event: Event) => {
        const form = event.target;
        if (!(form instanceof HTMLFormElement)) {
            return;
        }
        event.preventDefault();
        const data: Record<string, string> = {};
        new FormData(form).forEach((value, key) => {
            data[key] = typeof value === "string" ? value : value.name;
        });
        const submitter = event instanceof SubmitEvent ? event.submitter : null;
        if (submitter instanceof HTMLButtonElement && submitter.name) {
            data[submitter.name] = submitter.value;
        }
        submissions.push({
            id: form.id,
            action: form.getAttribute("action") ?? "",
            method: (form.getAttribute("method") ?? "get").toLowerCase(),
            data
        });
    };
    document.addEventListener("submit", handler, true);
    return {
        submissions,
        stop: () => document.removeEventListener("submit", handler, true)
    };
}
