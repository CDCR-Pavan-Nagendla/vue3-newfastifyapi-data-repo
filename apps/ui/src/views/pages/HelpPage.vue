<script setup>
import { apiFetch } from '@/fetchClient';
import PanelsDoc from '../uikit/PanelsDoc.vue';

const recs = ref([]);
const totalRecords = ref(0);

// Default pagination state
const page = ref(0);
const rows = ref(10);

// Default sort order
const sortField = ref('lastUpdatedAt');
const sortOrder = ref(-1); // -1 for ascending, -1 for descending

const helpTypes = [
  { label: 'Release Note', value: 'releaseNote', icon: 'pi pi-file-pdf' },
  { label: 'Document', value: 'document', icon: 'pi pi-file' },
  { label: 'Video', value: 'video', icon: 'pi pi-video' },
  { label: 'Other', value: 'other', icon: 'pi pi-bookmark' },
];

// Get paginated list of help records
async function getRecs({ page = 0, rows = 10, filter = null }) {
  const query = {
    a: 'getHelpRecs',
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
    recs.value = res.data.map((r) => ({
      ...r,
      helpTypeDesc: helpTypes.find((h) => r.type === h.value).label,
      icon: helpTypes.find((h) => r.type === h.value).icon,
    }));
    totalRecords.value = res.total || res.length || 0;
  } catch (err) {
    console.log(err);
  }
}

function groupedDocs(docType) {
  return recs.value.filter((r) => {
    return r.type === docType && r.active;
  });
}

// Initial load
getRecs(page.value, rows.value);
</script>

<template>
  <div>
    <div v-for="panel in helpTypes" :key="panel.value" style="margin-bottom: 2rem">
      <Fieldset v-if="groupedDocs(panel.value).length" :legend="panel.label + 's'" style="background: none">
        <Card v-for="item in groupedDocs(panel.value)" :key="item._id" style="margin-bottom: 1rem">
          <template #content>
            <div class="flex flex-col sm:flex-row sm:items-center gap-4">
              <div class="md:w-10 relative">
                <i :class="item.icon" style="font-size: 2rem"></i>
              </div>
              <div class="flex flex-col md:flex-row justify-between md:items-center flex-1 gap-6">
                <div class="flex flex-row md:flex-col justify-between items-start gap-2">
                  <div>
                    <span class="font-medium text-surface-500 dark:text-surface-400 text-xl">{{ item.title }}</span>
                    <div class="font-medium mt-2">{{ item.description }}</div>
                  </div>
                </div>
                <span class="font-medium text-surface-500 dark:text-surface-400 text-small">{{
                  `Updated on ${item.lastUpdatedAt}`
                }}</span>
              </div>
              <div class="md:w-10 relative">
                <Button
                  as="a"
                  icon="pi pi-external-link"
                  variant="text"
                  raised
                  :href="item.url"
                  target="_blank"
                  rel="noopener" />
              </div>
            </div>
          </template>
        </Card>
      </Fieldset>
    </div>
  </div>
</template>
