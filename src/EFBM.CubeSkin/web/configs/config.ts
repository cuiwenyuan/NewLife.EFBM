import type { EnvConfig } from '../core/configure/types';

/**
 * 通用配置（所有环境共享）
 */
export const config: EnvConfig = {
  base: {
    // title 留空时使用当前语言的品牌兜底文案（topBar.brandFallback），不要写死中文
    // EFBM：站点名由后端 Menu/Parameter 设置下发（顶栏已显示「EFBM 上报 API 与管理后台」），此处只放图标与版权
    footer: '电动折盒机上报平台 © 2026',
    // 跟随 Vite base，子路径部署时不会指到站点根
    logo: `${import.meta.env.BASE_URL}favicon.ico`,
  },
  ui: {
    theme: {
      primaryColor: '#1890ff',
    },
  },
  request: {
    // 多租户：可在此注入租户编码请求头。开启多租户后所有请求携带 X-Tenant，
    // 后端按租户编码定位租户并校验归属；未配置时请求不带租户头（多租户开启时注册等接口会要求显式传租户）
    // 示例：additionalRequestHeaders: () => ({ 'X-Tenant': localStorage.getItem('tenantCode') ?? '' })
  },
};
