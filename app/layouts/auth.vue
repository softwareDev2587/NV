<template>
  <main class="grid min-h-dvh bg-default lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
    <aside class="auth-brand hidden flex-col justify-between bg-cosec-950 p-12 lg:flex">
      <NuxtImg
        src="/company-logo-negative.png"
        :alt="$t('auth.login.logoAlt')"
        class="w-56 object-contain"
      />
      <h2
        class="max-w-xs text-4xl font-bold leading-none tracking-tight text-balance text-copri-300 uppercase"
      >
        {{ $t('auth.login.panelTitle') }}
      </h2>
    </aside>
    <section class="flex items-center justify-center px-6 py-12">
      <slot />
    </section>
  </main>
</template>

<style scoped>
/* Muescas de talón de albarán en el borde del panel de marca */
.auth-brand {
  position: relative;
}

.auth-brand::after {
  content: '';
  position: absolute;
  inset-block: 0;
  inset-inline-end: -7px;
  width: 14px;
  background-image: radial-gradient(circle, var(--ui-bg) 5px, transparent 5.5px);
  background-size: 14px 28px;
  background-position: center 14px;
}
</style>
