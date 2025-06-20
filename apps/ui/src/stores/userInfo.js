/**
 * Pinia Store
 * Loads users.
 *
 */
import { apiFetch } from '@/fetchClient/index';
// import { setStatusCodeError } from '@/util/httpStatusErrorHandling';

export const useUserInfoStore = defineStore('userInfo', () => {
  //STATE *********************************************************************
  const keycloakUser = ref({
    name: '',
    email: '',
    initials: '',
    username: '',
    roles: [],
    isLoggedIn: false,
  });

  const user = ref({});

  const { loading } = storeToRefs(useAppStore());

  //ACTIONS *******************************************************************
  async function getMyInfo() {
    try {
      loading.value.message = 'Getting user info...';
      loading.value.isLoading = true;
      const response = await apiFetch.get('/me/v1', {
        timeout: 10000,
        cache: 'reload',
        query: { a: 'getMyInfo' },
      });

      if (response?.error) {
        console.log('error getting my info', response.error);
        // setStatusCodeError({
        //   statusCode: response?.statusCode || 999,
        //   serviceLabel: 'User Info',
        //   errorMessage: response.error,
        // });
      } else {
        keycloakUser.value = response;
        return response;
      }
    } catch (e) {
      console.log('error getting my info', e);
      loading.value.isLoading = false;
      loading.value.message = null;
    } finally {
      loading.value.isLoading = false;
      loading.value.message = null;
    }
  }

  function clearUserInfo() {
    user.value = {};
    keycloakUser.value = {};
    keycloakUser.value.isLoggedIn = false;
    keycloakUser.value.roles = [];
  }

  return {
    keycloakUser,
    user,
    getMyInfo,
    clearUserInfo,
  };
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useUserInfoStore, import.meta.hot));
}
