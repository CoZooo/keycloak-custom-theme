# Keycloak Custom Theme

A responsive Keycloak login theme built with React, TypeScript, Tailwind CSS and [Keycloakify](https://keycloakify.dev).

## Features

- Password sign-in and email verification tabs backed by Keycloak authentication executions
- Email OTP, magic link and cross-device confirmation pages compatible with the email-passwordless plugin
- Passkey button and dynamic identity-provider buttons
- View transitions between authentication steps, with reduced-motion support
- English and Simplified Chinese translations
- Adaptive login layout: short pages scale to fit, long pages scroll at normal text size with hidden scrollbars

## Development

Requirements: Node.js 20+, pnpm 8.15+, JDK 17+ and Maven.

```bash
pnpm install
pnpm dev
pnpm storybook
pnpm test
```

## Build

```bash
pnpm run build-keycloak-theme
```

Keycloakify writes the theme JARs to `dist_keycloak/`.

## Deploy

Copy the matching theme JAR to `/opt/keycloak/providers/` (for Keycloak 26 use the `all-other-versions` JAR), keep the email-passwordless plugin JAR in the same directory, then rebuild and restart Keycloak:

```bash
kc.sh build
kc.sh start
```

The theme name is derived from the package name (`keycloak-custom-theme`).

## License

Apache License 2.0. See [LICENSE](./LICENSE).
