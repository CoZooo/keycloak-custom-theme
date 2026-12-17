import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as ts from "typescript";
import { resultMessages } from "./result-messages";

function readCustomTranslations() {
    const sourcePath = resolve(process.cwd(), "src/login/i18n.ts");
    const sourceText = readFileSync(sourcePath, "utf8");
    const sourceFile = ts.createSourceFile(sourcePath, sourceText, ts.ScriptTarget.Latest, true);
    let literalText: string | undefined;
    const visit = (node: ts.Node) => {
        if (
            ts.isCallExpression(node) &&
            ts.isPropertyAccessExpression(node.expression) &&
            node.expression.name.text === "withCustomTranslations"
        ) {
            literalText = node.arguments[0].getText(sourceFile);
        }
        ts.forEachChild(node, visit);
    };
    visit(sourceFile);
    if (!literalText) throw new Error("withCustomTranslations literal was not found in i18n.ts");
    return new Function(`return (${literalText});`)() as {
        en: Record<string, string>;
        "zh-CN": Record<string, string>;
    };
}

const placeholdersOf = (value: string) => [...value.matchAll(/\{(\d+)\}/g)].map(m => m[1]).sort();

describe("login theme translations", () => {
    const customTranslations = readCustomTranslations();
    const en = customTranslations.en;
    const zh = customTranslations["zh-CN"];

    it("defines every custom message in both English and Simplified Chinese", () => {
        expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
        expect(Object.keys(en).length).toBeGreaterThan(30);
        for (const key of Object.keys(en)) {
            expect(en[key].trim(), `en.${key}`).not.toBe("");
            expect(zh[key].trim(), `zh-CN.${key}`).not.toBe("");
        }
    });

    it("keeps placeholder indexes aligned across languages", () => {
        for (const key of Object.keys(en)) {
            expect(placeholdersOf(zh[key]), `placeholders of ${key}`).toEqual(placeholdersOf(en[key]));
        }
    });

    it("provides the required tab and passkey labels", () => {
        expect(en.authTabPassword).toBe("Password");
        expect(en.authTabEmail).toBe("Email sign-in");
        expect(zh.authTabPassword).toBe("密码登录");
        expect(zh.authTabEmail).toBe("邮件登录");
        expect(en.authPasskeyButton).toBe("Sign in with a passkey");
        expect(zh.authPasskeyButton).toBe("使用通行密钥登录");
        expect(en.authEmailIntroAll).toBe(
            "Enter your email address to receive a verification code and secure sign-in links."
        );
        expect(zh.authEmailIntroAll).toBe("输入你的邮箱地址，获取验证码和安全登录链接。");
    });

    it("keeps the client-side result messages in sync with the theme translations", () => {
        for (const languageTag of ["en", "zh-CN"] as const) {
            for (const [key, value] of Object.entries(resultMessages[languageTag])) {
                expect(customTranslations[languageTag][key], `${languageTag}.${key}`).toBe(value);
            }
        }
    });
});
