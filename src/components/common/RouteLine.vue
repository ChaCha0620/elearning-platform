<script setup>
import { computed } from 'vue'

/**
 * 路線圖：一條線、幾個站，每一站是一門課。全站用同一種畫法表示「先學什麼、再學什麼」。
 * 桌機橫向、手機直向。
 */
const props = defineProps({
  /** [{ course, state?: 'done' | 'current' }] */
  stops: { type: Array, required: true },
  color: { type: String, required: true },
  /** 終點的名稱，例如職務 */
  terminal: { type: String, default: '' }
})
const columns = computed(() => props.stops.length + (props.terminal ? 1 : 0))
</script>

<template>
  <ol class="route" :style="{ '--line': color, '--n': columns }">
    <li v-for="(s, i) in stops" :key="s.course.id" class="route-stop" :class="s.state && `is-${s.state}`" :style="{ '--i': i }">
      <span class="route-dot" aria-hidden="true"><i v-if="s.state === 'done'" class="fa-solid fa-check"></i></span>
      <router-link :to="{ name: 'courseDetail', params: { id: s.course.id } }" class="route-label">
        <b>{{ s.course.title }}</b>
        <span>{{ s.course.level }}・{{ s.course.hours }} 小時<template v-if="s.state === 'done'">・已完成</template><template v-else-if="s.state === 'current'">・進行中</template></span>
      </router-link>
    </li>
    <li v-if="terminal" class="route-stop is-terminal" :style="{ '--i': stops.length }">
      <span class="route-dot" aria-hidden="true"></span>
      <span class="route-label"><b>{{ terminal }}</b></span>
    </li>
  </ol>
</template>

<style scoped>
.route { display: grid; }
.route-stop { position: relative; display: grid; grid-template-columns: 26px 1fr; gap: 16px; padding-bottom: 24px; }
.route-stop:last-child { padding-bottom: 0; }
/* 站與站之間的線 */
.route-stop:not(:last-child)::before { content: ''; position: absolute; left: 10px; top: 13px; bottom: -13px; width: 6px; background: var(--line); }
.route-dot { position: relative; display: grid; place-items: center; width: 26px; height: 26px; border: 6px solid var(--line); border-radius: 50%; background: #fff; color: #fff; font-size: 12px; transition: transform .2s ease; }
.is-done .route-dot { background: var(--line); }
.is-current .route-dot { box-shadow: 0 0 0 5px color-mix(in srgb, var(--line) 25%, transparent); }
.is-terminal .route-dot { border-radius: 7px; background: var(--line); }
.route-stop:hover .route-dot { transform: scale(1.15); }
.route-label { display: block; min-width: 0; padding-top: 1px; }
.route-label b { display: block; font-size: 15px; line-height: 1.5; color: #111; }
.route-label span { display: block; margin-top: 2px; font-size: 13px; color: #5F6673; }
a.route-label:hover b { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }

@media (min-width: 1024px) {
  .route { grid-template-columns: repeat(var(--n), minmax(0, 1fr)); }
  .route-stop { display: block; padding: 0 20px 0 0; }
  .route-stop:not(:last-child)::before { left: 13px; right: -13px; top: 10px; bottom: auto; width: auto; height: 6px; }
  .route-label { margin-top: 16px; }
}

/* 換路線時，線從起點畫到終點，站依序出現 */
@media (prefers-reduced-motion: no-preference) {
  .route-stop { animation: stop-in .3s ease both; animation-delay: calc(var(--i) * 70ms); }
}
@keyframes stop-in { from { opacity: 0; } }
</style>
