<script setup>
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();
</script>

<template>
  <div class="layout-pagebar">
    <div class="flex flex-wrap gap-3">
      <button v-if="route.name !== 'HomePage'" @click="router.go(-1)">
        <i-mdi-chevron-left></i-mdi-chevron-left>
      </button>
      <span>{{ route.meta.nameLong ? route.meta.nameLong : route.name }}</span>
    </div>
  </div>
</template>
