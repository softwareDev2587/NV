<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-user" class="text-primary size-5" />
        <span class="font-semibold">{{ t('claims.incidents.detail.client.title') }}</span>
      </div>
    </template>

    <div class="flex items-center gap-3">
      <UAvatar :alt="client.name ?? client.businessName ?? ''" size="lg" />
      <div class="min-w-0">
        <p class="text-muted text-xs font-medium tracking-wide uppercase">
          {{ t('claims.incidents.detail.client.name') }}
        </p>
        <p class="truncate font-semibold">{{ client.name ?? '-' }}</p>
        <p class="text-muted mt-1 text-xs font-medium tracking-wide uppercase">
          {{ t('claims.incidents.detail.client.businessName') }}
        </p>
        <p class="text-muted truncate text-sm">{{ client.businessName ?? '-' }}</p>
      </div>
    </div>

    <div class="mt-6 space-y-4">
      <div>
        <p class="text-muted text-xs font-medium tracking-wide uppercase">
          {{ t('claims.incidents.detail.client.idClient') }}
        </p>
        <p class="mt-1 flex items-center gap-2 text-sm">
          <UIcon name="i-lucide-hash" class="text-muted size-4" />
          {{ client.idClient }}
        </p>
      </div>

      <div>
        <p class="text-muted text-xs font-medium tracking-wide uppercase">
          {{ t('claims.incidents.detail.client.cif') }}
        </p>
        <p class="mt-1 flex items-center gap-2 text-sm">
          <UIcon name="i-lucide-id-card" class="text-muted size-4" />
          {{ client.cif ?? '-' }}
        </p>
      </div>

      <div>
        <p class="text-muted text-xs font-medium tracking-wide uppercase">
          {{ t('claims.incidents.detail.client.email') }}
        </p>
        <template v-if="client.emails.length">
          <a
            v-for="email in client.emails"
            :key="email"
            :href="`mailto:${email}`"
            class="hover:text-primary mt-1 flex items-center gap-2 text-sm hover:underline"
          >
            <UIcon name="i-lucide-mail" class="text-muted size-4" />
            {{ email }}
          </a>
        </template>
        <p v-else class="mt-1 flex items-center gap-2 text-sm">
          <UIcon name="i-lucide-mail" class="text-muted size-4" />
          -
        </p>
      </div>

      <div>
        <p class="text-muted text-xs font-medium tracking-wide uppercase">
          {{ t('claims.incidents.detail.client.phone') }}
        </p>
        <a
          v-if="client.phone"
          :href="`tel:${phoneHref}`"
          class="hover:text-primary mt-1 flex items-center gap-2 text-sm hover:underline"
        >
          <UIcon name="i-lucide-phone" class="text-muted size-4" />
          {{ client.phone }}
        </a>
        <p v-else class="mt-1 flex items-center gap-2 text-sm">
          <UIcon name="i-lucide-phone" class="text-muted size-4" />
          -
        </p>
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

const phoneHref = computed(() => client.phone?.replace(/[^\d+]/g, '') ?? '')
</script>
