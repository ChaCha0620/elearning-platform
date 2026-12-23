<script setup>
import { nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { dashboardNav } from '../../data/dashboardNav.js'

const route = useRoute()

/* 窄螢幕的選單比畫面寬，換頁後把目前這一項捲到中間 */
const nav = ref(null)
watch(() => route.name, () => nextTick(() => {
  const el = nav.value?.querySelector('[aria-current]')
  if (el) nav.value.scrollTo({ left: el.offsetLeft - (nav.value.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' })
}), { immediate: true })
</script>

<template>
  <!-- 桌面在內容左邊；較窄的螢幕是頁首下方可以左右滑的一排 -->
  <aside class="no-print sticky top-16 z-20 -mx-5 border-b border-line bg-white md:-mx-10 lg:top-24 lg:mx-0 lg:self-start lg:border-0">
    <nav ref="nav" aria-label="學習中心" class="relative flex gap-6 overflow-x-auto px-5 [scrollbar-width:none] md:px-10 lg:flex-col lg:gap-0 lg:px-0">
      <router-link v-for="item in dashboardNav" :key="item.route" :to="{ name: item.route }" :aria-current="route.name === item.route ? 'page' : undefined" class="item">{{ item.label }}</router-link>
    </nav>
  </aside>
</template>

<style scoped>
.item { flex-shrink: 0; border-bottom: 3px solid transparent; padding: 12px 0 9px; color: var(--color-ink-2); transition: color .15s; }
.item:hover { color: var(--color-ink); }
.item[aria-current] { border-color: var(--color-ink); font-weight: 700; color: var(--color-ink); }
/* 桌面畫成一條直線，目前這一頁是停靠的站 */
@media (min-width: 1024px) {
  .item { position: relative; border: 0; padding: 10px 0 10px 30px; }
  .item::before { content: ''; position: absolute; left: 6px; top: 0; bottom: 0; width: 4px; background: var(--color-line); }
  .item:first-child::before { top: 50%; }
  .item:last-child::before { bottom: 50%; }
  .item[aria-current]::after { content: ''; position: absolute; left: 0; top: 50%; width: 16px; height: 16px; margin-top: -8px; border: 4px solid var(--color-ink); border-radius: 50%; background: var(--color-sun); }
}
</style>
