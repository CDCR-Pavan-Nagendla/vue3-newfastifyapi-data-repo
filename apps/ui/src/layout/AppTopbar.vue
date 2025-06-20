<script setup>
import { useLayout } from '@/layout/composables/layout';
// import AppConfigurator from './AppConfigurator.vue';
import App from '@/config/myApp.js';
import { computed, ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import KeyCloakService from '../security/keycloakService';
import { router } from '@/router';
import { storeToRefs } from 'pinia';
import { useWindowSize } from '@vueuse/core';

const toast = useToast();
const { user } = storeToRefs(useUserInfoStore());
const { config } = storeToRefs(useAppStore());

const { layoutState, toggleMenu, toggleDarkMode, isDarkTheme } = useLayout();
const { width } = useWindowSize();

const toggle = (event) => {
  menu.value.toggle(event);
};
const menu = ref();
const items = computed(() => {
  return [
    {
      label: 'Logout',
      icon: 'pi pi-sign-out',
      command: async () => {
        router.push('/');
        setTimeout(async () => {
          await KeyCloakService.CallLogOut();
        }, 400);
      },
    },
    {
      label: 'Install App',
      icon: 'pi pi-arrow-circle-down',
      command: () => {
        // installPWA();
        toast.add({
          severity: 'success',
          summary: 'PWA Install',
          detail: 'Message indicating PWA installed',
          life: 3000,
        });
      },
    },
  ];
});
</script>

<template>
  <div class="layout-topbar">
    <div class="layout-topbar-logo-container elevation-20">
      <div
        v-if="config.hostMapping"
        id="envIndicator"
        :class="config.hostMapping.id"
        :style="{ backgroundColor: config.hostMapping.color, color: 'black' }">
        {{ config.hostMapping.title.toUpperCase() }}
      </div>
      <button class="layout-menu-button layout-topbar-action" @click="toggleMenu">
        <i-mdi-menu-open v-if="!layoutState.staticMenuDesktopInactive" class="text-secondary"></i-mdi-menu-open>
        <i-mdi-menu v-else class="text-secondary"></i-mdi-menu>
      </button>
      <router-link to="/" class="layout-topbar-logo">
        <img src="/logo.svg" alt="logo" width="40" />
        <span v-if="width > 500" class="pl-2 pr-4" style="color: var(--primary-contrast-color)">{{
          App.longName
        }}</span>
        <span v-else class="pl-2 pr-4" style="color: var(--primary-contrast-color)">{{ App.name }}</span>
      </router-link>
    </div>

    <div class="layout-topbar-actions">
      <div class="layout-config-menu">
        <!-- <button type="button" class="layout-topbar-action" @click="toggleDarkMode">
          <i :class="['pi', { 'pi-moon': isDarkTheme, 'pi-sun': !isDarkTheme }]"></i>
        </button> -->
        <!-- <div class="relative">
          <button
            v-styleclass="{
              selector: '@next',
              enterFromClass: 'hidden',
              enterActiveClass: 'animate-scalein',
              leaveToClass: 'hidden',
              leaveActiveClass: 'animate-fadeout',
              hideOnOutsideClick: true,
            }"
            type="button"
            class="layout-topbar-action layout-topbar-action-highlight">
            <i class="pi pi-palette"></i>
          </button>
          <AppConfigurator />
        </div> -->
      </div>

      <!-- <button
        class="layout-topbar-menu-button layout-topbar-action"
        v-styleclass="{
          selector: '@next',
          enterFromClass: 'hidden',
          enterActiveClass: 'animate-scalein',
          leaveToClass: 'hidden',
          leaveActiveClass: 'animate-fadeout',
          hideOnOutsideClick: true,
        }">
        <i class="pi pi-ellipsis-v"></i>
      </button> -->

      <div class="layout-topbar-menu-button lg:block">
        <div class="layout-topbar-menu-content">
          <button type="button" @click="toggle" aria-haspopup="true" aria-controls="overlay_menu">
            <Avatar
              :label="user.initials"
              shape="circle"
              :style="{ backgroundColor: 'var(--primary-contrast-color)', color: 'var(--primary-color)' }"></Avatar>
          </button>
          <Menu ref="menu" id="overlay_menu" :model="items" :popup="true">
            <template #item="{ item, label, props }">
              <div class="p-2">
                <a v-if="item.label === 'Install App'" class="flex flex wrap gap-3" v-bind="props.action">
                  <i :class="item.icon"></i>
                  <span v-bind="props.label">{{ label }}</span>
                  <Badge v-if="item.badge" class="ml-auto" :value="item.badge" />
                </a>
                <a
                  v-else-if="item.label !== 'Install App' && item.label !== 'Offline'"
                  class="flex flex wrap gap-3"
                  v-bind="props.action">
                  <i :class="item.icon"></i>
                  <span v-bind="props.label">{{ label }}</span>
                  <Badge v-if="item.badge" class="ml-auto" :value="item.badge" />
                </a>
              </div>
            </template>
            <template #end>
              <div class="flex flex-wrap gap-3 ml-4 p-2">
                <ToggleSwitch v-model="isDarkTheme" @change="toggleDarkMode"></ToggleSwitch>
                <span class="flex align-items-center">Dark Mode</span>
              </div>
            </template>
          </Menu>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
#envIndicator {
  position: absolute;
  color: var(--gray-800);
  top: 0.35em;
  left: -1.45em;
  transform: rotate(-45deg);
  width: 5em;
  text-align: center;
  font-size: small;
  opacity: 0.8;
  font-weight: bold;
}
</style>
