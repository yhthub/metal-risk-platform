export default defineNuxtConfig({
  buildDir: '.nuxt',
  compatibilityDate: '2024-11-01',
  devtools: { enabled: process.env.NUXT_PUBLIC_CLINICAL_PREVIEW !== 'true' },
  runtimeConfig: {
    public: {
      apiBase: '',
      // 静态构建时显式开启公开演示；本地与私有部署默认保留访问检查。
      publicDemo: process.env.NUXT_PUBLIC_PUBLIC_DEMO === 'true',
      staticPlanPreview: false,
      cloudEdition: process.env.NUXT_PUBLIC_CLOUD_EDITION === 'true',
      clinicalPreview: process.env.NUXT_PUBLIC_CLINICAL_PREVIEW === 'true',
    },
  },

  // 仅本地开发代理，正式构建仍通过站点同源服务。
  nitro: {
    devProxy: process.env.NUXT_PUBLIC_CLINICAL_PREVIEW === 'true'
      ? { '/api': { target: 'http://127.0.0.1:6138/api', changeOrigin: false } }
      : {},
  },
  app: { head: { htmlAttrs: { lang: 'zh-CN' } } },

  modules: [
    '@element-plus/nuxt'
  ],

  elementPlus: {
    importStyle: 'css',
  },

  css: [
    '~/assets/css/app.css',
    '~/assets/css/responsive.css',
  ],

  future: {
    compatibilityVersion: 4,
  },

  // 对所有路由禁用 SSR（纯 SPA 模式）
  routeRules: {
    '/**': { ssr: false },
  },

  vite: {
    optimizeDeps: {
      include: ['element-plus', 'dayjs', '@element-plus/icons-vue', 'echarts'],
    },
  }
})
