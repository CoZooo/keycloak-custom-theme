/* eslint-disable @typescript-eslint/no-unused-vars */
import { i18nBuilder } from "keycloakify/login";
import type { ThemeName } from "../kc.gen";

/** @see: https://docs.keycloakify.dev/features/i18n */


const { useI18n, ofTypeI18n } = i18nBuilder
    .withThemeName<ThemeName>()
    .withCustomTranslations({
    en: {
            authMethodSwitcherAria: "Choose sign-in method",
            authTabPassword: "Password",
            authTabEmail: "Email sign-in",
            authEmailHeading: "Sign in with email",
            authEmailIntroAll:
                "Enter your email address to receive a verification code and secure sign-in links.",
            authEmailIntroOtpOnly: "Enter your email address to receive a verification code.",
            authEmailIntroMagicOnly: "Enter your email address to receive a secure sign-in link.",
            authEmailIntroContinuationOnly:
                "Enter your email address to receive a secure sign-in link and confirm the sign-in from that link.",
            authEmailIntroOtpAndMagic:
                "Enter your email address to receive a verification code and a secure sign-in link.",
            authEmailIntroOtpAndContinuation:
                "Enter your email address to receive a verification code and a secure sign-in link you can confirm from another device.",
            authEmailIntroMagicAndContinuation:
                "Enter your email address to receive a secure sign-in link.",
            authEmailIntroGeneric:
                "Enter your email address to receive a verification code and secure sign-in links.",
            authEmailAddressLabel: "Email address",
            authEmailSend: "Send verification email",
            authOrContinueWith: "Or continue with",
            authPasskeyButton: "Sign in with a passkey",
            authCheckEmailTitle: "Check your email",
            authCheckEmailDesc:
                "If an eligible account matches {0}, we sent a verification email.",
            authRequestingApp: "Application: {0}",
            authOtpLabel: "Verification code",
            authOtpVerify: "Verify code",
            authOtpInstructions: "Enter the verification code from your email.",
            authExpiresIn: "Expires in {0}",
            authMagicLinkTitle: "Magic Link sent",
            authMagicLinkInstructions:
                "Open the email and click the sign-in link to authenticate on that browser or device.",
            authMagicLinkCombinedHint:
                "Enter the verification code above, or open the email and use the secure link to sign in or confirm this browser.",
            authContinuationWaiting: "Waiting for sign-in confirmation from your email…",
            authContinuationHint:
                "Open the email on any device and confirm the sign-in request. Do not close this browser tab.",
            authContinuationHintWithOtp:
                "Enter the verification code above, or open the email and choose to confirm this browser or sign in on that device.",
            authContinuationRedirecting: "Confirmation received, completing sign-in…",
            authCompletedElsewhere:
                "Sign-in was completed on another device. Please restart sign-in if you still need to authenticate here.",
            authSessionExpired:
                "This sign-in session has expired or is no longer valid. Please restart sign-in.",
            authChallengeLocked:
                "Too many incorrect verification attempts. Please restart the sign-in process.",
            authResend: "Resend email",
            authResendIn: "Resend email in {0}s",
            authResendLimitReached: "Resend limit reached",
            authConfirmTitle: "Confirm sign-in request",
            authConfirmApp: "Application",
            authConfirmAccount: "Account",
            authConfirmTime: "Requested at",
            authConfirmDevice: "Initiating device",
            authConfirmMethod: "Session match",
            authSameBrowser: "Same browser session",
            authDifferentDevice: "Different device or browser",
            authConfirmSecurityNotice: "Only confirm if you initiated this sign-in request.",
            authConfirmOriginalDevice: "Confirm original device login",
            authConfirmThisDevice: "Sign in on this device",
            authUserSwitchWarning:
                "You are currently signed in as {0} on this device. Signing in as {1} here will sign out the previous session.",
            authPkceAdvisory:
                "This application uses PKCE security verification. Signing in directly on a different device may require starting again from the application.",
            authResultSuccessTitle: "Sign-in confirmed",
            authResultErrorTitle: "Unable to confirm sign-in",
            authResultSuccessBody:
                "Your sign-in has been confirmed. You may return to the original browser tab.",
            authResultSuccessBodyApp:
                "Your sign-in has been confirmed for {0}. You may return to the original browser tab.",
            authResultErrorHint:
                "Please return to the application and start a new sign-in request.",
            authBackToSignIn: "Back to sign in"
        },
        "zh-CN": {
            authMethodSwitcherAria: "选择登录方式",
            authTabPassword: "密码登录",
            authTabEmail: "邮件登录",
            authEmailHeading: "使用邮件登录",
            authEmailIntroAll: "输入你的邮箱地址，获取验证码和安全登录链接。",
            authEmailIntroOtpOnly: "输入你的邮箱地址，获取验证码。",
            authEmailIntroMagicOnly: "输入你的邮箱地址，获取安全登录链接。",
            authEmailIntroContinuationOnly: "输入你的邮箱地址，获取安全登录链接，并通过链接确认本次登录。",
            authEmailIntroOtpAndMagic: "输入你的邮箱地址，获取验证码和安全登录链接。",
            authEmailIntroOtpAndContinuation: "输入你的邮箱地址，获取验证码和安全登录链接，链接可在其他设备上确认登录。",
            authEmailIntroMagicAndContinuation: "输入你的邮箱地址，获取安全登录链接。",
            authEmailIntroGeneric: "输入你的邮箱地址，获取验证码和安全登录链接。",
            authEmailAddressLabel: "邮箱地址",
            authEmailSend: "发送验证邮件",
            authOrContinueWith: "或使用以下方式登录",
            authPasskeyButton: "使用通行密钥登录",
            authCheckEmailTitle: "请查收你的邮件",
            authCheckEmailDesc: "如果存在与 {0} 关联且可用的账户，我们已发送验证邮件。",
            authRequestingApp: "请求应用：{0}",
            authOtpLabel: "验证码",
            authOtpVerify: "验证并登录",
            authOtpInstructions: "请输入邮件中的验证码。",
            authExpiresIn: "剩余有效期：{0}",
            authMagicLinkTitle: "登录链接已发送",
            authMagicLinkInstructions: "请打开邮件并点击登录链接，在打开链接的浏览器或设备上完成登录。",
            authMagicLinkCombinedHint: "请在上方输入验证码，或打开邮件使用安全链接登录，或确认当前浏览器登录。",
            authContinuationWaiting: "正在等待你通过邮件确认登录…",
            authContinuationHint: "请在任意设备上打开邮件并确认此次登录请求，请勿关闭当前浏览器标签页。",
            authContinuationHintWithOtp: "请在上方输入验证码，或打开邮件选择确认当前浏览器登录，或在该设备上登录。",
            authContinuationRedirecting: "已收到确认，正在完成登录…",
            authCompletedElsewhere: "本次登录已在其他设备上完成。如果你仍需在此设备登录，请重新发起登录流程。",
            authSessionExpired: "本次登录会话已过期或不再有效，请重新发起登录流程。",
            authChallengeLocked: "验证错误次数过多，请重新发起登录流程。",
            authResend: "重新发送邮件",
            authResendIn: "{0} 秒后可重新发送邮件",
            authResendLimitReached: "已达到重新发送次数上限",
            authConfirmTitle: "确认登录请求",
            authConfirmApp: "请求应用",
            authConfirmAccount: "登录账户",
            authConfirmTime: "请求时间",
            authConfirmDevice: "发起设备",
            authConfirmMethod: "会话设备匹配",
            authSameBrowser: "与发起登录为同一浏览器",
            authDifferentDevice: "不同设备或浏览器",
            authConfirmSecurityNotice: "请仅在确认是你本人发起此次登录请求时进行确认。",
            authConfirmOriginalDevice: "确认原设备登录",
            authConfirmThisDevice: "在此设备上登录",
            authUserSwitchWarning: "你当前已在此设备上以 {0} 登录。如果在此处改用 {1} 登录，将退出之前的会话。",
            authPkceAdvisory: "该应用启用了 PKCE 安全校验。直接在其他设备上登录时，可能需要从应用重新发起登录流程。",
            authResultSuccessTitle: "登录已确认",
            authResultErrorTitle: "无法完成确认",
            authResultSuccessBody: "你的登录已确认，请返回最初发起登录的浏览器标签页。",
            authResultSuccessBodyApp: "已确认 {0} 的登录，请返回最初发起登录的浏览器标签页。",
            authResultErrorHint: "请返回应用并重新发起登录请求。",
            authBackToSignIn: "返回登录"
    }
})
    .build();

type I18n = typeof ofTypeI18n;

export { useI18n, type I18n };
