import { createRouter, createWebHistory } from 'vue-router'
import { getToken } from './api/http'

// SPA 回退由魔方皮肤提供：任何未知路径都会回到 index.html，由这里决定渲染什么。
// 四个运维页在 P6.4 迁移完成前仍走静态页（/admin/*.html），因此这里的路由只覆盖实体页与登录。
const router = createRouter({
  history: createWebHistory('/'),
  routes: [
    { path: '/login', name: 'login', component: () => import('./pages/Login.vue'), meta: { anonymous: true } },
    {
      path: '/',
      component: () => import('./layouts/Layout.vue'),
      children: [
        { path: '', name: 'home', component: () => import('./pages/Home.vue') },
        { path: 'Efbm/:entity', name: 'entity', component: () => import('./pages/EntityList.vue'), props: true },
        { path: ':pathMatch(.*)*', name: 'missing', component: () => import('./pages/NotFound.vue') },
      ],
    },
  ],
})

router.beforeEach((to) => {
  if (to.meta.anonymous) return true
  if (!getToken()) return { name: 'login', query: { redirect: to.fullPath } }
  return true
})

export default router
