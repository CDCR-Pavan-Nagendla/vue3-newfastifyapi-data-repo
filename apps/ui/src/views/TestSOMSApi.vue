<script setup>
import { apiFetch } from '@/fetchClient';
import { computed } from 'vue';
import { useToast } from 'primevue/usetoast';

const somsData = ref({});
const { loading } = storeToRefs(useAppStore());
const toast = useToast();
const offenderIdSearch = ref('11554234');
const postPayload = ref({});
const dropdownData = ref({});

const selectedLocation = ref(null);
const selectedStaff = ref(null);
const locationOptions = ref([]);

const staffOptions = ref([
  { label: 'John Doe', value: 1 },
  { label: 'Jane Smith', value: 2 },
  { label: 'Alice Johnson', value: 3 },
]);

const staffTableData = ref([]);

async function getLocationDesc() {
  try {
    loading.value.message = 'Getting SQL info...';
    loading.value.isLoading = true;
    // Fetch all locations
    const res = await apiFetch.get(`/location/v1/`, {
      timeout: 10000,
      cache: 'reload',
    });
    // Map to dropdown format
    locationOptions.value = (res.data || []).map((loc) => ({
      label: loc.ComplexDesc, // or loc.LocationDesc if that's the field name
      value: loc.ComplexID, // or loc.LocationID if that's the field name
    }));
  } catch (error) {
    loading.value.isLoading = false;
    console.error('Error fetching user info:', error);
  } finally {
    loading.value.isLoading = false;
  }
}

async function fetchStaffAssignments() {
  // Replace with your actual API endpoint and params
  try {
    staffTableData.value = [];
    if (!selectedLocation.value && !selectedStaff.value) return;
    const params = new URLSearchParams();
    if (selectedLocation.value) params.append('location', selectedLocation.value);
    if (selectedStaff.value) params.append('staffId', selectedStaff.value);
    const res = await apiFetch.get(`/assignments/v1/0?${params.toString()}`);
    staffTableData.value = res.data || [];
  } catch (error) {
    staffTableData.value = [];
    console.error('Error fetching staff assignments:', error);
  }
}

async function getSomsInfo() {
  try {
    loading.value.message = 'Getting SOMS info...';
    loading.value.isLoading = true;
    const query = new URLSearchParams({ paroleeId: offenderIdSearch.value.toUpperCase() });
    const res = await apiFetch.get(`/examplesavetosoms/v20/wsGetParoleeFacesheet?${query}`, {
      timeout: 10000,
      cache: 'reload',
    });
    if (!res.data) {
      toast.add({ severity: 'error', summary: 'Error', detail: res.message, life: 5000 });
    } else {
      somsData.value = res.data;
    }
  } catch (error) {
    loading.value.isLoading = false;
    console.error('Error fetching user info:', error);
  } finally {
    loading.value.isLoading = false;
  }
}

async function postSomsInfo() {
  try {
    loading.value.message = 'Posting SOMS info...';
    loading.value.isLoading = true;
    const res = await apiFetch.post(`/assignments/v1/new`, {
      timeout: 10000,
      body: JSON.stringify(postPayload.value),
    });
    somsData.value = res;

    // If we received an error message from SOMS, display error Toast message
    if (!res.status) {
      toast.add({ severity: 'error', summary: 'Error', detail: res.errorMessages, life: 5000 });
    }
  } catch (error) {
    loading.value.isLoading = false;
    console.error('Error fetching user info:', error);
  } finally {
    loading.value.isLoading = false;
  }
}

async function getAssessmentData() {
  try {
    loading.value.message = 'Getting dropdown values from SOMS ...';
    loading.value.isLoading = true;
    const res = await apiFetch.get(`/examplesavetosoms/v1/wsAddTreatmentAssessment`, {
      timeout: 10000,
      cache: 'reload',
    });
    dropdownData.value = res.data;
  } catch (error) {
    loading.value.isLoading = false;
    console.error('Error fetching user info:', error);
  } finally {
    loading.value.isLoading = false;
  }
}

function updateTreatmentIdentifier(treatmentType) {
  console.log('updateTreatmentIdentifier', treatmentType);
  if (treatmentType?.value === 'A') {
    return dropdownData.value.asam.map((item) => ({
      label: item.CODEDESCRIPTION,
      value: item.CODEVALUE,
    }));
  }
  if (treatmentType?.value === 'B') {
    return dropdownData.value.mat.map((item) => ({
      label: item.CODEDESCRIPTION,
      value: item.CODEVALUE,
    }));
  }
  if (treatmentType?.value === 'C') {
    return dropdownData.value.mentalHealth.map((item) => ({
      label: item.CODEDESCRIPTION,
      value: item.CODEVALUE,
    }));
  }
}

const treatmentTypeOptions = computed(() => {
  console.log(dropdownData.value.treatmentType);
  return dropdownData.value?.treatmentType?.map((item) => ({
    label: item.CODEDESCRIPTION,
    value: item.CODEVALUE,
  }));
});

// Initialize dropdown data on component mount
onMounted(() => {
  getAssessmentData();
  getLocationDesc();
});
</script>

<template>
  <div class="pb-4">
    <div class="font-semibold text-xl mb-4">Test SOMS APIs</div>
    <p>Use this page to test SOMS APIs.</p>
  </div>
  <Fluid>
    <div class="pt-4">
      <div class="card flex flex-col gap-4">
        <div class="font-semibold text-xl">Post SOMS Data Example</div>
        <div class="grid grid-cols-12 gap-2">
          <label for="name1" class="col-span-12">Offender ID</label>
          <InputText id="name1" v-model="postPayload.offenderId" type="text" class="col-span-4" />
        </div>
        <div class="grid grid-cols-12 gap-2">
          <label for="name1" class="col-span-12">Effective Date</label>
          <DatePicker
            :showIcon="true"
            :showButtonBar="true"
            v-model="postPayload.effectiveDate"
            dateFormat="mm/dd/yy"
            class="col-span-4"></DatePicker>
        </div>
        <div class="grid grid-cols-12 gap-2">
          <label for="name1" class="col-span-12">Treatment Type</label>
          <!-- <InputText id="name1" v-model="postPayload.treatmentType" type="text" class="col-span-4" /> -->
          <Select
            v-model="postPayload.treatmentType"
            :options="treatmentTypeOptions"
            optionLabel="label"
            placeholder="Select"
            @change="postPayload.treatmentIdentifier = null"
            class="col-span-4" />
        </div>
        <div class="grid grid-cols-12 gap-2">
          <label for="name1" class="col-span-12">Treatment Identifier</label>
          <!-- <InputText id="name1" v-model="postPayload.treatmentIdentifier" type="text" class="col-span-4" /> -->
          <Select
            v-model="postPayload.treatmentIdentifier"
            :options="updateTreatmentIdentifier(postPayload.treatmentType)"
            optionLabel="label"
            placeholder="Select"
            class="col-span-4" />
        </div>
        <div class="grid grid-cols-12 gap-2">
          <label for="name1" class="col-span-12">Treatment Comment</label>
          <InputText id="name1" v-model="postPayload.treatmentComment" type="text" class="col-span-4" />
        </div>
        <Button label="Post SOMS Data" style="width: 10rem" raised @click="postSomsInfo()" />
        {{ postPayload }}
      </div>
    </div>
    <div class="pt-4">
      <div class="card flex flex-col gap-4">
        <div class="font-semibold text-xl">Getting SOMS Data Example</div>
        <div class="grid grid-cols-12 gap-2">
          <label for="name3" class="flex items-center col-span-12 mb-2 md:col-span-1 md:mb-0">Offender ID</label>
          <div class="col-span-12 md:col-span-1">
            <InputText id="offenderIdSearch" v-model="offenderIdSearch" type="text" />
          </div>
          <div class="col-span-12 md:col-span-2">
            <Button label="Get SOMS Data" raised @click="getSomsInfo()" />
          </div>
        </div>
        {{ somsData.disabilitySummary }}
      </div>
    </div>
    <div class="pt-4">
      <div class="card flex flex-col gap-4">
        <div class="font-semibold text-xl">Staff Assignment Filter</div>
        <div class="grid grid-cols-12 gap-2">
          <div class="col-span-6">
            <label class="block mb-2">Location</label>
            <Select
              v-model="selectedLocation"
              :options="locationOptions"
              optionLabel="label"
              placeholder="Select Location"
              class="w-full"
              @change="fetchStaffAssignments" />
          </div>
          <div class="col-span-6">
            <label class="block mb-2">Staff</label>
            <Select
              v-model="selectedStaff"
              :options="staffOptions"
              optionLabel="label"
              placeholder="Select Staff"
              class="w-full"
              @change="fetchStaffAssignments" />
          </div>
        </div>
        <div class="mt-4">
          <DataTable :value="staffTableData" v-if="staffTableData.length">
            <Column field="MhStatus" header="MHLOC" />
            <Column field="CDCRNum" header="CDCR#" />
            <Column field="ClientName" header="Client Name" />
            <Column field="LocationDesc" header="BHR Office" />
            <Column field="SocialWorker" header="Social Worker" />
            <Column field="Psychiatrist" header="Physchiatrist" />
            <Column field="Psychologist" header="Psychologist" />
            <Column field="ParoleAgent" header="Parole Agent" />
          </DataTable>
          <div v-else class="text-gray-500">No data to display.</div>
        </div>
      </div>
    </div>
  </Fluid>
</template>
