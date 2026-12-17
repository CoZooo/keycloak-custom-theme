import type { Meta, StoryObj } from "@storybook/react-vite";
import { createKcPageStory } from "../KcPageStory";

const { KcPageStory } = createKcPageStory({ pageId: "login.ftl" });

const meta = {
  title: "login/login.ftl",
  component: KcPageStory
} satisfies Meta<typeof KcPageStory>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => <KcPageStory />
};

export const WithBackButton: Story = {
  render: () => (
    <KcPageStory
      kcContext={{
        client: {
          // @ts-expect-error - baseUrl is not defined in on context type
          baseUrl: "https://example.com"}
      }}
    />
  )
};

export const WithInvalidCredential: Story = {
  render: () => (
    <KcPageStory
      kcContext={{
        login: {
          username: "johndoe"
        },
        messagesPerField: {
          // NOTE: The other functions of messagesPerField are derived from get() and
          // existsError() so they are the only ones that need to mock.
          existsError: (fieldName: string, ...otherFieldNames: string[]) => {
            const fieldNames = [fieldName, ...otherFieldNames];
            return fieldNames.includes("username") || fieldNames.includes("password");
          },
          get: (fieldName: string) => {
            if (fieldName === "username" || fieldName === "password") {
              return "Invalid username or password.";
            }
            return "";
          }
        }
      }}
    />
  )
};

export const WithoutRegistration: Story = {
  render: () => (
    <KcPageStory
      kcContext={{
        realm: { registrationAllowed: false }
      }}
    />
  )
};

export const WithoutRememberMe: Story = {
  render: () => (
    <KcPageStory
      kcContext={{
        realm: { rememberMe: false }
      }}
    />
  )
};

export const WithoutPasswordReset: Story = {
  render: () => (
    <KcPageStory
      kcContext={{
        realm: { resetPasswordAllowed: false }
      }}
    />
  )
};

export const WithEmailAsUsername: Story = {
  render: () => (
    <KcPageStory
      kcContext={{
        realm: { loginWithEmailAllowed: false }
      }}
    />
  )
};

export const WithPresetUsername: Story = {
  render: () => (
    <KcPageStory
      kcContext={{
        login: { username: "max.mustermann@mail.com" }
      }}
    />
  )
};

export const WithImmutablePresetUsername: Story = {
  render: () => (
    <KcPageStory
      kcContext={{
        auth: {
          attemptedUsername: "max.mustermann@mail.com",
          showUsername: true
        },
        usernameHidden: true,
        message: {
          type: "info",
          summary: "Please re-authenticate to continue"
        }
      }}
    />
  )
};

export const WithSocialProviders: Story = {
  render: () => (
    <KcPageStory
      kcContext={{
        social: {
          displayInfo: true,
          providers: [
            {
              loginUrl: "google",
              alias: "google",
              providerId: "google",
              displayName: "Google",
              iconClasses: "fa fa-google"
            },
            {
              loginUrl: "microsoft",
              alias: "microsoft",
              providerId: "microsoft",
              displayName: "Microsoft",
              iconClasses: "fa fa-windows"
            },
            {
              loginUrl: "facebook",
              alias: "facebook",
              providerId: "facebook",
              displayName: "Facebook",
              iconClasses: "fa fa-facebook"
            },
            {
              loginUrl: "instagram",
              alias: "instagram",
              providerId: "instagram",
              displayName: "Instagram",
              iconClasses: "fa fa-instagram"
            },
            {
              loginUrl: "twitter",
              alias: "twitter",
              providerId: "twitter",
              displayName: "Twitter",
              iconClasses: "fa fa-twitter"
            },
            {
              loginUrl: "linkedin",
              alias: "linkedin",
              providerId: "linkedin",
              displayName: "LinkedIn",
              iconClasses: "fa fa-linkedin"
            },
            {
              loginUrl: "stackoverflow",
              alias: "stackoverflow",
              providerId: "stackoverflow",
              displayName: "Stackoverflow",
              iconClasses: "fa fa-stack-overflow"
            },
            {
              loginUrl: "github",
              alias: "github",
              providerId: "github",
              displayName: "Github",
              iconClasses: "fa fa-github"
            },
            {
              loginUrl: "gitlab",
              alias: "gitlab",
              providerId: "gitlab",
              displayName: "Gitlab",
              iconClasses: "fa fa-gitlab"
            },
            {
              loginUrl: "bitbucket",
              alias: "bitbucket",
              providerId: "bitbucket",
              displayName: "Bitbucket",
              iconClasses: "fa fa-bitbucket"
            },
            {
              loginUrl: "paypal",
              alias: "paypal",
              providerId: "paypal",
              displayName: "PayPal",
              iconClasses: "fa fa-paypal"
            },
            {
              loginUrl: "openshift",
              alias: "openshift",
              providerId: "openshift",
              displayName: "OpenShift",
              iconClasses: "fa fa-cloud"
            }
          ]
        }
      }}
    />
  )
};

export const WithoutPasswordField: Story = {
  render: () => (
    <KcPageStory
      kcContext={{
        realm: { password: false }
      }}
    />
  )
};

export const WithErrorMessage: Story = {
  render: () => (
    <KcPageStory
      kcContext={{
        message: {
          summary: "The time allotted for the connection has elapsed.<br/>The login process will restart from the beginning.",
          type: "error"
        }
      }}
    />
  )
};

export const WithOneSocialProvider: Story = {
  render: args => (
    <KcPageStory
      {...args}
      kcContext={{
        social: {
          displayInfo: true,
          providers: [
            {
              loginUrl: "google",
              alias: "google",
              providerId: "google",
              displayName: "Google",
              iconClasses: "fa fa-google"
            }
          ]
        }
      }}
    />
  )
};

export const WithTwoSocialProviders: Story = {
  render: args => (
    <KcPageStory
      {...args}
      kcContext={{
        social: {
          displayInfo: true,
          providers: [
            {
              loginUrl: "google",
              alias: "google",
              providerId: "google",
              displayName: "Google",
              iconClasses: "fa fa-google"
            },
            {
              loginUrl: "microsoft",
              alias: "microsoft",
              providerId: "microsoft",
              displayName: "Microsoft",
              iconClasses: "fa fa-windows"
            }
          ]
        }
      }}
    />
  )
};
export const WithNoSocialProviders: Story = {
  render: args => (
    <KcPageStory
      {...args}
      kcContext={{
        social: {
          displayInfo: true,
          providers: []
        }
      }}
    />
  )
};
export const WithMoreThanTwoSocialProviders: Story = {
  render: args => (
    <KcPageStory
      {...args}
      kcContext={{
        social: {
          displayInfo: true,
          providers: [
            {
              loginUrl: "google",
              alias: "google",
              providerId: "google",
              displayName: "Google",
              iconClasses: "fa fa-google"
            },
            {
              loginUrl: "microsoft",
              alias: "microsoft",
              providerId: "microsoft",
              displayName: "Microsoft",
              iconClasses: "fa fa-windows"
            },
            {
              loginUrl: "facebook",
              alias: "facebook",
              providerId: "facebook",
              displayName: "Facebook",
              iconClasses: "fa fa-facebook"
            },
            {
              loginUrl: "twitter",
              alias: "twitter",
              providerId: "twitter",
              displayName: "Twitter",
              iconClasses: "fa fa-twitter"
            }
          ]
        }
      }}
    />
  )
};

export const WithQQAndWeChatProviders: Story = {
  render: () => (
    <KcPageStory
      kcContext={{
        social: {
          displayInfo: true,
          providers: [
            {
              loginUrl: "#google",
              alias: "google",
              providerId: "google",
              displayName: "Google",
              iconClasses: "fa fa-google"
            },
            {
              loginUrl: "#qq",
              alias: "qq",
              providerId: "qq",
              displayName: "QQ",
              iconClasses: "fa fa-qq"
            },
            {
              loginUrl: "#github",
              alias: "github",
              providerId: "github",
              displayName: "GitHub",
              iconClasses: "fa fa-github"
            },
            {
              loginUrl: "#wechat",
              alias: "wechat",
              providerId: "wechat",
              displayName: "微信",
              iconClasses: "fa fa-wechat"
            },
            {
              loginUrl: "#microsoft",
              alias: "microsoft",
              providerId: "microsoft",
              displayName: "Microsoft",
              iconClasses: "fa fa-windows"
            },
            {
              loginUrl: "#paypal",
              alias: "paypal",
              providerId: "paypal",
              displayName: "PayPal Enterprise Single Sign-On",
              iconClasses: "fa fa-paypal"
            }
          ]
        }
      }}
    />
  )
};
export const WithSocialProvidersAndWithoutRememberMe: Story = {
  render: args => (
    <KcPageStory
      {...args}
      kcContext={{
        social: {
          displayInfo: true,
          providers: [
            {
              loginUrl: "google",
              alias: "google",
              providerId: "google",
              displayName: "Google",
              iconClasses: "fa fa-google"
            }
          ]
        },
        realm: { rememberMe: false }
      }}
    />
  )
};

/**
 * WithAuthPassKey:
 * - Purpose: Test usage of Sign In With Pass Key integration
 * - Scenario: Simulates a scenario where the `Sign In with Passkey` button is rendered below `Sign In` button.
 * - Key Aspect: Ensure that it is displayed correctly.
 */
export const WithAuthPassKey: Story = {
  render: args => (
    <KcPageStory
      {...args}
      kcContext={{
        url: {
          loginAction: "/mock-login-action"
        },
        enableWebAuthnConditionalUI: true
      }}
    />
  )
};

export const WithAuthenticationSwitcher: Story = {
  render: () => (
    <KcPageStory
      kcContext={{
        auth: {
          authenticationSelections: [
            {
              authExecId: "execution-password",
              displayName: "auth-username-password-form-display-name",
              helpText: "auth-username-password-form-help-text",
              authenticationExecution: {
                id: "execution-password",
                authenticator: "auth-username-password-form"
              }
            },
            {
              authExecId: "execution-email-passwordless",
              displayName: "email-passwordless-authenticator-display-name",
              helpText: "email-passwordless-authenticator-help-text",
              authenticationExecution: {
                id: "execution-email-passwordless",
                authenticator: "email-passwordless-authenticator"
              }
            },
            {
              authExecId: "execution-passkey",
              displayName: "webauthn-authenticator-passwordless-display-name",
              helpText: "webauthn-authenticator-passwordless-help-text",
              authenticationExecution: {
                id: "execution-passkey",
                authenticator: "webauthn-authenticator-passwordless"
              }
            }
          ]
        },
        social: {
          providers: [
            {
              alias: "google",
              displayName: "Google",
              loginUrl: "#",
              providerId: "google",
              iconClasses: "fa fa-google"
            },
            {
              alias: "github",
              displayName: "GitHub",
              loginUrl: "#",
              providerId: "github",
              iconClasses: "fa fa-github"
            },
            {
              alias: "microsoft",
              displayName: "Microsoft",
              loginUrl: "#",
              providerId: "microsoft",
              iconClasses: "fa fa-microsoft"
            }
          ]
        }
      }}
    />
  )
};
