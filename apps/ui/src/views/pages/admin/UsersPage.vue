<script setup>
import { apiFetch } from '@/fetchClient';
import { useToast } from 'primevue/usetoast';
import myApp from '@/config/myApp.js';
import UserMetricsWidget from '../../../components/admin/users/UserMetricsWidget.vue';

const users = ref([]);
const totalRecords = ref(0);
const metricCounts = ref([]);
const counts = ref([]);
const userStatus = ref({ _id: 'all', label: 'All' }); // Default to 'all' for user status filter
const toast = useToast();
const dt = ref();
const userEditDialog = ref(false);
const deleteUserDialog = ref(false);
const user = ref({});
const patchRec = ref({});
const selectedUsers = ref();
const nameSearch = ref('');
const submitted = ref(false);
const statuses = ref([
  { label: 'New', value: 'new' },
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
]);
const userRoleOptions = computed(() => {
  return myApp.userRoles
    .filter((role) => role.active)
    .map((role) => ({
      label: role.label,
      value: role.code,
    }));
});

// Default pagination state
const page = ref(0);
const rows = ref(10);

// Default sort order
const sortField = ref('displayName');
const sortOrder = ref(1); // 1 for ascending, -1 for descending

// Get paginated list of users
async function getUsers({ page = 0, rows = 10, filter = null }) {
  counts.value = []; // Reset counts for new query
  const query = {
    a: 'getUsers',
    skip: page * rows,
    limit: rows,
    filter: JSON.stringify(filter),
    sort: JSON.stringify({ [sortField.value]: sortOrder.value }),
  };
  if (filter) {
    query.filter = JSON.stringify(filter);
  }

  try {
    const res = await apiFetch.get(`/users/v1`, {
      timeout: 10000,
      cache: 'reload',
      query: query,
    });
    users.value = res.data || res;
    totalRecords.value = res.total || res.length || 0;
    counts.value.push({ label: 'All', _id: 'all' }); // Add "All" option for user status filter
    res.onboardingStatusCounts.forEach((status) => {
      counts.value.push(status);
    });
    metricCounts.value = res.metrics || [];
  } catch (err) {
    console.log(err);
  }
}

// Initial load
getUsers(page.value, rows.value);

function onPage(event) {
  page.value = event.page;
  rows.value = event.rows;
  getUsers({ page: event.page, rows: event.rows });
}

function onSort(event) {
  sortField.value = event.sortField;
  sortOrder.value = event.sortOrder;
  getUsers(page.value, rows.value);
}

const menu = ref(null);
const itemMenu = computed(() => {
  return [
    {
      label: 'Edit',
      icon: 'pi pi-pen-to-square',
      command: () => {
        editUser(user.value);
      },
    },
    {
      label: 'Make Active',
      icon: 'pi pi-check-circle',
      command: async () => {
        patchRec.value.onboardingStatus = { value: 'active', label: 'Active' };
        await saveUser();
      },
    },
    {
      label: 'Make Inactive',
      icon: 'pi pi-user-minus',
      severity: 'red',
      command: async () => {
        patchRec.value.onboardingStatus = { value: 'inactive', label: 'Inactive' };
        await saveUser();
      },
    },
    {
      label: 'Delete User',
      icon: 'pi pi-trash',
      severity: 'red',
      command: async () => {
        confirmDeleteUser(user.value);
      },
    },
  ];
});

function toggleMenu(event, item) {
  user.value = item; // Set the user for menu actions
  menu.value.toggle(event);
}

function hideDialog() {
  userEditDialog.value = false;
  submitted.value = false;
}

async function saveUser() {
  submitted.value = true;

  if (user.value._id) {
    const res = await apiFetch.post(`/users/v1/${user.value._id}`, {
      timeout: 10000,
      body: JSON.stringify({
        ...patchRec.value,
      }),
    });
    if (res.acknowledged) {
      toast.add({ severity: 'success', summary: 'Successful', detail: 'User Updated', life: 3000 });
      await getUsers(page.value, rows.value);
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: 'User was not Updated', life: 3000 });
    }
  } else {
    const res = await apiFetch.post(`/users/v1/new`, {
      timeout: 10000,
      body: JSON.stringify(user.value),
    });
    if (res.acknowledged) {
      toast.add({ severity: 'success', summary: 'Successful', detail: 'User Updated', life: 3000 });
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: 'User was not Updated', life: 3000 });
    }
  }

  userEditDialog.value = false;
  user.value = {};
  patchRec.value = {};
}

function editUser(selectedUser) {
  const origRec = { ...selectedUser };
  user.value = { ...selectedUser };
  userEditDialog.value = true;

  // Watch for changes and compute patchRec when user is edited
  watch(
    user,
    (newVal) => {
      const patch = {};
      for (const key in newVal) {
        if (newVal[key] !== origRec[key]) {
          patch[key] = newVal[key];
        }
      }
      patchRec.value = patch;
    },
    { deep: true, immediate: true }
  );
}

function confirmDeleteUser(selectedUser) {
  user.value = selectedUser;
  deleteUserDialog.value = true;
}

async function deleteUser() {
  const res = await apiFetch.delete(`/users/v1/${user.value._id}`, {
    timeout: 10000,
    body: JSON.stringify({
      ...user.value,
    }),
  });
  if (res.acknowledged) {
    toast.add({ severity: 'success', summary: 'Successful', detail: 'User Deleted', life: 3000 });
    getUsers(page.value, rows.value);
    deleteUserDialog.value = false;
    user.value = {};
  } else {
    toast.add({ severity: 'error', summary: 'Error', detail: 'User was not Deleted', life: 3000 });
  }
}

// function exportCSV() {
//   dt.value.exportCSV();
// }

function getStatusLabel(status) {
  switch (status) {
    case 'new':
      return 'info';

    case 'active':
      return 'success';

    case 'inactive':
      return 'danger';

    default:
      return null;
  }
}

function clearNameSearch() {
  nameSearch.value = '';
  getUsers({ page: page.value, rows: rows.value, filter: null });
}
</script>

<template>
  <div class="grid grid-cols-12 gap-4">
    <UserMetricsWidget :userMetrics="metricCounts" />

    <div class="col-span-12">
      <div class="card">
        <Fieldset legend="Filters" class="mb-4">
          <div class="flex flex-wrap gap-2">
            <SelectButton
              v-model="userStatus"
              :options="counts"
              optionLabel="label"
              class="p-2"
              @click="
                getUsers(
                  userStatus._id === 'all' ? { filter: null } : { filter: { 'onboardingStatus.value': userStatus._id } }
                )
              " />
            <InputGroup class="p-2" style="max-width: 25rem">
              <InputText v-model="nameSearch" placeholder="Search Name..." />
              <InputGroupAddon>
                <Button
                  icon="pi pi-search"
                  severity="primary"
                  variant="text"
                  @click="
                    getUsers({
                      page: page,
                      rows: rows,
                      filter: {
                        displayName: { $regex: nameSearch, $options: 'i' },
                      },
                    })
                  " />
              </InputGroupAddon>
              <InputGroupAddon>
                <Button icon="pi pi-times" severity="secondary" variant="text" @click="clearNameSearch()" />
              </InputGroupAddon>
            </InputGroup>
          </div>
        </Fieldset>

        <DataTable
          ref="dt"
          v-model:selection="selectedUsers"
          :value="users"
          dataKey="_id"
          :lazy="true"
          :sortField="sortField"
          :sortOrder="sortOrder"
          :paginator="true"
          :rows="rows"
          :totalRecords="totalRecords"
          @page="onPage"
          @sort="onSort"
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
          :rowsPerPageOptions="[5, 10, 25]"
          currentPageReportTemplate="Showing {first} - {last} of {totalRecords} users">
          <template #header>
            <div class="flex flex-wrap gap-2 items-center justify-between">
              <h4 class="m-0">Users</h4>
            </div>
          </template>

          <Column field="displayName" header="Name" sortable style="min-width: 16rem"></Column>
          <Column field="email" header="Email" sortable style="min-width: 16rem"></Column>
          <Column field="onboardingStatus" header="Status" sortable style="min-width: 12rem">
            <template #body="slotProps">
              <Tag
                :value="slotProps.data.onboardingStatus.label"
                :severity="getStatusLabel(slotProps.data.onboardingStatus.value)" />
            </template>
          </Column>
          <Column field="roles" header="Roles" sortable style="min-width: 12rem">
            <template #body="slotProps">
              <div v-for="(role, index) in slotProps.data.roles" :key="index">
                <Tag
                  :value="slotProps.data.roles[index].label"
                  class="mr-1"
                  style="margin-bottom: 0.25rem"
                  severity="secondary" />
              </div>
            </template>
          </Column>
          <Column field="lastLogin" header="Last Login" sortable style="min-width: 12rem"></Column>
          <Column :exportable="false" style="min-width: 4rem">
            <template #body="slotProps">
              <Button
                icon="pi pi-ellipsis-h"
                text
                raised
                rounded
                class="mr-2"
                @click="toggleMenu($event, slotProps.data)" />
              <Menu ref="menu" :model="itemMenu" :popup="true">
                <template #item="{ item, props }">
                  <a v-ripple class="flex items-center" v-bind="props.action">
                    <span
                      :class="item.icon"
                      class="p-1"
                      :style="{ color: item.severity ? item.severity : 'inherit' }" />
                    <span class="p-1">{{ item.label }}</span>
                  </a>
                </template>
              </Menu>
            </template>
          </Column>
        </DataTable>
      </div>

      <!-- User Edit Dialog -->
      <Dialog v-model:visible="userEditDialog" :style="{ width: '450px' }" header="User Details" :modal="true">
        <div class="flex flex-col gap-6">
          <div>
            <label for="firstName" class="block font-bold mb-3">First Name</label>
            <InputText id="firstName" v-model.trim="user.firstName" disabled fluid />
          </div>
          <div>
            <label for="lastName" class="block font-bold mb-3">Last Name</label>
            <InputText id="lastName" v-model.trim="user.lastName" disabled fluid />
          </div>
          <div>
            <label for="email" class="block font-bold mb-3">Email</label>
            <InputText id="email" v-model.trim="user.email" disabled fluid />
          </div>
          <div>
            <label for="onboardingStatus" class="block font-bold mb-3">Onboarding Status</label>
            <Select
              id="onboardingStatus"
              v-model="user.onboardingStatus"
              :options="statuses"
              optionLabel="label"
              placeholder="Select a Status"
              fluid></Select>
          </div>
          <div>
            <label for="roles" class="block font-bold mb-3">Roles</label>
            <MultiSelect
              id="roles"
              v-model="user.roles"
              :options="userRoleOptions"
              optionLabel="label"
              placeholder="Select a Role"
              display="chip"
              filter
              fluid></MultiSelect>
          </div>
        </div>

        <template #footer>
          <Button label="Cancel" icon="pi pi-times" text raised @click="hideDialog" />
          <Button label="Save" icon="pi pi-check" raised @click="saveUser" />
        </template>
      </Dialog>

      <!-- User Delete Dialog -->
      <Dialog v-model:visible="deleteUserDialog" :style="{ width: '450px' }" header="Confirm" :modal="true">
        <div class="flex items-center gap-4">
          <i class="pi pi-exclamation-triangle !text-3xl" />
          <span v-if="user"
            >Are you sure you want to delete <b>{{ user.userName }}</b
            >?</span
          >
        </div>
        <template #footer>
          <Button label="No" icon="pi pi-times" text @click="deleteUserDialog = false" />
          <Button label="Yes" icon="pi pi-check" @click="deleteUser" />
        </template>
      </Dialog>
    </div>
  </div>
</template>
