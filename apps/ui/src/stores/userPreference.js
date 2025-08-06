import { apiFetch } from '@/fetchClient';
import { defineStore } from 'pinia';

export const useUserPreferenceStore = defineStore('userPreference', () => {
  const defaultPref = {
    // Mobile Prefs
    mobile: {
      darkTheme: false, // dark mode off by default
    },
    // Desktop Prefs
    desktop: {
      darkTheme: false, // dark mode off by default
      leftMenuClosed: false, // left menu closed by default
    },
  };
  const userPreferences = ref({});
  const { screen } = useAppStore();
  const device = computed(() => (window.innerWidth < screen.isMobileWidth ? 'mobile' : 'desktop'));

  const saveToMongo = async (_id = null, body) => {
    try {
      if (_id) {
        userPreferences.value.preferences[device.value] = {
          ...userPreferences.value.preferences[device.value],
          ...body,
        };
        const result = await apiFetch.post(`/userpreferences/v1/${_id}`, {
          timeout: 60000,
          body: JSON.stringify(userPreferences.value.preferences),
        });
        return result;
      } else {
        const result = await apiFetch.post(`/userpreferences/v1/new`, {
          timeout: 60000,
          body: JSON.stringify({ preferences: defaultPref }),
        });

        return result;
      }
    } catch (error) {
      console.error('user preference api post error:', error);
      // toast.add({
      //   severity: 'warning',
      //   summary: 'Error Syncing Preference',
      //   detail: `Preference could not be saved to the cloud. ${error}`,
      //   life: 3000,
      // });
    }
  };

  const getUserPrefs = async (userKey) => {
    try {
      const result = await apiFetch.get(`/userpreferences/v1`, {
        timeout: 10000,
        query: {
          a: 'findUser',
          filter: JSON.stringify({ userKey: userKey }),
          skip: 0,
          limit: 10,
          sort: JSON.stringify({ userKey: -1 }),
        },
      });
      userPreferences.value = result.data[0];
    } catch (error) {
      console.error('user preference api get error:', error);
      // toast.add({
      //   severity: 'warning',
      //   summary: 'Error Fetching Preference',
      //   detail: `Preference could not be fetched from the cloud. ${error}`,
      //   life: 3000,
      // });
    }
  };

  return {
    defaultPref,
    userPreferences,
    saveToMongo,
    getUserPrefs,
  };
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useUserPreferenceStore, import.meta.hot));
}
