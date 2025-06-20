<script setup>
import { apiFetch } from '@/fetchClient';
import { useToast } from 'primevue/usetoast';
import { ref } from 'vue';

const toast = useToast();
const { user } = storeToRefs(useUserInfoStore());
const helpType = ref(null);
const helpTypes = [
  { label: 'Release Note', value: 'releaseNote', icon: 'IconMdiFileDocumentAlertOutline' },
  { label: 'Document', value: 'document', icon: 'IconMdiFileDocumentOutline' },
  { label: 'Video', value: 'video', icon: 'IconMdiVideoOutline' },
  { label: 'Other', value: 'other', icon: 'IconMdiBookmarkOutline' },
];

function displayTypeLabel(type) {
  const rec = helpTypes.find((t) => t.value === type);
  return rec.label;
}

const helpTypeFilter = computed(() => {
  const filter = {};
  if (helpType.value && helpType.value.length) {
    filter.type = { $in: helpType.value.map((h) => h.value) };
  }
  if (search.value) {
    filter.title = { $regex: search.value, $options: 'i' };
  }

  return filter ? filter : null;
});

const recs = ref([]);
const totalRecords = ref(0);
const dt = ref();
const editDialog = ref(false);
const deleteDialog = ref(false);
const rec = ref({
  active: true,
  title: '',
  url: '',
  description: '',
  type: null,
});
const patchRec = ref({});
const search = ref('');

// Default pagination state
const page = ref(0);
const rows = ref(10);

// Default sort order
const sortField = ref('title');
const sortOrder = ref(1); // 1 for ascending, -1 for descending

// Get paginated list of help records
async function getRecs({ page = 0, rows = 10, filter = null }) {
  const query = {
    a: 'getAdminHelpRecs',
    skip: page * rows,
    limit: rows,
    filter: JSON.stringify(filter),
    sort: JSON.stringify({ [sortField.value]: sortOrder.value }),
  };
  if (filter) {
    query.filter = JSON.stringify(filter);
  }

  try {
    const res = await apiFetch.get(`/helpadmin/v1`, {
      timeout: 10000,
      cache: 'reload',
      query: query,
    });
    recs.value = res.data || res;
    totalRecords.value = res.total || res.length || 0;
  } catch (err) {
    console.log(err);
  }
}

// Initial load
getRecs(page.value, rows.value);

// Pagination and sorting handlers
function onPage(event) {
  page.value = event.page;
  rows.value = event.rows;
  getRecs({ page: event.page, rows: event.rows });
}

function onSort(event) {
  sortField.value = event.sortField;
  sortOrder.value = event.sortOrder;
  getRecs(page.value, rows.value);
}

// Menu handlers
const menu = ref(null);
const itemMenu = computed(() => {
  return [
    {
      label: 'Edit',
      icon: 'pi pi-pen-to-square',
      command: () => {
        editRec(rec.value);
      },
    },
    {
      label: 'Make Active',
      icon: 'pi pi-check-circle',
      command: async () => {
        patchRec.value.active = true;
        await saveRec();
      },
    },
    {
      label: 'Make Inactive',
      icon: 'pi pi-user-minus',
      severity: 'red',
      command: async () => {
        patchRec.value.active = false;
        await saveRec();
      },
    },
    {
      label: 'Delete Document',
      icon: 'pi pi-trash',
      severity: 'red',
      command: async () => {
        confirmDeleteRec(rec.value);
      },
    },
  ];
});

function toggleMenu(event, item) {
  rec.value = item; // Set the document for menu actions
  menu.value.toggle(event);
}

function hideDialog() {
  editDialog.value = false;
}

async function saveRec() {
  if (rec.value._id) {
    const res = await apiFetch.post(`/helpadmin/v1/${rec.value._id}`, {
      timeout: 10000,
      body: JSON.stringify({
        ...patchRec.value,
        userName: user.value.username,
      }),
    });
    if (res.acknowledged) {
      toast.add({ severity: 'success', summary: 'Successful', detail: 'Help Document Updated', life: 3000 });
      await getRecs(page.value, rows.value);
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: 'Help Document was not Updated', life: 3000 });
    }
  } else {
    const res = await apiFetch.post(`/helpadmin/v1/new`, {
      timeout: 10000,
      body: JSON.stringify({ ...rec.value, userName: user.value.username }),
    });
    if (res.acknowledged) {
      toast.add({ severity: 'success', summary: 'Successful', detail: 'Help Document Created', life: 3000 });
      await getRecs(page.value, rows.value);
    } else {
      toast.add({ severity: 'error', summary: 'Error', detail: 'Help Document was not Created', life: 3000 });
    }
  }

  editDialog.value = false;
  rec.value = {};
  patchRec.value = {};
}

function editRec(selectedRec) {
  const origRec = { ...selectedRec };
  rec.value = { ...selectedRec };
  editDialog.value = true;

  // Watch for changes and compute patchRec when rec is edited
  watch(
    rec,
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

function confirmDeleteRec(selectedRec) {
  rec.value = selectedRec;
  deleteDialog.value = true;
}

async function deleteRec() {
  const res = await apiFetch.delete(`/helpadmin/v1/${rec.value._id}`, {
    timeout: 10000,
    body: JSON.stringify({
      ...rec.value,
    }),
  });
  if (res.acknowledged) {
    toast.add({ severity: 'success', summary: 'Successful', detail: 'Help Document Deleted', life: 3000 });
    getRecs(page.value, rows.value);
    deleteDialog.value = false;
    rec.value = {};
  } else {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Help Document was not Deleted', life: 3000 });
  }
}

function clearSearch() {
  search.value = '';
  helpType.value = null;
  getRecs({ page: page.value, rows: rows.value, filter: null });
}
</script>

<template>
  <div class="grid grid-cols-12 gap-4">
    <div class="col-span-12">
      <div class="card">
        <Fieldset legend="Filters" class="mb-4">
          <div class="flex flex-wrap gap-4">
            <MultiSelect
              id="helpTypes"
              v-model="helpType"
              :options="helpTypes"
              optionLabel="label"
              placeholder="Select Help Types"
              display="chip"
              filter
              style="min-width: 13rem"></MultiSelect>
            <InputText v-model="search" placeholder="Search Title" style="max-width: 25rem" />
            <Button
              icon="pi pi-search"
              label="Search"
              severity="primary"
              raised
              @click="
                getRecs({
                  page: page,
                  rows: rows,
                  filter: helpTypeFilter,
                })
              " />
            <Button icon="pi pi-times" label="Clear" severity="secondary" raised @click="clearSearch()" />
          </div>
        </Fieldset>

        <DataTable
          ref="dt"
          :value="recs"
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
          currentPageReportTemplate="Showing {first} - {last} of {totalRecords} records">
          <template #header>
            <div class="flex flex-wrap gap-2 items-center justify-between">
              <h4 class="m-0">Help Documents</h4>
              <Button icon="pi pi-plus" label="New Document" raised @click="editDialog = true" />
            </div>
          </template>

          <Column field="active" header="Active" sortable style="min-width: 4rem">
            <template #body="slotProps">
              <CheckBox v-model="slotProps.data.active" binary disabled></CheckBox>
            </template>
          </Column>
          <Column field="type" header="Type" sortable style="min-width: 10rem">
            <template #body="slotProps">
              {{ displayTypeLabel(slotProps.data.type) }}
            </template>
          </Column>
          <Column field="title" header="Title" sortable style="min-width: 16rem">
            <template #body="slotProps">
              <a
                :href="slotProps.data.url"
                target="_blank"
                rel="noopener noreferrer"
                style="color: var(--primary-color)"
                >{{ slotProps.data.title }}</a
              >
            </template>
          </Column>
          <Column field="description" header="Description" sortable style="min-width: 16rem"></Column>
          <Column field="lastUpdatedAt" header="Updated" sortable style="min-width: 12rem"></Column>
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

      <!-- Edit Dialog -->
      <Dialog v-model:visible="editDialog" :style="{ width: '450px' }" header="Document Details" :modal="true">
        <div class="flex flex-col gap-6">
          <div class="flex flex-row gap-6">
            <label for="active" class="block font-bold mb-3">Active</label>
            <CheckBox id="active" v-model="rec.active" binary />
          </div>
          <div>
            <label for="title" class="block font-bold mb-3">Title</label>
            <InputText id="title" v-model.trim="rec.title" fluid />
          </div>
          <div>
            <label for="url" class="block font-bold mb-3">URL</label>
            <InputText id="url" v-model.trim="rec.url" fluid />
          </div>
          <div>
            <label for="description" class="block font-bold mb-3">Description</label>
            <Textarea id="description" v-model.trim="rec.description" :autoResize="true" rows="2" fluid />
          </div>
          <div>
            <label for="type" class="block font-bold mb-3">Type</label>
            <div v-for="(option, index) in helpTypes" :key="index" class="flex flex-row px-2 py-1">
              <div class="flex items-center">
                <RadioButton :id="'option' + index" :name="option.label" :value="option.value" v-model="rec.type" />
                <label :for="'option' + index" class="leading-none ml-2">{{ option.label }}</label>
              </div>
            </div>
          </div>
        </div>

        <template #footer>
          <Button label="Cancel" icon="pi pi-times" text raised @click="hideDialog" />
          <Button label="Save" icon="pi pi-check" raised @click="saveRec" />
        </template>
      </Dialog>

      <!-- Delete Dialog -->
      <Dialog v-model:visible="deleteDialog" :style="{ width: '450px' }" header="Confirm" :modal="true">
        <div class="flex items-center gap-4">
          <i class="pi pi-exclamation-triangle !text-3xl" />
          <span v-if="rec"
            >Are you sure you want to delete <b>{{ rec.title }}</b
            >?</span
          >
        </div>
        <template #footer>
          <Button label="No" icon="pi pi-times" text @click="deleteDialog = false" />
          <Button label="Yes" icon="pi pi-check" @click="deleteRec" />
        </template>
      </Dialog>
    </div>
  </div>
</template>
