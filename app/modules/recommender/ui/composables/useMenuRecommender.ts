import type { FetchError } from 'ofetch'
import { RECOMMENDER_MAX_PHOTOS, type MenuAnalysis, type Recommendation } from '../../domain'
import { recommenderRepository } from '../../infra'
import { compressImage } from '../utils/compressImage'

export type RecommenderStatus =
  'idle' | 'reading' | 'matching' | 'done' | 'notMenu' | 'noProducts' | 'error'

export type RecommenderPhoto = {
  id: string
  previewUrl: string
  data: string
}

const ERROR_MESSAGES: Record<number, string> = {
  401: 'recommender.errors.session',
  403: 'recommender.errors.forbidden'
}

export const useMenuRecommender = () => {
  const { showError } = useErrorToast()
  const repository = recommenderRepository()
  const budgetPreload = useBudgetPreload()

  const status = ref<RecommenderStatus>('idle')
  const photos = ref<RecommenderPhoto[]>([])
  const processingPhotos = ref(false)
  const recommendation = ref<Recommendation | null>(null)
  const selectedIds = ref<Set<string>>(new Set())

  const analyzing = computed(() => status.value === 'reading' || status.value === 'matching')
  const canEditPhotos = computed(() => !analyzing.value && !processingPhotos.value)
  const canAddPhotos = computed(
    () => canEditPhotos.value && photos.value.length < RECOMMENDER_MAX_PHOTOS
  )
  const selectedProducts = computed(
    () =>
      recommendation.value?.items
        .filter((item) => selectedIds.value.has(item.product.id))
        .map((item) => item.product) ?? []
  )

  const addPhotos = async (files: File[]) => {
    if (!canAddPhotos.value) return
    processingPhotos.value = true
    try {
      for (const file of files.slice(0, RECOMMENDER_MAX_PHOTOS - photos.value.length)) {
        try {
          const { blob, data } = await compressImage(file)
          photos.value.push({
            id: crypto.randomUUID(),
            previewUrl: URL.createObjectURL(blob),
            data
          })
        } catch {
          showError('recommender.photos.processError')
        }
      }
    } finally {
      processingPhotos.value = false
    }
  }

  const removePhoto = (id: string) => {
    if (!canEditPhotos.value) return
    const photo = photos.value.find((item) => item.id === id)
    if (photo) URL.revokeObjectURL(photo.previewUrl)
    photos.value = photos.value.filter((item) => item.id !== id)
  }

  const finish = (result: Recommendation) => {
    recommendation.value = result
    selectedIds.value = new Set(
      result.items.filter((item) => item.kind === 'direct').map((item) => item.product.id)
    )
    status.value = result.items.length ? 'done' : 'noProducts'
  }

  // Extracción de platos y familias, y después casado con los productos de esas familias.
  // Las fotos se conservan siempre, también si falla.
  const analyze = async () => {
    if (!photos.value.length || analyzing.value) return
    recommendation.value = null
    selectedIds.value = new Set()
    status.value = 'reading'
    try {
      const analysis: MenuAnalysis = await repository.analyzeMenu({
        images: photos.value.map((photo) => ({ mediaType: 'image/jpeg', data: photo.data }))
      })
      if (!analysis.isMenu || !analysis.dishes.length) {
        status.value = 'notMenu'
        return
      }
      if (!analysis.categoryIds.length) {
        status.value = 'noProducts'
        return
      }

      status.value = 'matching'
      finish(
        await repository.matchMenu(
          {
            cuisine: analysis.cuisine,
            dishes: analysis.dishes,
            categoryIds: analysis.categoryIds
          },
          analysis
        )
      )
    } catch (err) {
      const error = err as FetchError
      showError(
        ERROR_MESSAGES[error.statusCode ?? error.response?.status ?? 0] ??
          'recommender.errors.failed'
      )
      status.value = 'error'
    }
  }

  const toggleSelection = (productId: string) => {
    const next = new Set(selectedIds.value)
    if (!next.delete(productId)) next.add(productId)
    selectedIds.value = next
  }

  // «Probar con otras fotos»: vuelve al paso de fotos conservándolas
  const backToPhotos = () => {
    recommendation.value = null
    selectedIds.value = new Set()
    status.value = 'idle'
  }

  // «Nueva carta»: vuelve al paso de fotos sin fotos
  const reset = () => {
    photos.value.forEach((photo) => URL.revokeObjectURL(photo.previewUrl))
    photos.value = []
    backToPhotos()
  }

  const createBudget = async () => {
    if (!selectedProducts.value.length) return
    budgetPreload.set(selectedProducts.value)
    await navigateTo('/budgets/new?from=recommender')
  }

  onBeforeUnmount(() => photos.value.forEach((photo) => URL.revokeObjectURL(photo.previewUrl)))

  return {
    status,
    photos,
    processingPhotos,
    recommendation,
    selectedIds,
    selectedProducts,
    analyzing,
    canEditPhotos,
    canAddPhotos,
    addPhotos,
    removePhoto,
    analyze,
    retry: analyze,
    toggleSelection,
    backToPhotos,
    reset,
    createBudget
  }
}
