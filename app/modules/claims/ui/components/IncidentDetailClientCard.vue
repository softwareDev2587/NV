<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-user" class="text-primary size-5" />
        <span class="font-semibold">{{ t('claims.incidents.detail.client.title') }}</span>
      </div>
    </template>

    <div class="min-w-0">
      <p class="truncate font-semibold">{{ client.name ?? client.businessName ?? '-' }}</p>
      <p v-if="client.name && client.businessName" class="text-muted truncate text-sm">
        {{ client.businessName }}
      </p>
    </div>

    <dl class="mt-4 space-y-3 text-sm">
      <div class="flex items-baseline justify-between gap-3">
        <dt class="text-muted shrink-0">{{ t('claims.incidents.detail.client.idClient') }}</dt>
        <dd class="tabular-nums">{{ client.idClient }}</dd>
      </div>
      <div class="flex items-baseline justify-between gap-3">
        <dt class="text-muted shrink-0">{{ t('claims.incidents.detail.client.cif') }}</dt>
        <dd>{{ client.cif ?? '-' }}</dd>
      </div>
    </dl>

    <USeparator class="my-4" />

    <ul v-if="contacts.length" class="space-y-1">
      <li v-for="contact in contacts" :key="contact.href" class="flex items-center gap-1">
        <a
          :href="contact.href"
          class="hover:text-primary focus-visible:ring-primary -mx-1 flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 py-1.5 text-sm hover:underline focus-visible:ring-2 focus-visible:outline-none"
        >
          <UIcon :name="contact.icon" class="text-muted size-4 shrink-0" />
          <span class="sr-only">{{ contact.label }}:</span>
          <span class="truncate">{{ contact.value }}</span>
        </a>
        <UButton
          icon="i-lucide-copy"
          color="neutral"
          variant="ghost"
          size="xs"
          :aria-label="t('claims.incidents.detail.client.copy', { value: contact.value })"
          @click="copy(contact.value)"
        />
      </li>
    </ul>
    <p v-else class="text-muted text-sm">-</p>
  </UCard>
</template>

<script setup lang="ts">
import type { IncidentDetail } from '../../domain'

const { client } = defineProps<{
  client: IncidentDetail['client']
}>()

const { t } = useI18n()
const toast = useToast()

const phoneHref = computed(() => client.phone?.replace(/[^\d+]/g, '') ?? '')

const contacts = computed(() => [
  ...client.emails.map((email) => ({
    href: `mailto:${email}`,
    icon: 'i-lucide-mail',
    label: t('claims.incidents.detail.client.email'),
    value: email
  })),
  ...(client.phone
    ? [
        {
          href: `tel:${phoneHref.value}`,
          icon: 'i-lucide-phone',
          label: t('claims.incidents.detail.client.phone'),
          value: client.phone
        }
      ]
    : [])
])

const copy = async (value: string) => {
  try {
    await navigator.clipboard.writeText(value)
    toast.add({ title: t('claims.incidents.detail.client.copied'), color: 'success' })
  } catch {
    // Sin permisos de portapapeles: el enlace sigue disponible
  }
}
</script>
