/**
 * efbm 微应用入口。
 *
 * `configs/microAppConfig.json` 注册本应用后，官方 initAppRoutes() 会加载这里导出的
 * routes，把需要「显式接管」的页面注册进路由表。
 *
 * 目前 efbm 的四个运维页（数据维护 / 故障处置 / 消费组监控 / 字段演进）都走后端菜单
 * 驱动的 registerMenuRoutes()，由 menuRoutes.ts 的 glob 命中 views/Efbm/<Controller>/index.vue；
 * 标准实体页走框架 AutoPage。故静态路由表留空 —— 与官方 cube-admin 里
 * 「新增页面通常不需要动这张表」的约定一致。
 *
 * 将来若有不挂菜单的隐藏页（诊断页、内嵌配置页等），在本文件导出的 routes 里加
 * `{ path, name, component }` 即可，不要手写 router.addRoute()。
 */
export { default as routes } from './routes';
