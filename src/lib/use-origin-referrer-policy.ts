import { useEffect } from "react";

/**
 * The email-passwordless confirm endpoint responds with `Referrer-Policy: no-referrer`.
 * Recent Chromium builds submit forms from such a document with `Origin: null`,
 * which the plugin's same-origin CSRF guard rejects. A document referrer policy of
 * `origin` makes the browser send only the origin (never the URL or token) so the
 * native form POST keeps passing the plugin's existing CSRF validation unchanged.
 */
export function useOriginReferrerPolicy(): void {
    useEffect(() => {
        const existing = document.head.querySelector<HTMLMetaElement>('meta[name="referrer"]');
        if (existing) {
            existing.content = "origin";
            return;
        }
        const meta = document.createElement("meta");
        meta.name = "referrer";
        meta.content = "origin";
        document.head.prepend(meta);
    }, []);
}
