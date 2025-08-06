import AppLayout from '@/layout/AppLayout.vue';
import { storeToRefs } from 'pinia';
import { createRouter, createWebHistory } from 'vue-router';
import KeyCloakService from '@/security/keycloakService';
import { useAppStore } from '@/stores/app';
import { useUserInfoStore } from '@/stores/userInfo';

let router;

const routerOptions = {
  history: '',
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/pages/auth/LoginPage.vue'),
    },
    {
      path: '/app',
      component: AppLayout,
      children: [
        {
          path: '/',
          name: 'HomePage',
          meta: { nameLong: 'Home Page' },
          component: () => import('@/views/HomePage.vue'),
        },
        {
          path: '/help',
          name: 'helppage',
          meta: { nameLong: 'Help' },
          component: () => import('@/views/pages/HelpPage.vue'),
        },
        {
          path: '/testsoms',
          name: 'testsoms',
          meta: { nameLong: 'Test SOMS APIs' },
          component: () => import('@/views/TestSOMSApi.vue'),
        },
        {
          path: '/adminuserspage',
          name: 'adminuserspage',
          meta: { nameLong: 'Admin Users' },
          component: () => import('@/views/pages/admin/UsersPage.vue'),
        },
        {
          path: '/adminhelppage',
          name: 'adminhelppage',
          meta: { nameLong: 'Admin Help' },
          component: () => import('@/views/pages/admin/HelpAdminPage.vue'),
        },
      ],
    },

    // UI Kit menu items. Remove when done creating menu items.
    {
      path: '/uikit',
      component: AppLayout,
      children: [
        {
          path: 'dashboard',
          name: 'dashboard',
          meta: { nameLong: 'Dashboard' },
          component: () => import('@/views/Dashboard.vue'),
        },
        {
          path: 'formlayout',
          name: 'formlayout',
          meta: { nameLong: 'Form Layout' },
          component: () => import('@/views/uikit/FormLayout.vue'),
        },
        {
          path: 'input',
          name: 'input',
          longName: 'Inputs',
          component: () => import('@/views/uikit/InputDoc.vue'),
        },
        {
          path: 'button',
          name: 'button',
          longName: 'Buttons',
          component: () => import('@/views/uikit/ButtonDoc.vue'),
        },
        {
          path: 'table',
          name: 'table',
          longName: 'Tables',
          component: () => import('@/views/uikit/TableDoc.vue'),
        },
        {
          path: 'list',
          name: 'list',
          component: () => import('@/views/uikit/ListDoc.vue'),
        },
        {
          path: 'tree',
          name: 'tree',
          longName: 'Tree',
          component: () => import('@/views/uikit/TreeDoc.vue'),
        },
        {
          path: 'panel',
          name: 'panel',
          longName: 'Panel',
          component: () => import('@/views/uikit/PanelsDoc.vue'),
        },

        {
          path: 'overlay',
          name: 'overlay',
          longName: 'Overlay',
          component: () => import('@/views/uikit/OverlayDoc.vue'),
        },
        {
          path: 'media',
          name: 'media',
          longName: 'Media',
          component: () => import('@/views/uikit/MediaDoc.vue'),
        },
        {
          path: 'message',
          name: 'message',
          longName: 'Messages',
          component: () => import('@/views/uikit/MessagesDoc.vue'),
        },
        {
          path: 'file',
          name: 'file',
          longName: 'Files',
          component: () => import('@/views/uikit/FileDoc.vue'),
        },
        {
          path: 'menu',
          name: 'menu',
          longName: 'Menus',
          component: () => import('@/views/uikit/MenuDoc.vue'),
        },
        {
          path: 'charts',
          name: 'charts',
          longName: 'Charts',
          component: () => import('@/views/uikit/ChartDoc.vue'),
        },
        {
          path: 'misc',
          name: 'misc',
          longName: 'Miscellaneous',
          component: () => import('@/views/uikit/MiscDoc.vue'),
        },
        {
          path: 'timeline',
          name: 'timeline',
          longName: 'Timeline',
          component: () => import('@/views/uikit/TimelineDoc.vue'),
        },
        {
          path: 'empty',
          name: 'empty',

          component: () => import('@/views/uikit/Empty.vue'),
        },
        {
          path: 'crud',
          name: 'crud',
          component: () => import('@/views/uikit/Crud.vue'),
        },
        {
          path: 'documentation',
          name: 'documentation',
          component: () => import('@/views/uikit/Documentation.vue'),
        },
      ],
    },
    {
      path: '/landing',
      name: 'landing',
      component: () => import('@/views/uikit/Landing.vue'),
    },
    {
      path: '/pages/notfound',
      name: 'notfound',
      component: () => import('@/views/pages/NotFound.vue'),
    },
    {
      path: '/auth/access',
      name: 'accessDenied',
      component: () => import('@/views/pages/auth/Access.vue'),
    },
    {
      path: '/auth/error',
      name: 'error',
      component: () => import('@/views/pages/auth/Error.vue'),
    },
  ],
};

const initializeRouter = () => {
  routerOptions.history = createWebHistory(import.meta.env.BASE_URL);
  router = createRouter(routerOptions);

  // Check to see if user is logged in before each route
  router.beforeEach(async (to, from, next) => {
    const { config } = storeToRefs(useAppStore());
    const { user } = storeToRefs(useUserInfoStore());

    if (KeyCloakService.GetAccesToken) {
      const userRoles = user.value?.roles?.map((role) => role.value) || [];
      if (to.name !== 'accessDenied' && (!userRoles.length || !userRoles.includes('user'))) {
        // Redirect to access denied
        return next({ name: 'accessDenied' });
      } else {
        next();
      }
    } else {
      KeyCloakService.CallLogin(config.value.auth, next(), console.log('Login Failed'));
    }
  });

  return router;
};

export { initializeRouter, router, routerOptions };
