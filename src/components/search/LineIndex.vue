<script setup>
import LineBadge from '../common/LineBadge.vue'
import { domains, getPathStats, lineCourses } from '../../data/learningPaths.js'
import { useLearningStore } from '../../stores/learning.js'

/* 六條路線的總覽：每一站是一門課，上完的塗滿，正在上的是黃色 */
const learning = useLearningStore()
const states = { completed: 'done', 'in-progress': 'now' }
const lines = domains.map((d) => ({ ...d, stats: getPathStats(d.domain), stops: lineCourses(d.domain) }))
</script>

<template>
  <ul class="divide-y divide-line border-y border-line">
    <li v-for="l in lines" :key="l.domain">
      <router-link :to="{ name: 'search', query: { domain: l.domain } }" class="line" :style="{ '--line': l.color }">
        <LineBadge :line="l" :size="48" />
        <span class="name"><b>{{ l.label }}</b><span class="text-note text-ink-3">{{ l.stats.count }} 門課・{{ l.stats.hours }} 小時</span></span>
        <span class="track" aria-hidden="true"><i v-for="c in l.stops" :key="c.id" :class="states[learning.enrolledCourse(c.id)?.status]"></i></span>
        <i class="fa-solid fa-arrow-right arrow" aria-hidden="true"></i>
      </router-link>
    </li>
  </ul>
</template>

<style scoped>
.line { display: grid; grid-template-columns: 48px 1fr 20px; align-items: center; gap: 14px 18px; padding: 18px 0; }
.name b { display: block; font: 700 20px/1.4 var(--font-title); }
.track { position: relative; display: flex; grid-column: 1 / -1; justify-content: space-between; }
.track::before { content: ''; position: absolute; left: 6px; right: 6px; top: 6px; height: 6px; background: var(--line); }
.track i { position: relative; width: 18px; height: 18px; border: 5px solid var(--line); border-radius: 50%; background: #fff; }
.track i.done { background: var(--line); }
.track i.now { background: var(--color-sun); }
.arrow { grid-column: 3; grid-row: 1; transition: transform .15s ease; }
.line:hover b { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }
.line:hover .arrow { transform: translateX(4px); }
@media (min-width: 768px) {
  .line { grid-template-columns: 48px 190px 1fr 20px; padding: 20px 0; }
  .track { grid-column: 3; }
  .arrow { grid-column: 4; }
}
</style>
