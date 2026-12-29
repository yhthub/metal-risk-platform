export default defineNuxtConfig({
  buildDir: '.nuxt',
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },
  app: {
    head: {
      meta: [
        { name: 'color-scheme', content: 'light' },
        { name: 'theme-color', content: '#03060d' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Noto+Sans+SC:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap',
        },
      ],
    },
  },
  runtimeConfig: {
    public: {
      apiBase: '',
      // 静态构建时显式开启公开演示；本地与私有部署默认保留访问检查。
      publicDemo: process.env.NUXT_PUBLIC_PUBLIC_DEMO === 'true',
    },
  },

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
