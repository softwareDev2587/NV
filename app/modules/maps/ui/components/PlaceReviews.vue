<template>
  <section class="space-y-4">
    <div class="flex items-start justify-between gap-4">
      <div>
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white">
          {{ t('mapsPage.reviews.title') }}
        </h3>
        <p class="text-sm text-gray-500 dark:text-gray-400">
          {{ t('mapsPage.reviews.subtitle') }}
        </p>
      </div>
      <div class="flex items-center gap-3">
        <UBadge color="primary" variant="subtle" class="gap-1">
          <UIcon name="i-mdi-google" class="w-4 h-4" />
          <span>Google</span>
        </UBadge>
        <p v-if="userRatingCount" class="text-xs text-gray-500 dark:text-gray-400">
          {{ t('mapsPage.reviews.googleCount', { count: userRatingCount }) }}
        </p>
      </div>
    </div>

    <div v-if="loading" class="space-y-3">
      <USkeleton v-for="n in 3" :key="n" class="h-24 w-full" />
    </div>

    <div v-else-if="displayedReviews.length" class="space-y-3">
      <UCard
        v-for="(review, index) in displayedReviews"
        :key="getReviewKey(review, index)"
        class="border border-gray-200/70 dark:border-gray-800/80"
      >
        <div class="flex gap-4">
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700 text-sm font-semibold"
          >
            {{ getInitials(review.author) }}
          </div>
          <div class="flex-1">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="font-semibold text-gray-900 dark:text-white">
                  {{ review.author || t('mapsPage.reviews.anonymous') }}
                </p>
                <p class="text-xs text-gray-500 dark:text-gray-400">
                  {{ getReviewDateLabel(review) }}
                </p>
              </div>
              <UBadge color="warning" variant="subtle" class="gap-1">
                <UIcon name="i-heroicons-star-20-solid" class="h-4 w-4 text-yellow-500" />
                <span>{{ formatRating(review.rating) }}</span>
              </UBadge>
            </div>
            <p
              class="mt-2 text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-line"
            >
              {{ review.text || t('mapsPage.reviews.noComment') }}
            </p>
          </div>
        </div>
      </UCard>
    </div>

    <div v-else class="flex items-center gap-2 text-gray-500 dark:text-gray-400">
      <UIcon name="i-heroicons-chat-bubble-left-right" class="h-5 w-5" />
      <span class="text-sm">{{ t('mapsPage.reviews.empty') }}</span>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { PlaceReview } from '../../domain'
import { formatDate } from '~/modules/shared/utils/date'

const props = withDefaults(
  defineProps<{
    reviews: PlaceReview[]
    loading?: boolean
    maxItems?: number
    userRatingCount?: number
  }>(),
  {
    reviews: () => [],
    loading: false,
    maxItems: 6,
    userRatingCount: 0
  }
)

const { t } = useI18n()

const displayedReviews = computed(() => props.reviews.slice(0, props.maxItems))

const formatRating = (rating: number) => {
  if (!Number.isFinite(rating)) return '-'
  return rating.toFixed(1)
}

const getInitials = (author?: string) => {
  if (!author) return 'G'
  const parts = author.trim().split(' ').filter(Boolean)
  const initials = parts
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
  return initials.toUpperCase() || 'G'
}

const getReviewDateLabel = (review: PlaceReview) => {
  if (review.relativePublishTimeDescription) return review.relativePublishTimeDescription
  return formatDate(review.publishTime)
}

const getReviewKey = (review: PlaceReview, index: number) => {
  const time = review.publishTime instanceof Date ? review.publishTime.getTime() : index
  return `${review.author || 'review'}-${time}-${index}`
}
</script>
