import type { RouteRecordRaw } from 'vue-router';

/**
 * efbm 的静态路由表：只承载需要显式接管、且不挂菜单的页面。
 *
 * 四个运维页和标准实体页都由后端菜单动态注册（见 main.ts 说明），
 * 因此这里刻意留空，避免与 menuRoutes 注册的同一路径互相抢占。
 */
const routes: RouteRecordRaw[] = [];

export default routes;
