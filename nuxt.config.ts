import { i18n } from './i18n'

// Origen del backend para la CSP (llamadas con $api y fotos de incidencias)
const apiOrigin = (() => {
  try {
    return new URL(process.env.NUXT_PUBLIC_API_BASE ?? '').origin
  } catch {
    return undefined
  }
})()

const KB = 1024
const ONE_MINUTE = 60_000
// nuxt-security deja pasar tokensPerInterval + 1 peticiones: la primera crea el contador sin descontar
const perMinute = (requests: number) => ({ tokensPerInterval: requests - 1, interval: ONE_MINUTE })
// Cuenta por IP y por regla: review-analyzer, menu-extract y menu-match tienen contadores distintos
const AI_RATE_LIMIT = perMinute(10)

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
    'nuxt-auth-utils',
    'nuxt-security'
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
  // Lucide se sirve en local, sin salto a api.iconify.design, que la CSP bloquea. Los iconos
  // usados van en el bundle del cliente: tras la hidratación no hay que pedirlos
  icon: {
    fallbackToApi: false,
    clientBundle: { scan: true }
  },
  // Cabeceras, CSP y límites de uso (SPEC 19). Los límites van aquí y en routeRules, no en cada ruta
  security: {
    headers: {
      contentSecurityPolicy: {
        'connect-src': [
          "'self'",
          ...(apiOrigin ? [apiOrigin] : []),
          'https://maps.googleapis.com',
          'https://*.gstatic.com'
        ],
        'img-src': [
          "'self'",
          'data:',
          'blob:',
          ...(apiOrigin ? [apiOrigin] : []),
          // Fotos de reclamaciones e incidencias: el backend las sirve desde S3 (pre y producción)
          'https://*.s3.eu-west-3.amazonaws.com',
          'https://maps.googleapis.com',
          'https://*.gstatic.com'
        ],
        // Solo el onerror que NuxtImg pone en SSR: this.setAttribute('data-error', 1)
        'script-src-attr': [
          "'unsafe-hashes'",
          "'sha256-bwK6T5wZVTANitXbrTsel7kl/PyCjCd/Dq5Qoz3imjM='"
        ],
        // Worker de pdfjs-dist (SPEC 20). Sin 'unsafe-eval': pdfjs va con isEvalSupported: false
        'worker-src': ["'self'", 'blob:']
      },
      // Google Maps valida la clave por Referer: con no-referrer fallaría al restringirla por dominio
      referrerPolicy: 'strict-origin-when-cross-origin',
      // /maps usa «Mi ubicación» y la pantalla completa del mapa; el resto, desactivado
      permissionsPolicy: {
        geolocation: ['self'],
        fullscreen: ['self']
      }
    },
    rateLimiter: perMinute(150),
    // Las entradas se validan con zod en cada ruta; el filtro rechazaría reseñas o contraseñas con < o >
    xssValidator: false,
    // Todo es del mismo origen: sin cabeceras CORS (por defecto el módulo envía Allow-Origin: *)
    corsHandler: false
  },
  routeRules: {
    '/api/ai/**': {
      security: {
        rateLimiter: AI_RATE_LIMIT,
        requestSizeLimiter: { maxRequestSizeInBytes: 100 * KB }
      }
    },
    // Hasta 6 JPEG de 500 KB en base64; 4,5 MB es el máximo de Vercel
    '/api/ai/menu-extract': {
      security: {
        rateLimiter: AI_RATE_LIMIT,
        requestSizeLimiter: { maxRequestSizeInBytes: 4_500_000 }
      }
    },
    // Una carta de 200 platos ronda los 50 KB
    '/api/ai/menu-match': {
      security: {
        rateLimiter: AI_RATE_LIMIT,
        requestSizeLimiter: { maxRequestSizeInBytes: 256 * KB }
      }
    }
  },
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
