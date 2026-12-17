package com.authentication.methods;

import org.keycloak.Config;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.KeycloakSessionFactory;
import org.keycloak.services.resource.RealmResourceProvider;
import org.keycloak.services.resource.RealmResourceProviderFactory;

public class EmailPasswordlessMethodsResourceProviderFactory implements RealmResourceProviderFactory {

    public static final String PROVIDER_ID = "auth-methods";

    @Override
    public String getId() {
        return PROVIDER_ID;
    }

    @Override
    public RealmResourceProvider create(KeycloakSession session) {
        return new EmailPasswordlessMethodsResourceProvider(session);
    }

    @Override
    public void init(Config.Scope config) {
        // No configuration.
    }

    @Override
    public void postInit(KeycloakSessionFactory factory) {
        // No post-initialization.
    }

    @Override
    public void close() {
        // Nothing to release.
    }
}
