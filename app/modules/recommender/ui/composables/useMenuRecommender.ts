import { useBudgetPreload } from '~/modules/budgets'
import { getErrorStatus } from '~/modules/shared/utils/errors'
import {
  emptyRecommenderContext,
  RECOMMENDER_MAX_PHOTOS,
  type MenuAnalysis,
  type RecommenderContext,
  type Recommendation,
  type RecommendationKind
} from '../../domain'
import { buildRecommenderContextCommand, recommenderRepository } from '../../infra'
import { compressImage, type EncodedImage } from '../utils/compressImage'
import { PdfTooLargeError, renderPdfPages } from '../utils/pdfToImages'

export type RecommenderStatus =
  'idle' | 'questionnaire' | 'reading' | 'matching' | 'done' | 'notMenu' | 'noProducts' | 'error'

export type RecommenderPhoto = {
  id: string
  previewUrl: string
  data: string
  origin: 'photo' | 'pdf'
  // Nº de página del PDF; null en las fotos
  page: number | null
}

const ERROR_MESSAGES: Record<number, string> = {
  401: 'recommender.errors.session',
  403: 'recommender.errors.forbidden',
  429: 'recommender.errors.rateLimit'
}

export const useMenuRecommender = () => {
  const { showError } = useErrorToast()
  const toast = useToast()
  const { t } = useI18n()
  const repository = recommenderRepository()
  const budgetPreload = useBudgetPreload()

  const status = ref<RecommenderStatus>('idle')
  const photos = ref<RecommenderPhoto[]>([])
  const processingPhotos = ref(false)
  const recommendation = ref<Recommendation | null>(null)
  const selectedIds = ref<Set<string>>(new Set())
  // Cuestionario del cliente: solo en memoria, se vacía con «Nueva carta» (RN-R05)
  const context = ref<RecommenderContext>(emptyRecommenderContext())
  // Análisis en curso; se aborta con «Cancelar» o al salir de la página
  let controller: AbortController | null = null

  const analyzing = computed(() => status.value === 'reading' || status.value === 'matching')
  const canEditPhotos = computed(() => !analyzing.value && !processingPhotos.value)
  const freeSlots = computed(() => RECOMMENDER_MAX_PHOTOS - photos.value.length)
  const canAddPhotos = computed(() => canEditPhotos.value && freeSlots.value > 0)
  const selectedProducts = computed(
    () =>
      recommendation.value?.items
        .filter((item) => selectedIds.value.has(item.product.id))
        .map((item) => item.product) ?? []
  )

  const pushImage = (
    image: EncodedImage,
    origin: RecommenderPhoto['origin'],
    page: number | null
  ) =>
    photos.value.push({
      id: crypto.randomUUID(),
      previewUrl: URL.createObjectURL(image.blob),
      data: image.data,
      origin,
      page
    })

  const addPhotos = async (files: File[]) => {
    if (!canAddPhotos.value) return
    processingPhotos.value = true
    try {
      for (const file of files.slice(0, freeSlots.value)) {
        try {
          pushImage(await compressImage(file), 'photo', null)
        } catch {
          showError('recommender.photos.processError')
        }
      }
    } finally {
      processingPhotos.value = false
    }
  }

  // Cada página cuenta como una foto. Si el PDF no es válido no se añade ninguna.
  const addPdf = async (file: File) => {
    if (!canAddPhotos.value) return
    processingPhotos.value = true
    try {
      const { pages, totalPages } = await renderPdfPages(file, freeSlots.value)
      pages.forEach((image) => pushImage(image, 'pdf', image.page))
      if (pages.length < totalPages) {
        toast.add({
          title: t('recommender.photos.pdfPagesSkipped', { n: pages.length, total: totalPages }),
          color: 'warning',
          icon: 'i-lucide-circle-alert'
        })
      }
    } catch (err) {
      showError(
        err instanceof PdfTooLargeError
          ? 'recommender.photos.pdfTooLarge'
          : 'recommender.photos.pdfError'
      )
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
  // Las fotos se conservan siempre, también si falla o se cancela.
  const analyze = async () => {
    if (!photos.value.length || analyzing.value) return
    recommendation.value = null
    selectedIds.value = new Set()
    status.value = 'reading'
    const current = new AbortController()
    controller = current
    const contextCommand = buildRecommenderContextCommand(context.value)
    try {
      const analysis: MenuAnalysis = await repository.analyzeMenu(
        {
          images: photos.value.map((photo) => ({ mediaType: 'image/jpeg', data: photo.data })),
          context: contextCommand
        },
        current.signal
      )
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
            categoryIds: analysis.categoryIds,
            context: contextCommand
          },
          analysis,
          current.signal
        )
      )
    } catch (err) {
      // Cancelado: cancel() ya ha vuelto al paso de fotos
      if (current.signal.aborted) return
      showError(ERROR_MESSAGES[getErrorStatus(err) ?? 0] ?? 'recommender.errors.failed')
      status.value = 'error'
    } finally {
      if (controller === current) controller = null
    }
  }

  // «Cancelar»: aborta la petición en curso y vuelve al paso de fotos conservándolas
  const cancel = () => {
    if (!analyzing.value) return
    controller?.abort()
    controller = null
    status.value = 'idle'
  }

  const toggleSelection = (productId: string) => {
    const next = new Set(selectedIds.value)
    if (!next.delete(productId)) next.add(productId)
    selectedIds.value = next
  }

  const idsOfKind = (kind: RecommendationKind) =>
    recommendation.value?.items
      .filter((item) => item.kind === kind)
      .map((item) => item.product.id) ?? []

  const selectAll = (kind: RecommendationKind) => {
    selectedIds.value = new Set([...selectedIds.value, ...idsOfKind(kind)])
  }

  const deselectAll = (kind: RecommendationKind) => {
    const ids = new Set(idsOfKind(kind))
    selectedIds.value = new Set([...selectedIds.value].filter((id) => !ids.has(id)))
  }

  const discardResult = (next: RecommenderStatus) => {
    recommendation.value = null
    selectedIds.value = new Set()
    status.value = next
  }

  // «Continuar»: de las fotos al cuestionario
  const goToQuestionnaire = () => {
    if (!photos.value.length || !canEditPhotos.value) return
    discardResult('questionnaire')
  }

  // «Editar contexto»: vuelve al cuestionario con fotos y respuestas, sin el resultado
  const editContext = () => discardResult('questionnaire')

  // «Probar con otras fotos» y «Volver a las fotos»: vuelve al paso de fotos conservando
  // fotos y respuestas
  const backToPhotos = () => discardResult('idle')

  // «Nueva carta»: vuelve al paso de fotos sin fotos ni respuestas
  const reset = () => {
    photos.value.forEach((photo) => URL.revokeObjectURL(photo.previewUrl))
    photos.value = []
    context.value = emptyRecommenderContext()
    backToPhotos()
  }

  const createBudget = async () => {
    if (!selectedProducts.value.length) return
    budgetPreload.set(selectedProducts.value)
    await navigateTo('/budgets/new?from=recommender')
  }

  onBeforeUnmount(() => {
    // Salir de la página también aborta el análisis
    controller?.abort()
    photos.value.forEach((photo) => URL.revokeObjectURL(photo.previewUrl))
  })

  return {
    status,
    photos,
    processingPhotos,
    recommendation,
    selectedIds,
    selectedProducts,
    context,
    analyzing,
    canEditPhotos,
    canAddPhotos,
    addPhotos,
    addPdf,
    removePhoto,
    analyze,
    retry: analyze,
    cancel,
    toggleSelection,
    selectAll,
    deselectAll,
    goToQuestionnaire,
    editContext,
    backToPhotos,
    reset,
    createBudget
  }
}
