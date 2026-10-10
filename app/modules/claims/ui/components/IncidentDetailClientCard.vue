<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-user" class="text-primary size-5" />
        <span class="font-semibold">{{ t('claims.incidents.detail.client.title') }}</span>
      </div>
    </template>

    <div class="flex items-center gap-3">
      <UAvatar :alt="client.name" size="lg" />
      <div class="min-w-0">
        <p class="truncate font-semibold">{{ client.name }}</p>
        <p class="text-muted truncate text-sm">{{ client.companyName }}</p>
      </div>
    </div>

    <div class="mt-6 space-y-4">
      <div>
        <p class="text-muted text-xs font-medium tracking-wide uppercase">
          {{ t('claims.incidents.detail.client.reference') }}
        </p>
        <p class="mt-1 flex items-center gap-2 text-sm">
          <UIcon name="i-lucide-hash" class="text-muted size-4" />
          {{ client.reference }}
        </p>
      </div>

      <div>
        <p class="text-muted text-xs font-medium tracking-wide uppercase">
          {{ t('claims.incidents.detail.client.email') }}
        </p>
        <a
          :href="`mailto:${client.email}`"
          class="hover:text-primary mt-1 flex items-center gap-2 text-sm hover:underline"
        >
          <UIcon name="i-lucide-mail" class="text-muted size-4" />
          {{ client.email }}
        </a>
      </div>

      <div>
        <p class="text-muted text-xs font-medium tracking-wide uppercase">
          {{ t('claims.incidents.detail.client.phone') }}
        </p>
        <a
          :href="`tel:${phoneHref}`"
          class="hover:text-primary mt-1 flex items-center gap-2 text-sm hover:underline"
        >
          <UIcon name="i-lucide-phone" class="text-muted size-4" />
          {{ client.phoneNumber }}
        </a>
      </div>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import type { IncidentDetail } from '../../domain'

const { client } = defineProps<{
  client: IncidentDetail['client']
}>()

const { t } = useI18n()

const phoneHref = computed(() => client.phoneNumber.replace(/[^\d+]/g, ''))
</script>
