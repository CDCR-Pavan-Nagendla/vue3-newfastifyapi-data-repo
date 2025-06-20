import { logLevels, logger as mainLogger } from '@/logger';
import Keycloak, { type KeycloakConfig } from 'keycloak-js';
// import { useAppStore } from '@/stores/app';
// import useOnlineStatus from '@/composables/useOnlineStatus';
import { useOnline } from '@vueuse/core';
const logger = mainLogger.getSubLogger({ name: 'security:keycloakService.ts' });
// const app = useAppStore();

// https://blog.devgenius.io/security-in-vuejs-3-0-with-authentication-and-authorization-by-keycloak-part-1-ae884889fa0d
// https://blog.devgenius.io/security-in-vuejs-3-0-with-authentication-and-authorization-by-keycloak-part-2-b660e709450f
// https://www.keycloak.org/docs/latest/securing_apps/index.html#_javascript_adapter
// https://huongdanjava.com/configure-web-origin-in-keycloak.html - this article is for CORS error. Don't set web origins to a * , set it to the actual URL for your app
// https://www.keycloak.org/docs/latest/server_admin/index.html#default_identity_provider
// https://www.keycloak.org/docs-api/18.0/rest-api/#_overview
// const keycloakConfig = {
//   url: 'http://localhost/auth/', // window.location + '/myapp/auth
//   realm: 'vimo',
//   clientId: 'vimo-web-ui',
// };

// const keycloakInstance = new Keycloak(keycloakConfig);
// const keycloakInstance = new Keycloak();
let keycloakInstance: Keycloak | null = null;
let intervalID: NodeJS.Timeout;

interface CallbackOneParam<T1 = void, T2 = void> {
  (param1: T1): T2;
}
/**
 * Initializes Keycloak instance and calls the provided callback function if successfully authenticated.
 *
 * @param onAuthenticatedCallback called when login succeeds
 * @param onFailedAuthenticatedCallback called when login fails
 */
const Login = (
  keycloakConfig: string | KeycloakConfig | undefined,
  onAuthenticatedCallback: CallbackOneParam,
  onFailedAuthenticatedCallback: CallbackOneParam
): void => {
  keycloakInstance = new Keycloak(keycloakConfig);
  keycloakInstance
    // .init({ onLoad: 'login-required', enableLogging: mainLogger.settings.minLevel > logLevels.TRACE ? false : true })
    .init({
      onLoad: 'login-required',
      enableLogging: mainLogger.settings.minLevel > logLevels.TRACE ? false : true,
      checkLoginIframe: false,
    })
    .then(function (authenticated) {
      if (authenticated && keycloakInstance) {
        logger.trace('ID token', keycloakInstance?.idTokenParsed);
        logger.trace('Access token', keycloakInstance?.tokenParsed);

        const online = useOnline();
        intervalID = setInterval(() => {
          if (online.value) {
            // @ts-expect-error I know
            keycloakInstance
              .updateToken(70)
              .then((refreshed) => {
                if (refreshed) {
                  logger.info('Keycloak token refreshed ');
                  logger.trace('Access token', keycloakInstance?.tokenParsed);
                } else {
                  logger.trace(
                    'Keycloak token not refreshed, valid for ' +
                      Math.round(
                        (keycloakInstance?.tokenParsed?.exp || 0) +
                          (keycloakInstance?.timeSkew || 0) -
                          new Date().getTime() / 1000
                      ) +
                      ' seconds'
                  );
                }
              })
              .catch((e) => {
                logger.warn('Failed to refresh keycloak token.  Reloading page... error:', e);
                window.location.reload();
              });
          }
        }, 8000);
        if (onAuthenticatedCallback) {
          onAuthenticatedCallback();
        }
      } else {
        logger.warn('keycloak login failed');
        if (onFailedAuthenticatedCallback) {
          onFailedAuthenticatedCallback();
        }
      }
    })
    .catch((e) => {
      logger.warn('login failed with error', e);
      if (onFailedAuthenticatedCallback) {
        onFailedAuthenticatedCallback();
      }
    });
};

/**
 * Gets the keycloak access token if one exists
 * @returns keycloak access token or undefined
 */
const Token = (): string | undefined => keycloakInstance?.token;

/**
 * Log out of keycloak
 * @param onLogout Called after keycloak instance logs out
 */
const LogOut = (onLogout: CallbackOneParam): void => {
  if (intervalID) {
    logger.trace('clearing keycloak timer');
    clearInterval(intervalID);
    // @ts-expect-error unassignable to undefined
    intervalID = undefined;
  }
  console.log('keycloakInstance', keycloakInstance);
  // @ts-expect-error I know
  keycloakInstance.logout().then(() => {
    logger.trace('keycloak logged out');
    if (onLogout) {
      onLogout();
    }
  });
};

const KeyCloakService = {
  CallLogin: Login,
  GetAccesToken: Token,
  CallLogOut: LogOut,
};

export default KeyCloakService;
