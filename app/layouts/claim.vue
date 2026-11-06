<template>
  <div class="min-h-screen flex flex-col bg-default text-default">
    <header class="border-default border-b">
      <div class="relative mx-auto flex h-16 w-full max-w-2xl items-center justify-center px-4">
        <CompanyLogo />
        <UColorModeSwitch size="sm" class="absolute right-4" />
      </div>
    </header>

    <main class="flex flex-1 justify-center px-4">
      <div class="w-full max-w-2xl py-8">
        <slot />
      </div>
    </main>

    <footer class="border-default border-t">
      <div class="mx-auto flex w-full max-w-2xl flex-col gap-1 px-4 py-8">
        <p class="tracking-[0.2em]">{{ $t('claims.footer.company') }}</p>
        <ULink :href="`tel:${$t('claims.common.phoneHref')}`" class="text-lg font-bold" raw>
          {{ $t('claims.common.phone') }}
        </ULink>
        <ULink :href="`mailto:${$t('claims.common.email')}`" raw>
          {{ $t('claims.common.email') }}
        </ULink>
      </div>
    </footer>
  </div>
</template>
