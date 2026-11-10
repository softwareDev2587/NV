import { i18n } from './i18n'
// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  app: {
    pageTransition: { name: 'page', mode: 'out-in' }
  },
  modules: [
    '@nuxt/eslint',
    '@nuxt/image',
    '@nuxt/ui',
    '@nuxtjs/i18n',
    '@nuxt/icon',
    'nuxt-auth-utils'
  ],
  css: ['~/assets/css/main.css'],

  components: [
    {
      path: '~/modules',
      pattern: '**/components/**/*.vue',
      pathPrefix: false
    },
    '~/components'
  ],
  imports: {
    dirs: ['~/app/composables', '~/modules/**/composables/**']
  },
  i18n,
  nitro: {
    // Las rutas de IA con fotos tardan más que el valor por defecto de Vercel (SPEC 18)
    vercel: {
      functions: {
        maxDuration: 90
      }
    }
  },
  runtimeConfig: {
    googleGenerativeAiApiKey: '',
    openrouterApiKey: '',
    public: {
      apiBase: '',
      googleMapsApiKey: '',
      useClaimMocks: false
    }
  }
})
