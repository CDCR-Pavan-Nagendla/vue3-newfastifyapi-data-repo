<script setup>
import { computed } from 'vue';

const props = defineProps({
  userMetrics: {
    type: Array,
    default: () => [],
  },
});

// Define icons and colors for each metric. Must list in same order as metrics.
const icons = [
  { name: 'pi pi-user-plus', color: 'blue' },
  { name: 'pi pi-users', color: 'green' },
  { name: 'pi pi-verified', color: 'orange' },
];

// Combine metrics with icons and colors. If not enough icons, use default of gray user icon.
const metrics = computed(() => {
  return props.userMetrics.map((metric, index) => ({
    ...metric,
    icon: icons[index]?.name || 'mdi-account',
    color: icons[index]?.color || 'gray',
  }));
});
</script>

<template>
  <div v-for="(metric, index) in metrics" :key="index" class="col-span-12 lg:col-span-6 xl:col-span-3">
    <div class="card mb-0 p-1">
      <div class="flex justify-between">
        <div>
          <span class="block text-muted-color font-medium mb-4">{{ metric?.label }}</span>
          <div class="text-surface-900 dark:text-surface-0 font-medium" style="font-size: 20px">
            {{ metric?.value }}
          </div>
        </div>
        <div
          :class="`flex items-center justify-center bg-${metric?.color}-100 dark:bg-${metric?.color}-400/10 rounded-border`"
          style="width: 4rem; height: 4rem">
          <i :class="`${metric?.icon} text-${metric?.color}-500`" class="!text-xl"></i>
        </div>
      </div>
    </div>
  </div>
</template>
