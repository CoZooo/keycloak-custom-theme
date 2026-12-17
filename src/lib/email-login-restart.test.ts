import { afterEach, describe, expect, it, vi } from "vitest";
import {
    consumeEmailLoginRestartRequest,
    hasEmailLoginRestartRequest,
    requestEmailLoginRestart
} from "./email-login-restart";

describe("email login restart request", () => {
    afterEach(() => {
        window.sessionStorage.clear();
        vi.restoreAllMocks();
    });

    it("stores a request that can be consumed only once", () => {
        expect(hasEmailLoginRestartRequest()).toBe(false);
        requestEmailLoginRestart();
        expect(hasEmailLoginRestartRequest()).toBe(true);
        expect(consumeEmailLoginRestartRequest()).toBe(true);
        expect(hasEmailLoginRestartRequest()).toBe(false);
        expect(consumeEmailLoginRestartRequest()).toBe(false);
    });

    it("ignores requests that are older than a minute", () => {
        const startedAt = Date.now();
        requestEmailLoginRestart();
        vi.spyOn(Date, "now").mockReturnValue(startedAt + 60_001);
        expect(hasEmailLoginRestartRequest()).toBe(false);
        expect(consumeEmailLoginRestartRequest()).toBe(false);
    });
});
