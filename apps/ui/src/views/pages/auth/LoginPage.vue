<script setup>
import { useToast } from 'primevue/usetoast';
import KeyCloakService from '@/security/keycloakService';
import { storeToRefs } from 'pinia';
import { apiFetch } from '@/fetchClient';

const toast = useToast();
const { config, user } = storeToRefs(useAppStore());
const { doRoute } = useAppStore();
const { getMyInfo } = useUserInfoStore();

function failedLogin() {
  console.warn('User is not authenticated');
  toast.add({ severity: 'error', summary: 'Error', detail: 'User is not authenticated', life: 3000 });
}

async function getMe() {
  try {
    const res = await getMyInfo();
    user.value.isLoggedIn = true;
    return res;
  } catch (error) {
    console.error('Error fetching user info:', error);
  }
}

const renderApp = async () => {
  try {
    const userRec = await getMe();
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
    console.log(userRec);
    if (userRec.username) {
      console.log('User is logged in');
      if (!userMongoRec.data.length) {
        const res = await apiFetch.post(`/users/v1/new`, {
          timeout: 10000,
          body: JSON.stringify(userRec),
        });
        console.log('user added', res);
      } else {
        const res = await apiFetch.post(`/users/v1/${userMongoRec.data[0]._id}`, {
          timeout: 10000,
          body: JSON.stringify({
            lastLogin: new Date(),
          }),
        });
        console.log('user updated', res);
      }
    } else {
      console.warn('User is not logged in');
    }
  } catch (err) {
    console.log(err);
  } finally {
    doRoute('/');
  }
};

async function keycloakLogin() {
  console.log('Keycloak login');
  if (!config.value) {
    config.value = await loadConfig();
  }
  console.log('Config:', config.value);
  await KeyCloakService.CallLogin(config.value.auth, renderApp, failedLogin);
}
</script>

<template>
  <!-- <FloatingConfigurator /> -->
  <Toast position="top-center" />
  <div
    class="bg-surface-50 dark:bg-surface-950 flex items-center justify-center min-h-screen min-w-[100vw] overflow-hidden">
    <div class="flex flex-col items-center justify-center">
      <div
        style="
          border-radius: 56px;
          padding: 0.3rem;
          background: var(--primary-color);
          /* background: linear-gradient(180deg, var(--primary-color) 10%, rgba(33, 150, 243, 0) 30%); */
        ">
        <div class="w-full bg-surface-0 dark:bg-surface-900 py-20 px-8 sm:px-20" style="border-radius: 53px">
          <div class="text-center mb-8 flex flex-col items-center">
            <img src="/logo.svg" alt="logo" width="100" />
            <div class="text-surface-900 dark:text-surface-0 text-3xl font-medium pt-2 mb-4">Welcome to App Name</div>
            <span class="text-muted-color font-medium">Sign in to continue</span>
          </div>

          <div>
            <Button label="Sign In" class="w-full" @click="keycloakLogin()"></Button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pi-eye {
  transform: scale(1.6);
  margin-right: 1rem;
}

.pi-eye-slash {
  transform: scale(1.6);
  margin-right: 1rem;
}
</style>
