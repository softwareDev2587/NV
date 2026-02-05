<template>
  <div v-if="reviews?.length" class="space-y-6">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-xl font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
        <UIcon name="i-heroicons-chat-bubble-left-right" class="w-6 h-6 text-primary-500" />
        Reseñas
      </h3>
      <UBadge variant="subtle" size="sm">{{ reviews.length }} opiniones</UBadge>
    </div>

    <div class="grid gap-4 md:grid-cols-1">
      <UCard
        v-for="(review, index) in reviews"
        :key="index"
        :ui="{
          body: { padding: 'p-0 sm:p-0' },
          ring: '',
          shadow: 'shadow-sm hover:shadow-md transition-shadow'
        }"
        class="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl overflow-hidden"
      >
        <div class="p-5">
          <!-- Header -->
          <div class="flex items-start justify-between mb-3">
            <div class="flex items-center gap-3">
              <UAvatar
                :src="review.authorAttribution?.photoUri"
                :alt="review.authorAttribution?.displayName || review.name"
                size="md"
                class="ring-2 ring-white dark:ring-gray-800 shadow-sm"
              />
              <div>
                <div class="font-bold text-gray-900 dark:text-white text-sm">
                  {{ review.authorAttribution?.displayName || 'Usuario de Google' }}
                </div>
                <div class="text-xs text-gray-500 dark:text-gray-400">
                  {{ review.relativePublishTimeDescription }}
                </div>
              </div>
            </div>

            <div class="flex items-center bg-gray-50 dark:bg-gray-800 px-2 py-1 rounded-lg">
              <span class="font-bold text-gray-900 dark:text-white mr-1">{{ review.rating }}</span>
              <UIcon name="i-heroicons-star-20-solid" class="w-4 h-4 text-yellow-400" />
            </div>
          </div>

          <!-- Content -->
          <div class="text-gray-600 dark:text-gray-300 text-sm leading-relaxed whitespace-pre-line">
            {{ review.originalText?.text || review.text?.text }}
          </div>
        </div>
      </UCard>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Place } from '../../domain/Place'

defineProps<{
  reviews?: Place['reviews']
}>()
</script>
