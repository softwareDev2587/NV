<template>
  <UButton
    type="button"
    color="neutral"
    variant="ghost"
    square
    :aria-label="open ? t('common.closeMenu') : t('common.openMenu')"
    :aria-expanded="open"
    @click="emit('toggle')"
  >
    <span class="relative block h-4 w-5" aria-hidden="true">
      <span
        class="absolute inset-x-0 top-[7px] h-0.5 rounded-full bg-current transition-all duration-300 ease-out motion-reduce:transition-none"
        :class="open ? 'rotate-45' : '-translate-y-[6px]'"
      />
      <span
        class="absolute inset-x-0 top-[7px] h-0.5 rounded-full bg-current transition-all duration-200 ease-out motion-reduce:transition-none"
        :class="open ? 'scale-x-0 opacity-0' : 'scale-x-100 opacity-100'"
      />
      <span
        class="absolute inset-x-0 top-[7px] h-0.5 rounded-full bg-current transition-all duration-300 ease-out motion-reduce:transition-none"
        :class="open ? '-rotate-45' : 'translate-y-[6px]'"
      />
    </span>
  </UButton>
</template>

<script setup lang="ts">
interface Props {
  open: boolean
}

defineProps<Props>()

const emit = defineEmits<{ toggle: [] }>()

const { t } = useI18n()
</script>
