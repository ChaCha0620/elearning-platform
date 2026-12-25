<script setup>
import CatArt from './CatArt.vue'
import DotCat from './DotCat.vue'
import PopCat from './PopCat.vue'
import { cats } from '../../data/cats.js'

/** 站上的貓：滑鼠移上去才動，不然一整頁會太吵。筷子貓和啵啵貓可以按 */
const own = { dot: DotCat, pop: PopCat }
const tints = ['bg-brand-soft', 'bg-warn-soft', 'bg-ok-soft', 'bg-[#efe8ff]']
</script>

<template>
  <ul class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4">
    <li v-for="(cat, pose, i) in cats" :key="pose" class="overflow-hidden rounded-[22px] p-3 pb-4 text-center" :class="tints[(i + Math.floor(i / 4)) % 4]">
      <component :is="own[pose] || CatArt" v-bind="pose === 'dot' ? { quiet: true } : pose === 'pop' ? {} : { pose, still: true }" class="relative mx-auto block w-[128px]" />
      <h3 class="mt-2 text-[17px] leading-[1.35] text-ink">{{ cat.name }}</h3>
      <p class="mt-0.5 text-balance text-[13px] leading-[1.5] text-body">{{ cat.meme }}</p>
      <p class="mt-1 text-balance text-[13px] leading-[1.5] text-mute">{{ cat.at }}</p>
    </li>
  </ul>
</template>
