<script setup>
import { instructorPhoto, getInstructor } from '../../data/instructors.js'

/** 九位講師的合照：後排四位、前排五位；滑鼠移到誰身上，誰就站高一點並顯示名字 */
const rows = [
  { people: ['黃冠廷', '周雅琪', '李柏翰', '許芷寧'], class: 'back' },
  { people: ['張美怡', '陳建宏', '林曉涵', '鄭宇翔', '王俊傑'], class: 'front' }
]
</script>

<template>
  <div class="lineup">
    <div v-for="row in rows" :key="row.class" class="row" :class="row.class">
      <router-link v-for="(name, i) in row.people" :key="name" :to="{ name: 'instructor', params: { id: getInstructor(name).id } }" class="person" :style="{ '--i': i }" tabindex="-1" aria-hidden="true">
        <img :src="instructorPhoto(name)" alt="" width="640" height="720" decoding="async" draggable="false" />
        <span class="name font-display">{{ name }}</span>
      </router-link>
    </div>
  </div>
</template>

<style scoped>
.lineup { position: relative; width: 100%; aspect-ratio: 700 / 400; }
.row { position: absolute; bottom: 0; left: 50%; display: flex; translate: -50% 0; }
.back { bottom: 24%; width: 74%; }
.front { width: 100%; }
.person { position: relative; flex: 1 1 0; min-width: 0; transition: translate 0.45s var(--ease-spring); animation: rise 0.7s var(--ease-out) backwards; animation-delay: calc(var(--i) * 60ms + 220ms); }
.back .person { animation-delay: calc(var(--i) * 60ms); }
/* 照片比站位寬，肩膀互相重疊，看起來才像一起拍的 */
.person img { width: 168%; max-width: none; margin-left: -34%; pointer-events: none; }
.name { position: absolute; bottom: 14%; left: 50%; z-index: 2; translate: -50% 6px; border-radius: 999px; background: #fff; padding: 9px 13px; font-size: 15px; line-height: 1; color: var(--color-ink); white-space: nowrap; opacity: 0; box-shadow: var(--shadow-lg); transition: opacity 0.2s, translate 0.3s var(--ease-out); pointer-events: none; }
@media (hover: hover) {
  .person:hover { translate: 0 -5%; z-index: 1; }
  .person:hover .name { opacity: 1; translate: -50% 0; }
}
@keyframes rise { from { opacity: 0; translate: 0 12%; } }
</style>
