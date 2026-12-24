import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'

const EditView = () => import('./views/EditView.vue')

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (to, from) => (to.path === from.path ? undefined : { top: 0 }),
  routes: [
    { path: '/', component: HomeView },
    // One component for both paths, so that the first save keeps the editor open.
    { path: '/:mode(new|manage)', component: EditView },
    { path: '/s', component: () => import('./views/ShareView.vue') },
    { path: '/profiles', component: () => import('./views/ProfilesView.vue') },
    { path: '/compare', component: () => import('./views/CompareView.vue') },
    { path: '/open', component: () => import('./views/OpenView.vue') },
    { path: '/about', component: () => import('./views/AboutView.vue') },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
})
