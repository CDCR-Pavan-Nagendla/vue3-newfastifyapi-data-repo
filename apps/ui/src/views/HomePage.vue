<script setup>
import { apiFetch } from '@/fetchClient';

const somsData = ref({});
const { loading } = storeToRefs(useAppStore());
const { keycloakUser } = storeToRefs(useUserInfoStore());
const { getMyInfo } = useUserInfoStore();
const cdcrNumberSearch = ref('');
const sqlData = ref();

async function getMe() {
  await getMyInfo();
}

async function getSomsInfo() {
  try {
    loading.value.message = 'Getting SOMS info...';
    loading.value.isLoading = true;
    const res = await apiFetch.get(`/clientprofile/v1/${cdcrNumberSearch.value.toUpperCase()}`, {
      timeout: 10000,
      cache: 'reload',
      query: { a: 'getSomsInfo' },
    });
    somsData.value = res.data[0];
  } catch (error) {
    loading.value.isLoading = false;
    console.error('Error fetching user info:', error);
  } finally {
    loading.value.isLoading = false;
  }
}

async function getSqlData() {
  try {
    loading.value.message = 'Getting SQL info...';
    loading.value.isLoading = true;
    const cdcrNumber = 'BS0664';
    const res = await apiFetch.get(`/mssqlexample/v1/${cdcrNumber.toUpperCase()}`, {
      timeout: 10000,
      cache: 'reload',
      query: { a: 'getSqlData' },
    });
    console.log('SQL Data', res[0]);
    sqlData.value = res[0];
  } catch (error) {
    loading.value.isLoading = false;
    console.error('Error fetching user info:', error);
  } finally {
    loading.value.isLoading = false;
  }
}
</script>

<template>
  <div class="pb-4">
    <div class="font-semibold text-xl mb-4">Welcome Home</div>
    <p>Use this page to start from scratch and place your custom content.</p>
  </div>
  <Fluid>
    <div class="flex flex-col md:flex-row gap-8">
      <div class="md:w-1/2">
        <div class="card flex flex-col gap-4">
          <div class="font-semibold text-xl">Get Keycloak Data Example</div>
          <Button label="Get Me" raised @click="getMe()" />
          <div class="flex flex-col gap-2">
            <label for="name">Name</label>
            <InputText id="name" v-model="keycloakUser.name" type="text" disabled />
          </div>
          <div class="flex flex-col gap-2">
            <label for="email">Email</label>
            <InputText id="email" v-model="keycloakUser.email" type="text" disabled />
          </div>
          <div class="flex flex-col gap-2">
            <label for="username">Username</label>
            <InputText id="username" v-model="keycloakUser.username" type="text" disabled />
          </div>
        </div>
      </div>
      <div class="md:w-1/2">
        <div class="card flex flex-col gap-4">
          <div class="font-semibold text-xl">Roles</div>
          <div class="grid grid-cols-12">
            <div v-for="item in keycloakUser?.roles" :key="item" class="col-span-12">
              {{ item }}
            </div>
          </div>
        </div>
      </div>
    </div>
    <Divider></Divider>
    <div class="flex flex-col md:flex-row gap-8">
      <div class="md:w-1/2">
        <div class="card flex flex-col gap-4">
          <div class="font-semibold text-xl">Getting SOMS Data Example</div>
          <div class="flex flex-col gap-2">
            <label for="cdcrNumberSearch">CDCR Number</label>
            <InputText id="cdcrNumberSearch" v-model="cdcrNumberSearch" type="text" />
          </div>
          <Button label="Get SOMS Data" raised @click="getSomsInfo()" />
          <div class="flex flex-col gap-2">
            <label for="pid">PID</label>
            <InputText id="pid" v-model="somsData.pid" type="text" />
          </div>
          <div class="flex flex-col gap-2">
            <label for="cdcrNumber">CDCR Number</label>
            <InputText id="cdcrNumber" v-model="somsData.cdcrNumber" type="text" />
          </div>
          <div class="flex flex-col gap-2">
            <label for="firstName">First Name</label>
            <InputText id="firstName" v-model="somsData.firstName" type="text" />
          </div>
          <div class="flex flex-col gap-2">
            <label for="middleName">Middle Name</label>
            <InputText id="middleName" v-model="somsData.middleName" type="text" />
          </div>
          <div class="flex flex-col gap-2">
            <label for="lastName">Last Name</label>
            <InputText id="lastName" v-model="somsData.lastName" type="text" />
          </div>
        </div>
      </div>
      <div class="md:w-1/2">
        <div class="card flex flex-col gap-4">
          <div class="font-semibold text-xl">Get MS SQL Data Example</div>
          <Button label="Get SQL Data" raised @click="getSqlData()" />
          <div>{{ sqlData }}</div>
        </div>
      </div>
    </div>
  </Fluid>
</template>
