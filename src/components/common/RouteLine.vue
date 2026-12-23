<script setup>
import { computed } from 'vue'
import PhraseText from './PhraseText.js'
import { getStation } from '../../data/learningPaths.js'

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
        <em>{{ getStation(s.course.id).code }}</em><b><PhraseText :text="s.course.title" /></b>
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
.route-stop { position: relative; display: grid; grid-template-columns: 28px 1fr; gap: 16px; padding-bottom: 26px; }
.route-stop:last-child { padding-bottom: 0; }
/* 站與站之間的線 */
.route-stop:not(:last-child)::before { content: ''; position: absolute; left: 10px; top: 14px; bottom: -14px; width: 8px; background: var(--line); transform-origin: top left; }
.route-dot { position: relative; display: grid; place-items: center; width: 28px; height: 28px; border: 7px solid var(--line); border-radius: 50%; background: #fff; color: #fff; font-size: 13px; transition: transform .15s ease; }
.is-done .route-dot { background: var(--line); }
/* 黃色＝你在這裡 */
.is-current .route-dot { background: var(--color-sun); }
.is-terminal .route-dot { border-radius: 8px; background: var(--line); }
.route-stop:hover .route-dot { transform: scale(1.15); }
.route-label { display: block; min-width: 0; }
.route-label em { display: block; font: 700 13px/1.6 var(--font-title); color: var(--line); font-variant-numeric: tabular-nums; }
.route-label b { display: block; line-height: 1.5; font-size: 16px; }
.is-terminal b { padding-top: 2px; font-family: var(--font-title); font-size: 17px; }
.route-label > span { display: block; margin-top: 2px; font-size: 13px; color: var(--color-ink-3); }
a.route-label:hover b { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }

@media (min-width: 1024px) {
  .route { grid-template-columns: repeat(var(--n), minmax(0, 1fr)); }
  .route-stop { display: block; padding: 0 20px 0 0; }
  .route-stop:not(:last-child)::before { left: 14px; right: -14px; top: 10px; bottom: auto; width: auto; height: 8px; }
  .route-label { margin-top: 14px; }
}

/* 換路線時，線從起點畫到終點，站依序出現 */
@media (prefers-reduced-motion: no-preference) {
  .route-stop::before { animation: draw .22s linear both; animation-delay: calc(var(--i) * 90ms); }
  .route-dot, .route-label { animation: stop-in .25s ease both; animation-delay: calc(var(--i) * 90ms); }
}
@keyframes stop-in { from { opacity: 0; } }
@keyframes draw { from { transform: scale(0); } }
</style>
