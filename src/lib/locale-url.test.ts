import { describe, expect, it } from "vitest";
import { withLocaleParam } from "./locale-url";

describe("withLocaleParam", () => {
  it("adds kc_locale while preserving the token and other query parameters", () => {
    expect(
      withLocaleParam(
        "/realms/demo/email-passwordless/confirm?token=abc&client_id=app",
        "zh-CN"
      )
    ).toBe(
      "/realms/demo/email-passwordless/confirm?token=abc&client_id=app&kc_locale=zh-CN"
    );
  });

  it("replaces an existing kc_locale value", () => {
    expect(withLocaleParam("/confirm?token=abc&kc_locale=en", "zh-CN")).toBe(
      "/confirm?token=abc&kc_locale=zh-CN"
    );
  });

  it("keeps absolute URLs absolute and leaves empty or hash actions untouched", () => {
    expect(
      withLocaleParam("https://auth.example.test/confirm?token=abc", "zh-CN")
    ).toBe("https://auth.example.test/confirm?token=abc&kc_locale=zh-CN");
    expect(withLocaleParam("#", "zh-CN")).toBe("#");
    expect(withLocaleParam("", "zh-CN")).toBe("");
  });
});
