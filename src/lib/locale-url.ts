export function withLocaleParam(action: string, languageTag: string): string {
  if (!action || action === "#") return action;

  try {
    const hasProtocol = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(action);
    const isProtocolRelative = action.startsWith("//");
    const url = new URL(action, window.location.href);
    url.searchParams.set("kc_locale", languageTag);
    return hasProtocol || isProtocolRelative
      ? url.toString()
      : `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return action;
  }
}
