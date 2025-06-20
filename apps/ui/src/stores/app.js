/**
 * Pinia Store
 * Tracks app layout state.
 *
 */
import { useRouter } from 'vue-router';
import { computed, ref } from 'vue';
import { useWindowSize } from '@vueuse/core';

export const useAppStore = defineStore('app', () => {
  const router = useRouter();

  //STATE *********************************************************************
  const config = ref({});

  const hostname = ref(window.location.hostname);

  const { width, height } = useWindowSize();

  const user = reactive({
    name: '',
    email: '',
    initials: '?',
    isLoggedIn: false,
  });

  const appRoute = reactive({
    currentLink: '/',
    toLink: '/',
  });
  const screen = reactive({
    width: 0,
    height: 0,
  });

  const appVersion = import.meta.env.VITE_APP_VERSION;

  const loading = ref({
    isLoading: false,
    message: null,
    modal: true,
    position: 'center',
  });

  //GETTERS *******************************************************************
  const hasScreenWidth = computed(() => !!screen.width); // Important: We don't immediately have the screen width and so cannot determine web v mobile view right away

  const screenWidthPixels = computed(() => `${screen.width}px`);

  //ACTIONS *******************************************************************
  function doRoute(newroute) {
    console.log('doRoute | newroute:', newroute);
    router.push(newroute);
  }

  function setConfig(appConfig) {
    config.value = appConfig;
    // featureFlags.operations = ['loc', 'dev', 'test', ].includes(config.value.hostMapping?.id) ? true : false;
  }

  return {
    config,
    setConfig,
    hostname,
    doRoute,
    appRoute,
    screen,
    user,
    screenWidthPixels,
    appVersion,
    hasScreenWidth,
    width,
    height,
    loading,
  };
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useAppStore, import.meta.hot));
}
