<script setup>
import { ref } from 'vue';
import AppMenuItem from './AppMenuItem.vue';
import { storeToRefs } from 'pinia';

const { user } = storeToRefs(useUserInfoStore());
const userRoles = computed(() => {
  return user.value.roles.map((role) => role.value);
});

const model = ref([
  {
    label: 'User:  ' + user.value?.displayName,
    role: 'user',
    items: [
      { label: 'Home Page', icon: 'pi pi-fw pi-home', to: '/', role: 'user' },
      { label: 'Help', icon: 'pi pi-fw pi-question', to: '/help', role: 'user' },
      { label: 'Test SOMS APIs', icon: 'pi pi-fw pi-cloud-upload', to: '/testsoms', role: 'user' },
      {
        label: 'System Admin',
        icon: 'pi pi-fw pi-cog',
        role: 'admin',
        items: [
          {
            label: 'Users',
            icon: 'pi pi-fw pi-bell',
            to: '/adminuserspage',
          },
          {
            label: 'Help',
            icon: 'pi pi-question-circle',
            to: '/adminhelppage',
          },
        ],
      },
    ],
  },
  {
    label: 'UI Kit',
    role: 'admin',
    items: [
      {
        label: 'Template Components',
        icon: 'pi pi-fw pi-objects-column',
        role: 'admin',
        items: [
          { label: 'UI Kit Dashboard', icon: 'pi pi-fw pi-home', to: '/uikit/dashboard' },
          { label: 'Form Layout', icon: 'pi pi-fw pi-id-card', to: '/uikit/formlayout' },
          { label: 'Input', icon: 'pi pi-fw pi-check-square', to: '/uikit/input' },
          { label: 'Button', icon: 'pi pi-fw pi-mobile', to: '/uikit/button', class: 'rotated-icon' },
          { label: 'Table', icon: 'pi pi-fw pi-table', to: '/uikit/table' },
          { label: 'List', icon: 'pi pi-fw pi-list', to: '/uikit/list' },
          { label: 'Tree', icon: 'pi pi-fw pi-share-alt', to: '/uikit/tree' },
          { label: 'Panel', icon: 'pi pi-fw pi-tablet', to: '/uikit/panel' },
          { label: 'Overlay', icon: 'pi pi-fw pi-clone', to: '/uikit/overlay' },
          { label: 'Media', icon: 'pi pi-fw pi-image', to: '/uikit/media' },
          { label: 'Menu', icon: 'pi pi-fw pi-bars', to: '/uikit/menu' },
          { label: 'Message', icon: 'pi pi-fw pi-comment', to: '/uikit/message' },
          { label: 'File', icon: 'pi pi-fw pi-file', to: '/uikit/file' },
          { label: 'Chart', icon: 'pi pi-fw pi-chart-bar', to: '/uikit/charts' },
          { label: 'Timeline', icon: 'pi pi-fw pi-calendar', to: '/uikit/timeline' },
          { label: 'Misc', icon: 'pi pi-fw pi-circle', to: '/uikit/misc' },
        ],
      },
      {
        label: 'Pages',
        icon: 'pi pi-fw pi-briefcase',
        role: 'admin',
        to: '/pages',
        items: [
          {
            label: 'Landing',
            icon: 'pi pi-fw pi-globe',
            to: '/landing',
          },
          {
            label: 'Auth',
            icon: 'pi pi-fw pi-user',
            items: [
              {
                label: 'Login',
                icon: 'pi pi-fw pi-sign-in',
                to: '/',
              },
              {
                label: 'Error',
                icon: 'pi pi-fw pi-times-circle',
                to: '/auth/error',
              },
              {
                label: 'Access Denied',
                icon: 'pi pi-fw pi-lock',
                to: '/auth/access',
              },
            ],
          },
          {
            label: 'Crud',
            icon: 'pi pi-fw pi-pencil',
            to: '/uikit/crud',
          },
          {
            label: 'Not Found',
            icon: 'pi pi-fw pi-exclamation-circle',
            to: '/pages/notfound',
          },
          {
            label: 'Empty',
            icon: 'pi pi-fw pi-circle-off',
            to: '/uikit/empty',
          },
        ],
      },
      {
        label: 'Hierarchy',
        role: 'admin',
        items: [
          {
            label: 'Submenu 1',
            icon: 'pi pi-fw pi-bookmark',
            role: 'admin',
            items: [
              {
                label: 'Submenu 1.1',
                icon: 'pi pi-fw pi-bookmark',
                role: 'admin',
                items: [
                  { label: 'Submenu 1.1.1', icon: 'pi pi-fw pi-bookmark' },
                  { label: 'Submenu 1.1.2', icon: 'pi pi-fw pi-bookmark' },
                  { label: 'Submenu 1.1.3', icon: 'pi pi-fw pi-bookmark' },
                ],
              },
              {
                label: 'Submenu 1.2',
                icon: 'pi pi-fw pi-bookmark',
                role: 'admin',
                items: [{ label: 'Submenu 1.2.1', icon: 'pi pi-fw pi-bookmark' }],
              },
            ],
          },
          {
            label: 'Submenu 2',
            icon: 'pi pi-fw pi-bookmark',
            role: 'admin',
            items: [
              {
                label: 'Submenu 2.1',
                icon: 'pi pi-fw pi-bookmark',
                items: [
                  { label: 'Submenu 2.1.1', icon: 'pi pi-fw pi-bookmark' },
                  { label: 'Submenu 2.1.2', icon: 'pi pi-fw pi-bookmark' },
                ],
              },
              {
                label: 'Submenu 2.2',
                icon: 'pi pi-fw pi-bookmark',
                role: 'admin',
                items: [{ label: 'Submenu 2.2.1', icon: 'pi pi-fw pi-bookmark' }],
              },
            ],
          },
        ],
      },
      {
        label: 'Get Started',
        role: 'admin',
        items: [
          {
            label: 'Documentation',
            icon: 'pi pi-fw pi-book',
            to: '/uikit/documentation',
          },
          {
            label: 'View Source',
            icon: 'pi pi-fw pi-github',
            url: 'https://github.com/primefaces/sakai-vue',
            target: '_blank',
          },
        ],
      },
    ],
  },
]);
</script>

<template>
  <ul class="layout-menu">
    <template v-for="(item, i) in model" :key="item">
      <app-menu-item v-if="!item.separator && userRoles.includes(item.role)" :item="item" :index="i"></app-menu-item>
      <li v-if="item.separator" class="menu-separator"></li>
    </template>
  </ul>
</template>

<style lang="scss" scoped></style>
