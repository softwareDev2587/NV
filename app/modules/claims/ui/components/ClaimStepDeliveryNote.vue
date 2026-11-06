<template>
  <div>
    <h1 class="text-3xl leading-tight font-bold uppercase">{{ $t('claims.step1.title') }}</h1>
    <p class="text-muted mt-3">{{ $t('claims.step1.subtitle') }}</p>

    <form class="mt-8" @submit.prevent="emit('submit')">
      <div class="flex gap-3">
        <UFormField :label="$t('claims.step1.seriesLabel')" class="w-1/3">
          <UInput
            v-model="series"
            class="w-full"
            size="lg"
            :placeholder="$t('claims.step1.seriesPlaceholder')"
            :disabled="loading"
          />
        </UFormField>

        <UFormField :label="$t('claims.step1.numberLabel')" class="flex-1">
          <UInput
            v-model="number"
            class="w-full"
            size="lg"
            inputmode="numeric"
            :placeholder="$t('claims.step1.numberPlaceholder')"
            :disabled="loading"
          />
        </UFormField>
      </div>

      <UCollapsible class="mt-3">
        <UButton
          type="button"
          color="neutral"
          variant="link"
          size="sm"
          icon="i-lucide-circle-help"
          trailing-icon="i-lucide-chevron-down"
          class="px-0"
        >
          {{ $t('claims.step1.helpCta') }}
        </UButton>
        <template #content>
          <p class="text-muted pt-2 text-sm">{{ $t('claims.step1.helpText') }}</p>
        </template>
      </UCollapsible>

      <UButton
        type="submit"
        size="lg"
        block
        class="mt-4"
        :disabled="!canContinue"
        :loading="loading"
      >
        {{ $t('claims.step1.submitCta') }}
      </UButton>
    </form>

    <p v-if="useMocks" class="text-muted mt-3 text-xs">{{ $t('claims.step1.demoHint') }}</p>

    <div v-if="hasError" class="border-error bg-error/10 mt-6 rounded-xl border p-4">
      <div class="flex items-center gap-3">
        <UIcon name="i-lucide-package-x" class="text-error size-6 shrink-0" />
        <p class="font-semibold">{{ $t('claims.step1.errorTitle') }}</p>
      </div>
      <p class="text-muted mt-2 text-sm">{{ $t('claims.step1.errorSubtitle') }}</p>

      <div class="mt-4 flex flex-col gap-2">
        <UButton
          :to="`tel:${$t('claims.common.phoneHref')}`"
          color="neutral"
          variant="outline"
          icon="i-lucide-phone"
          block
        >
          {{ $t('claims.common.phone') }}
        </UButton>
        <UButton
          :to="`mailto:${$t('claims.common.email')}`"
          color="neutral"
          variant="outline"
          icon="i-lucide-mail"
          block
        >
          {{ $t('claims.common.emailCta') }}
        </UButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const series = defineModel<string>('series', {
  required: true,
  set: (value) => value.toUpperCase()
})
const number = defineModel<string>('number', { required: true })

const useMocks = useRuntimeConfig().public.useClaimMocks

defineProps<{
  loading: boolean
  hasError: boolean
  canContinue: boolean
}>()

const emit = defineEmits<{
  submit: []
}>()
</script>
