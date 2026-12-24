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
  <section aria-label="你的選課條件" class="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-[#D5DFEA] bg-gradient-to-r from-[#EEF2F7] to-[#F8F9FA] px-5 py-4 md:px-6">
    <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#1B3A5C]/10 text-lg max-sm:hidden">🧭</span>
    <div class="min-w-0 flex-1 basis-[260px]">
      <h2 class="text-[13px] font-bold text-[#111]">你的選課條件</h2>
      <ul class="mt-1.5 flex flex-wrap gap-1.5">
        <li v-for="text in items" :key="text" class="rounded-full border border-[#C9D6E4] bg-white px-2.5 py-1 text-[12px] font-medium leading-none text-[#1B3A5C]">{{ text }}</li>
      </ul>
    </div>
    <div class="flex shrink-0 gap-2">
      <slot />
      <button type="button" class="min-h-10 rounded-lg bg-[#1B3A5C] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#17314d]" @click="openPrefs()">修改條件</button>
    </div>
  </section>
</template>
