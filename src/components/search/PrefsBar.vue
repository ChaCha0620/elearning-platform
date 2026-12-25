<script setup>
import { computed } from 'vue'
import { usePrefsDialog } from '../../composables/usePrefsDialog.js'
import { useProfileStore } from '../../stores/profile.js'
import { describePrefs } from '../../utils/fit.js'

/* 目前生效的選課條件；action 插槽放頁面自己的按鈕（例如重新診斷） */
const profile = useProfileStore()
const { openPrefs } = usePrefsDialog()
const items = computed(() => describePrefs(profile.prefs))
</script>

<template>
  <section aria-label="你的選課條件" class="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-[24px] bg-brand-soft px-5 py-5 md:px-7">
    <span class="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-[26px] text-brand max-sm:hidden"><AppIcon name="compass-duotone" /></span>
    <div class="min-w-0 flex-1 basis-[260px]">
      <h2 class="text-[17px] text-ink">你的選課條件</h2>
      <ul class="mt-2 flex flex-wrap gap-1.5">
        <li v-for="text in items" :key="text" class="rounded-full bg-white px-3 py-1.5 text-[14px] font-semibold leading-none text-brand-deep">{{ text }}</li>
      </ul>
    </div>
    <div class="flex shrink-0 flex-wrap gap-2">
      <slot />
      <button type="button" class="btn btn-primary btn-sm" @click="openPrefs()">修改條件</button>
    </div>
  </section>
</template>
