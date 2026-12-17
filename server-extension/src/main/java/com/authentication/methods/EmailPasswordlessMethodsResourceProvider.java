package com.authentication.methods;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.CacheControl;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.keycloak.models.AuthenticationExecutionModel;
import org.keycloak.models.AuthenticationFlowModel;
import org.keycloak.models.AuthenticatorConfigModel;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.services.resource.RealmResourceProvider;

/**
 * Read-only, unauthenticated, brand-free JSON projection of the enabled
 * email-passwordless authentication methods on the realm browser flow.
 * Exposes only non-secret boolean method flags for each enabled execution so
 * the login theme can adapt its copy without duplicating admin configuration.
 */
public class EmailPasswordlessMethodsResourceProvider implements RealmResourceProvider {

    static final String EMAIL_PASSWORDLESS_AUTHENTICATOR = "email-passwordless-authenticator";
    static final String KEY_ENABLE_EMAIL_OTP = "ep_enable_email_otp";
    static final String KEY_ENABLE_MAGIC_LINK = "ep_enable_magic_link";
    static final String KEY_ENABLE_CONTINUATION = "ep_enable_continuation";

    private final KeycloakSession session;

    public EmailPasswordlessMethodsResourceProvider(KeycloakSession session) {
        this.session = session;
    }

    @Override
    public Object getResource() {
        return this;
    }

    @GET
    @Path("email-passwordless")
    @Produces(MediaType.APPLICATION_JSON)
    public Response getEmailPasswordlessMethods() {
        RealmModel realm = session.getContext().getRealm();
        List<Map<String, Object>> executions = new ArrayList<>();
        if (realm != null) {
            AuthenticationFlowModel browserFlow = realm.getBrowserFlow();
            if (browserFlow != null && browserFlow.getId() != null) {
                collectExecutions(realm, browserFlow.getId(), new HashSet<>(), executions);
            }
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("executions", executions);

        CacheControl cacheControl = new CacheControl();
        cacheControl.setNoStore(true);
        cacheControl.setNoCache(true);
        return Response.ok(body)
                .cacheControl(cacheControl)
                .header("Pragma", "no-cache")
                .build();
    }

    private static void collectExecutions(
            RealmModel realm,
            String flowId,
            Set<String> visitedFlowIds,
            List<Map<String, Object>> executions) {
        if (!visitedFlowIds.add(flowId)) {
            return;
        }
        List<AuthenticationExecutionModel> flowExecutions = realm
                .getAuthenticationExecutionsStream(flowId)
                .toList();
        for (AuthenticationExecutionModel execution : flowExecutions) {
            if (execution == null || execution.isDisabled()) {
                continue;
            }
            if (execution.isAuthenticatorFlow()) {
                if (execution.getFlowId() != null) {
                    collectExecutions(realm, execution.getFlowId(), visitedFlowIds, executions);
                }
                continue;
            }
            if (!EMAIL_PASSWORDLESS_AUTHENTICATOR.equals(execution.getAuthenticator())) {
                continue;
            }
            Map<String, String> config = readAuthenticatorConfig(realm, execution);
            boolean emailOtp = getBoolean(config, KEY_ENABLE_EMAIL_OTP, true);
            boolean magicLink = getBoolean(config, KEY_ENABLE_MAGIC_LINK, false);
            boolean continuation = getBoolean(config, KEY_ENABLE_CONTINUATION, true);
            if (!emailOtp && !magicLink && !continuation) {
                // The plugin rejects this configuration, so it cannot run.
                continue;
            }
            Map<String, Object> entry = new LinkedHashMap<>();
            entry.put("authExecId", execution.getId());
            entry.put("emailOtp", emailOtp);
            entry.put("magicLink", magicLink);
            entry.put("continuation", continuation);
            executions.add(entry);
        }
    }

    private static Map<String, String> readAuthenticatorConfig(
            RealmModel realm, AuthenticationExecutionModel execution) {
        String configId = execution.getAuthenticatorConfig();
        if (configId == null) {
            return Collections.emptyMap();
        }
        AuthenticatorConfigModel configModel = realm.getAuthenticatorConfigById(configId);
        if (configModel == null || configModel.getConfig() == null) {
            return Collections.emptyMap();
        }
        return configModel.getConfig();
    }

    private static boolean getBoolean(Map<String, String> config, String key, boolean defaultValue) {
        String value = config.get(key);
        if (value == null || value.isBlank()) {
            return defaultValue;
        }
        return Boolean.parseBoolean(value.trim());
    }

    @Override
    public void close() {
        // Nothing to release.
    }
}
