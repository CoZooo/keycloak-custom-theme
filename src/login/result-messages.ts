export type ResultMessageKey =
  | "authResultSuccessTitle"
  | "authResultErrorTitle"
  | "authResultSuccessBody"
  | "authResultSuccessBodyApp"
  | "authResultErrorHint";

export const resultMessages = {
  en: {
    authResultSuccessTitle: "Sign-in confirmed",
    authResultErrorTitle: "Unable to confirm sign-in",
    authResultSuccessBody:
      "Your sign-in has been confirmed. You may return to the original browser tab.",
    authResultSuccessBodyApp:
      "Your sign-in has been confirmed for {0}. You may return to the original browser tab.",
    authResultErrorHint:
      "Please return to the application and start a new sign-in request."
  },
  "zh-CN": {
    authResultSuccessTitle: "登录已确认",
    authResultErrorTitle: "无法完成确认",
    authResultSuccessBody: "你的登录已确认，请返回最初发起登录的浏览器标签页。",
    authResultSuccessBodyApp: "已确认 {0} 的登录，请返回最初发起登录的浏览器标签页。",
    authResultErrorHint: "请返回应用并重新发起登录请求。"
  }
} as const satisfies Record<string, Record<ResultMessageKey, string>>;

export function resolveResultMessage(
  languageTag: string,
  key: ResultMessageKey,
  ...args: string[]
): string {
  const messages = languageTag.trim().toLowerCase().startsWith("zh")
    ? resultMessages["zh-CN"]
    : resultMessages.en;

  return messages[key].replace(/\{(\d+)\}/g, (placeholder, index: string) => {
    return args[Number(index)] ?? placeholder;
  });
}
