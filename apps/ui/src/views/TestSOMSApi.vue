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
    const res = await apiFetch.post(`/examplesavetosoms/v1/wsAddTreatmentAssessment`, {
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
  </Fluid>
</template>
