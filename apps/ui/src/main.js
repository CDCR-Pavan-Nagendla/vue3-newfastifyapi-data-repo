import { createApp } from 'vue';
import App from './App.vue';
import Nora from '@primeuix/themes/nora';
import PrimeVue from 'primevue/config';
import ConfirmationService from 'primevue/confirmationservice';
import ToastService from 'primevue/toastservice';
import { initializeRouter } from '@/router/index.js';
import { createPinia, storeToRefs } from 'pinia';
import useAppStoreReady from '@/composables/useAppStoreReady';
import '@/assets/styles.scss';
import { useAppStore } from './stores/app';
import KeyCloakService from '@/security/keycloakService';
import { apiFetch } from '@/fetchClient';
import { useUserInfoStore } from './stores/userInfo';
import { useUserPreferenceStore } from './stores/userPreference';
import { useLayout } from '@/layout/composables/layout';

// let keycloakInstance;

const loadConfig = async () => {
  const response = await fetch('/config/config.json');
  if (!response?.ok) {
    throw new Error(`Failed to fetch config: ${response?.status} ${response?.statusText}`);
  }
  try {
    const config = await response.json();
    return config;
  } catch (error) {
    console.error(error);
    throw new Error('Failed to parse response as json');
  }
};

const renderApp = async () => {
  const app = createApp(App);
  const pinia = createPinia();

  app.use(PrimeVue, {
    theme: {
      preset: Nora,
      options: {
        darkModeSelector: '.app-dark',
      },
    },
  });
  app.use(ToastService);
  app.use(ConfirmationService);
  app.use(pinia);
  pinia.use(async ({ store }) => {
    store.router = await markRaw(initializeRouter());
  });
  // app.use(initializeRouter());
  const { appStoreReady } = useAppStoreReady();

  // Make Keycloak instance globally available
  // app.config.globalProperties.$keycloak = keycloakInstance;

  watch(
    app && appStoreReady,
    async (ready) => {
      if (ready) {
        // Copy config to App Store
        const config = useAppStore();
        const appConfig = await loadConfig();
        await config.setConfig(appConfig);

        const { getMyInfo } = useUserInfoStore();
        const { saveToMongo, getUserPrefs } = useUserPreferenceStore();
        const userRec = await getMyInfo();
        const { keycloakUser, user } = storeToRefs(useUserInfoStore());
        keycloakUser.value.isLoggedIn = true;
        const userMongoRec = await apiFetch.get(`/users/v1`, {
          timeout: 10000,
          cache: 'reload',
          query: {
            a: 'findUser',
            filter: JSON.stringify({ userName: userRec.username }),
            skip: 0,
            limit: 10,
            sort: JSON.stringify({ displayName: -1 }),
          },
        });

        if (userRec.username) {
          console.log('User is logged in');
          if (!userMongoRec.data.length) {
            const res = await apiFetch.post(`/users/v1/new`, {
              timeout: 10000,
              body: JSON.stringify(userRec),
            });
            const rec = await apiFetch.get(`/users/v1`, {
              timeout: 10000,
              cache: 'reload',
              query: {
                a: 'findUser',
                filter: JSON.stringify({ userName: userRec.username }),
                skip: 0,
                limit: 10,
                sort: JSON.stringify({ displayName: -1 }),
              },
            });
            user.value = rec.data[0];
            console.log('user added', res);
          } else {
            const res = await apiFetch.post(`/users/v1/${userMongoRec.data[0]._id}`, {
              timeout: 10000,
              body: JSON.stringify({
                lastLogin: new Date(),
              }),
            });
            user.value = userMongoRec.data[0];
            console.log('user updated', res);
          }
        } else {
          console.warn('User is not logged in');
        }

        // Load user preferences
        await getUserPrefs(userRec.username);
        const { userPreferences } = storeToRefs(useUserPreferenceStore());

        // Save default prefs if none exist
        if (!userPreferences.value) {
          await saveToMongo();
        } else {
          // Set user screen prefs
          const { screen } = storeToRefs(useAppStore());
          const { layoutConfig, layoutState } = useLayout();
          layoutState.staticMenuDesktopInactive = screen.value.isMobile
            ? userPreferences.value.preferences?.mobile?.leftMenuClosed
            : userPreferences.value.preferences?.desktop?.leftMenuClosed;
          layoutConfig.darkTheme = screen.value.isMobile
            ? userPreferences.value.preferences?.mobile?.darkTheme
            : userPreferences.value.preferences?.desktop?.darkTheme;

          if (layoutConfig.darkTheme) document.documentElement.classList.toggle('app-dark');
        }

        pinia.use(async ({ store }) => {
          store.router = await markRaw(initializeRouter());
        });
        app.use(initializeRouter());
        app.mount('#app');
      }
    },
    { immediate: true }
  );
};

const failedLogin = () => {
  console.warn('Login Failed');
  // window.location.reload(); // TODO: This can go into an endless redirect loop.  What should we show / do on failed login?
};

loadConfig()
  .then((config) => {
    KeyCloakService.CallLogin(config.auth, renderApp, failedLogin);
  })
  .catch((err) => {
    console.error(err);
    // document.getElementById('app')!.innerText = 'Do or do not, there is no try';
  });
