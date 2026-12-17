import { useRef } from "react";
import { LockKeyhole, Mail } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AuthenticationSelectionItem } from "@/login/KcContext";
import type { I18n } from "@/login/i18n";
import {
    findAuthenticationSelection,
    getAuthenticationExecutionId,
    type AuthenticationMethod
} from "@/lib/authentication-selections";

export type TabAuthenticationMethod = Extract<AuthenticationMethod, "password" | "email">;

type AuthenticationTabsProps = {
    current: TabAuthenticationMethod;
    loginAction: string;
    auth: { authenticationSelections?: AuthenticationSelectionItem[] } | undefined;
    msgStr: I18n["msgStr"];
    className?: string;
};

export function AuthenticationTabs({
    current,
    loginAction,
    auth,
    msgStr,
    className
}: AuthenticationTabsProps) {
    const selections = auth?.authenticationSelections;
    const passwordExecutionId = getAuthenticationExecutionId(
        findAuthenticationSelection(selections, "password")
    );
    const emailExecutionId = getAuthenticationExecutionId(
        findAuthenticationSelection(selections, "email")
    );

    const passwordAvailable = current === "password" || passwordExecutionId !== undefined;
    const emailAvailable = current === "email" || emailExecutionId !== undefined;

    const formRefs = useRef<Record<TabAuthenticationMethod, HTMLFormElement | null>>({
        password: null,
        email: null
    });

    if (!passwordAvailable || !emailAvailable) {
        return null;
    }

    const tabs: {
        method: TabAuthenticationMethod;
        label: string;
        icon: React.ReactNode;
        executionId: string | undefined;
    }[] = [
        {
            method: "password",
            label: msgStr("authTabPassword"),
            icon: <LockKeyhole className="size-4" aria-hidden="true" />,
            executionId: passwordExecutionId
        },
        {
            method: "email",
            label: msgStr("authTabEmail"),
            icon: <Mail className="size-4" aria-hidden="true" />,
            executionId: emailExecutionId
        }
    ];

    const activateTab = (method: TabAuthenticationMethod) => {
        if (method === current) {
            return;
        }
        const form = formRefs.current[method];
        if (!form) {
            return;
        }
        if (typeof form.requestSubmit === "function") {
            form.requestSubmit();
        } else {
            form.submit();
        }
    };

    return (
        <div
            role="tablist"
            aria-label={msgStr("authMethodSwitcherAria")}
            className={cn(
                "auth-view-tabs relative grid w-full grid-cols-2 rounded-xl p-1",
                className
            )}
        >
            <span
                aria-hidden="true"
                className="auth-tabs-surface pointer-events-none absolute inset-0 rounded-xl border border-border/60 bg-muted/60 backdrop-blur-sm"
            />
            <span
                aria-hidden="true"
                className={cn(
                    "auth-view-tab-indicator pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-background shadow-sm ring-1 ring-border/50 transition-transform duration-300 ease-out",
                    current === "email" ? "translate-x-full" : "translate-x-0"
                )}
            />
            {tabs.map(({ method, label, icon, executionId }) => {
                const isActive = method === current;
                const buttonClassName = cn(
                    "relative z-10 flex h-9 w-full min-w-0 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors duration-200 outline-none",
                    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    isActive
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                );
                const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
                    if (
                        event.key === "ArrowLeft" ||
                        event.key === "ArrowRight" ||
                        event.key === "Home" ||
                        event.key === "End"
                    ) {
                        event.preventDefault();
                        const target: TabAuthenticationMethod =
                            event.key === "Home"
                                ? "password"
                                : event.key === "End"
                                  ? "email"
                                  : method === "password"
                                    ? "email"
                                    : "password";
                        if (target !== current) {
                            activateTab(target);
                        }
                    }
                };

                if (isActive) {
                    return (
                        <button
                            key={method}
                            id={`auth-tab-${method}`}
                            type="button"
                            role="tab"
                            aria-selected="true"
                            tabIndex={0}
                            className={buttonClassName}
                            onKeyDown={onKeyDown}
                        >
                            {icon}
                            <span className="truncate">{label}</span>
                        </button>
                    );
                }

                if (!executionId) {
                    return (
                        <button
                            key={method}
                            id={`auth-tab-${method}`}
                            type="button"
                            role="tab"
                            aria-selected="false"
                            aria-disabled="true"
                            disabled
                            tabIndex={-1}
                            className={cn(buttonClassName, "cursor-not-allowed opacity-50")}
                        >
                            {icon}
                            <span className="truncate">{label}</span>
                        </button>
                    );
                }

                return (
                    <form
                        key={method}
                        id={`auth-tab-form-${method}`}
                        ref={node => {
                            formRefs.current[method] = node;
                        }}
                        action={loginAction}
                        method="post"
                        className="relative z-10 flex"
                    >
                        <input type="hidden" name="authenticationExecution" value={executionId} />
                        <button
                            id={`auth-tab-${method}`}
                            type="submit"
                            role="tab"
                            aria-selected="false"
                            tabIndex={-1}
                            className={buttonClassName}
                            onKeyDown={onKeyDown}
                        >
                            {icon}
                            <span className="truncate">{label}</span>
                        </button>
                    </form>
                );
            })}
        </div>
    );
}
