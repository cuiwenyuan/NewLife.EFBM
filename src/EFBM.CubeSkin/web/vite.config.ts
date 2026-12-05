import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 产物直接作为魔方皮肤的资源，因此 base 必须是根路径：
// 皮肤接管后，浏览器请求 /assets/xxx.js，由 CubeEmbeddedFileProvider 从程序集里取。
export default defineConfig({
  plugins: [vue()],
  base: '/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    // 开发期直接代理到后端，避免跨域与 Cookie 问题
    proxy: {
      '/api': 'http://127.0.0.1:5330',
      '/Auth': 'http://127.0.0.1:5330',
      '/health': 'http://127.0.0.1:5330',
      '/admin': 'http://127.0.0.1:5330',
    },
  },
})
