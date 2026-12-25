<script setup>
import { computed, ref } from 'vue'
import CatArt from '../common/CatArt.vue'
import CountUp from '../common/CountUp.vue'
import DomainIcon from '../common/DomainIcon.vue'
import { getDomain } from '../../data/domains.js'

/** 分析完成：先給最高的兩個方向，其他四個也看得到分數，決定權在使用者 */
const props = defineProps({
  careers: { type: Array, required: true },
  picked: { type: String, required: true }
})
const emit = defineEmits(['pick', 'explore'])

const main = computed(() => props.careers.slice(0, 2))
const others = computed(() => props.careers.slice(2))
const current = computed(() => props.careers.find((c) => c.key === props.picked))
const showOthers = ref(others.value.some((c) => c.key === props.picked))
</script>

<template>
  <div>
    <div class="grid justify-items-center text-center">
      <CatArt pose="wow" burst class="pop w-[190px] md:w-[230px]" />
      <p class="-mt-1 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[14px] font-semibold leading-none text-(--deep) shadow-sm"><AppIcon name="sparkle-fill" class="text-[16px]" />天賦基因已解鎖</p>
      <h2 class="mt-4 text-[31px] leading-[1.3] text-ink md:text-[46px]">{{ current.personality.title }}</h2>
      <p class="mt-1 text-[15px] text-(--deep)" lang="en">{{ current.personality.titleEn }}</p>
      <p class="mt-3 max-w-[540px] text-pretty text-[16px] leading-[1.75] text-body">{{ current.personality.subtitle }}</p>
    </div>

    <div role="radiogroup" aria-label="選擇想深入的方向">
      <div class="mt-9 grid gap-5 md:grid-cols-2">
        <button v-for="path in main" :key="path.key" type="button" role="radio" :aria-checked="picked === path.key" class="group relative flex min-h-[290px] flex-col overflow-hidden rounded-[30px] p-6 text-left transition-[box-shadow,transform] duration-300 ease-(--ease-out) hover:-translate-y-1 md:p-8"
          :class="picked === path.key ? 'outline-[5px]! outline-(--d)! outline-solid! outline-offset-0!' : 'shadow-sm hover:shadow-lg'" :style="{ background: getDomain(path.key).theme.light, '--d': getDomain(path.key).color }" @click="emit('pick', path.key)">
          <span class="flex w-full items-center justify-between font-display text-[14px] leading-none">
            <span class="rounded-full bg-white px-3.5 py-2.5 text-ink">{{ path.tag }}</span>
            <span v-if="picked === path.key" class="flex items-center gap-1.5 rounded-full bg-(--d) px-3.5 py-2 text-white"><AppIcon name="check" class="text-[15px]" />選中</span>
          </span>
          <span class="mt-5 font-display text-[27px] leading-[1.3] text-ink">{{ path.title }}</span>
          <span class="text-[14px] text-body" lang="en">{{ path.titleEn }}</span>
          <span class="mt-2.5 max-w-[235px] text-[15px] leading-[1.65] text-body">{{ path.desc }}</span>
          <span class="mt-auto flex items-baseline gap-1.5 pt-5 font-display text-ink"><span class="text-[58px] leading-none" :style="{ color: getDomain(path.key).theme.deep }"><CountUp :value="path.match" /></span><span class="text-[22px]">%</span><span class="ml-1 font-sans text-[15px] text-body">適配度</span></span>
          <DomainIcon :domain="path.key" class="absolute -bottom-6 -right-6 size-[180px] transition-transform duration-500 ease-(--ease-spring) group-hover:-rotate-6 group-hover:scale-110 max-sm:size-[150px]" />
        </button>
      </div>

      <div class="mt-9 flex justify-center">
        <button type="button" class="btn btn-lg [--edge:var(--deep)] [--face:var(--c)] max-sm:w-full" @click="emit('explore')">探索此方向的課程<AppIcon name="arrow-right" /></button>
      </div>

      <!-- 其他方向一樣可以選 -->
      <div class="mt-3">
        <button v-if="!showOthers" type="button" class="dot-link mx-auto flex! text-(--deep)!" @click="showOthers = true">也看看其他 {{ others.length }} 個方向的適配度</button>
        <div v-else class="mt-4 grid gap-3 sm:grid-cols-2">
          <button v-for="path in others" :key="path.key" type="button" role="radio" :aria-checked="picked === path.key" class="flex items-center gap-3 rounded-[22px] bg-white py-2 pl-3 pr-5 text-left transition-shadow" :class="picked === path.key ? 'outline-4! outline-(--d)! outline-solid! outline-offset-0!' : 'shadow-sm hover:shadow-md'" :style="{ '--d': getDomain(path.key).color }" @click="emit('pick', path.key)">
            <DomainIcon :domain="path.key" class="size-[64px]" />
            <span class="min-w-0 flex-1 font-display text-[17px] text-ink">{{ path.title }}</span>
            <span class="font-display text-[20px] text-ink">{{ path.match }}%</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pop { animation: pop 0.7s var(--ease-spring) 0.15s both; }
@keyframes pop { from { opacity: 0; transform: translateY(40px) scale(0.6); } }
</style>
