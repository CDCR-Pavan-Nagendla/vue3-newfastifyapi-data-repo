import { computed, reactive } from 'vue';
import app from '@/config/myApp.js';
import { useAppStore } from '@/stores/app';

const layoutConfig = reactive({
  preset: 'Nora',
  primary: app.themeColor,
  surface: null,
  darkTheme: false,
  menuMode: 'static',
});

const layoutState = reactive({
  staticMenuDesktopInactive: false,
  overlayMenuActive: false,
  profileSidebarVisible: false,
  configSidebarVisible: false,
  staticMenuMobileActive: false,
  menuHoverActive: false,
  activeMenuItem: null,
});

export function useLayout() {
  const setActiveMenuItem = (item) => {
    layoutState.activeMenuItem = item.value || item;
  };

  const toggleDarkMode = () => {
    if (!document.startViewTransition) {
      executeDarkModeToggle();

      return;
    }

    document.startViewTransition(() => executeDarkModeToggle(event));
  };

  const executeDarkModeToggle = async () => {
    layoutConfig.darkTheme = !layoutConfig.darkTheme;
    document.documentElement.classList.toggle('app-dark');

    const { saveToMongo, userPreferences } = useUserPreferenceStore();
    await saveToMongo(userPreferences._id, { darkTheme: layoutConfig.darkTheme });
  };

  const toggleMenu = async () => {
    const { screen } = useAppStore();
    if (layoutConfig.menuMode === 'overlay') {
      layoutState.overlayMenuActive = !layoutState.overlayMenuActive;
    }

    if (window.innerWidth > screen.isMobileWidth) {
      layoutState.staticMenuDesktopInactive = !layoutState.staticMenuDesktopInactive;

      const { saveToMongo, userPreferences } = useUserPreferenceStore();
      await saveToMongo(userPreferences._id, { leftMenuClosed: layoutState.staticMenuDesktopInactive });
    } else {
      layoutState.staticMenuMobileActive = !layoutState.staticMenuMobileActive;
    }
  };

  const isSidebarActive = computed(() => layoutState.overlayMenuActive || layoutState.staticMenuMobileActive);

  const isDarkTheme = computed(() => layoutConfig.darkTheme);

  const getPrimary = computed(() => layoutConfig.primary);

  const getSurface = computed(() => layoutConfig.surface);

  return {
    layoutConfig,
    layoutState,
    toggleMenu,
    isSidebarActive,
    isDarkTheme,
    getPrimary,
    getSurface,
    setActiveMenuItem,
    toggleDarkMode,
  };
}
