<script setup>
import { apiFetch } from '@/fetchClient';
import { onMounted } from 'vue';
import { ref } from 'vue';

const somsData = ref({});
const { loading } = storeToRefs(useAppStore());
const { keycloakUser } = storeToRefs(useUserInfoStore());
const { getMyInfo } = useUserInfoStore();
const cdcrNumberSearch = ref('');
const sqlData = ref();
const sqlDataClient = ref();
const selectedUser = ref(null);

const handleUserSelect = (event) => {
  const user = event.value;
  getClientList(user.UserID);
};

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

async function getPatsUsers() {
  try {
    loading.value.message = 'Getting SQL info...';
    loading.value.isLoading = true;
    const StaffID = 1;
    const res = await apiFetch.get(`/patsusers/v1/${StaffID}`, {
      timeout: 10000,
      cache: 'reload',
      query: { a: 'getPatsUsers' },
    });
    console.log('SQL Data', res);
    sqlData.value = res?.data;
  } catch (error) {
    loading.value.isLoading = false;
    console.error('Error fetching user info:', error);
  } finally {
    loading.value.isLoading = false;
  }
}

async function getAppointments() {
  try {
    loading.value.message = 'Getting SQL info...';
    loading.value.isLoading = true;
    const StaffID = 1;
    const res = await apiFetch.get(`/appointments/v1/${StaffID}`, {
      timeout: 10000,
      cache: 'reload',
      query: { a: 'getAppointments' },
    });
    console.log('SQL Data', res);
    sqlData.value = res?.data;
  } catch (error) {
    loading.value.isLoading = false;
    console.error('Error fetching user info:', error);
  } finally {
    loading.value.isLoading = false;
  }
}

// async function getSqlData() {
//   try {
//     loading.value.message = 'Getting SQL info...';
//     loading.value.isLoading = true;
//     const cdcrNumber = 'AA2351';
//     const res = await apiFetch.get(`/assignments/v1/${cdcrNumber}`, {
//       timeout: 10000,
//       cache: 'reload',
//       query: { a: 'getPatsUsers' },
//     });
//     console.log('SQL Data', res);
//     sqlData.value = res?.data;
//   } catch (error) {
//     loading.value.isLoading = false;
//     console.error('Error fetching user info:', error);
//   } finally {
//     loading.value.isLoading = false;
//   }
// }

async function getClientAssign() {
  try {
    loading.value.message = 'Getting SQL info...';
    loading.value.isLoading = true;
    const cdcrNumber = 'AU2444';
    const res = await apiFetch.get(`/assignments/v1/${cdcrNumber}`, {
      timeout: 10000,
      cache: 'reload',
      query: { a: 'getSqlData' },
    });
    // const StaffID = 1467;
    // const res = await apiFetch.get(`/clientlist/v1/${userID}`, {
    //   timeout: 10000,
    //   cache: 'reload',
    //   query: { a: 'getSqlData' },
    // });
    console.log('SQL Data', res);
    sqlDataClient.value = res?.data;
  } catch (error) {
    loading.value.isLoading = false;
    console.error('Error fetching user info:', error);
  } finally {
    loading.value.isLoading = false;
  }
}

async function getClientList(userID) {
  try {
    loading.value.message = 'Getting SQL info...';
    loading.value.isLoading = true;
    const res = await apiFetch.get(`/clientlist/v1/${userID}`, {
      timeout: 10000,
      cache: 'reload',
      query: { a: 'getSqlData' },
    });
    console.log('SQL Data', res);
    sqlDataClient.value = res?.data;
  } catch (error) {
    loading.value.isLoading = false;
    console.error('Error fetching user info:', error);
  } finally {
    loading.value.isLoading = false;
  }
}

onMounted(() => {
  // getSqlData();
  getPatsUsers();
});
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
          <!-- <div>{{ sqlData }}</div> -->
        </div>

        <div class="card flex flex-col gap-4">
          <div class="font-semibold text-xl">Get Appointments</div>
          <Button label="Get Users" raised @click="getAppointments()" />

          <!-- <div>{{ sqlData }}</div> -->
        </div>
      </div>
    </div>
    <Divider></Divider>
    <div class="flex flex-col md:flex-row gap-8">
      <div class="container">
        <div class="row">
          <Select
            v-model="selectedUser"
            :options="sqlData"
            optionLabel="UserName"
            placeholder="Select a user"
            class="w-50 md:w-14rem selectable"
            @change="handleUserSelect">
          </Select>
        </div>
        <div class="card" scrollable>
          <DataTable :value="sqlDataClient" class="p-datatable-sm">
            <Column field="CDCRNUm" header="#CDCR" style="min-width: 100px" frozen class="font-bold"></Column>
            <Column field="FirstName" header="Client Name" style="min-width: 100px"></Column>
            <Column field="PID" header="PID" style="min-width: 100px"></Column>
            <Column field="DOB" header="DOB" style="min-width: 100px"></Column>
            <Column field="soms.paroleunitname" header="Parole Unit" style="min-width: 100px"></Column>

            <Column
              field="LastAttendedAppointmentDate"
              header="Last Attended Appointment"
              style="min-width: 100px"></Column>
            <Column field="NextAppointmentDate" header="Next Appointment" style="min-width: 100px"></Column>
            <Column field="LastCaseNoteDate" header="Last Note" style="min-width: 100px"></Column>
          </DataTable>
        </div>
      </div>
    </div>
    <Divider></Divider>
    <div class="flex flex-col md:flex-row gap-8">
      <div class="md:w-1/2">
        <div class="card flex flex-col gap-4">
          <div class="font-semibold text-xl">Get Client assignments</div>
          <Button label="Get Assignments" raised @click="getClientAssign()" />
        </div>
      </div>
    </div>
  </Fluid>
</template>
<style>
.row {
  width: 100%;
}
.selectable {
  width: 25% !important;
}
</style>
