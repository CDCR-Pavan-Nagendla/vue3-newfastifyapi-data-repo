<script setup>
defineProps({
  message: { type: String, default: 'Loading . . .' },
  modal: { type: Boolean, default: true },
  position: { type: String, default: 'center' },
});

// V-MODEL \\\\\\\\\\\\\\\\\\\\\\
const downloading = defineModel();

//Handle boolean or numbers
const dlBool = computed(() => {
  return typeof downloading.value === 'boolean' ? downloading.value : Boolean(downloading.value);
});
</script>
<template>
  <Dialog
    v-model:visible="dlBool"
    :modal="modal"
    :position="position"
    :draggable="false"
    class="p-4"
    style="min-width: 300px; border-radius: 6px">
    <template #container>
      <div class="p-3 border-round flex flex-column gap-2 align-items-center">
        <span>
          <i-line-md-downloading-loop style="font-size: 34px"></i-line-md-downloading-loop>
        </span>
        <span class="pt-2" style="font-size: medium">{{ message }}</span>
      </div>
    </template>
  </Dialog>
</template>
