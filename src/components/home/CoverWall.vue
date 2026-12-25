<script setup>
import { computed, ref } from 'vue'
import CourseArt from '../common/CourseArt.vue'
import DomainIcon from '../common/DomainIcon.vue'
import LevelDots from '../common/LevelDots.vue'
import { useReveal } from '../../composables/useReveal.js'
import { courses, formatPrice, levels } from '../../data/courses.js'
import { domains } from '../../data/domains.js'
import { rememberCover } from '../../utils/pageTransition.js'

/** 課程牆：選一個領域，由淺到深看它的課。數字全部由課程資料算出來 */
const { root, visible } = useReveal()
const active = ref(domains[0].key)
const domain = computed(() => domains.find((d) => d.key === active.value))

/* 每個程度挑最多人選的幾門，再由基礎排到實戰 */
const SHARE = { 基礎: 3, 進階: 3, 實戰: 2 }
const list = computed(() => levels.flatMap((l) =>
  courses.filter((c) => c.category === domain.value.name && c.level === l.name).sort((a, b) => b.students - a.students).slice(0, SHARE[l.name])))
const total = computed(() => courses.filter((c) => c.category === domain.value.name).length)

const facts = [
  { icon: 'stack-duotone', text: `${levels.map((l) => l.name).join('、')}都能單獨買` },
  { icon: 'tag-duotone', text: `${formatPrice(Math.min(...courses.map((c) => c.priceValue)))} 起，自己搭的組合也有折扣` },
  { icon: 'play-circle-fill', text: '每門課第一章免費試看' }
]
</script>

<template>
  <section ref="root" class="px-4 pt-24 md:px-8 lg:px-12 lg:pt-36">
    <div class="mx-auto max-w-[1280px]">
      <div class="transition-all duration-700 ease-(--ease-out) lg:text-center" :class="!visible && 'translate-y-8 opacity-0'">
        <h2 class="text-[34px] font-black leading-[1.3] text-ink md:text-[52px]">{{ courses.length }} 門課，<br class="lg:hidden" />每一門都能單選。</h2>
        <ul class="mt-5 flex flex-col gap-x-8 gap-y-2.5 text-[16px] text-body lg:flex-row lg:justify-center">
          <li v-for="f in facts" :key="f.text" class="flex items-center gap-2"><AppIcon :name="f.icon" class="text-[22px] text-brand" />{{ f.text }}</li>
        </ul>
      </div>

      <div role="tablist" aria-label="領域" class="-mx-4 mt-10 flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-6 md:gap-3 md:px-0 lg:mt-14">
        <button v-for="d in domains" :id="`wall-${d.key}`" :key="d.key" type="button" role="tab" :aria-selected="active === d.key" aria-controls="cover-wall"
          class="group flex w-[116px] shrink-0 flex-col items-center gap-1 rounded-[22px] border-2 px-2 pb-3.5 pt-2 font-display text-[16px] transition-all duration-300 md:w-auto"
          :class="active === d.key ? 'text-ink' : 'border-transparent text-body hover:bg-white hover:text-ink'"
          :style="active === d.key ? { background: d.theme.light, borderColor: d.theme.vivid } : {}" @click="active = d.key">
          <DomainIcon :domain="d.key" class="size-[76px] transition-transform duration-500 ease-(--ease-spring) group-hover:-translate-y-1 group-hover:scale-110 md:size-[92px]" :class="active === d.key && 'scale-110'" />{{ d.label }}
        </button>
      </div>

      <div id="cover-wall" role="tabpanel" :aria-labelledby="`wall-${active}`" class="mt-6">
        <ul :key="active" class="grid grid-cols-2 gap-x-3 gap-y-6 md:gap-x-5 md:gap-y-8 lg:grid-cols-4">
          <li v-for="(c, i) in list" :key="c.id" class="tile" :style="{ animationDelay: `${i * 45}ms` }">
            <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="group block" @click="rememberCover($event.currentTarget.querySelector('.art'))">
              <CourseArt :course="c" class="aspect-[8/5] w-full rounded-[18px] transition-shadow duration-300 group-hover:shadow-xl md:rounded-[24px]" />
              <span class="mt-3 flex items-center gap-2 text-[14px] text-mute"><LevelDots :level="c.level" />{{ c.level }}</span>
              <span class="mt-1 block font-display text-[16px] leading-[1.45] text-ink md:text-[18px]">{{ c.title }}</span>
              <span class="mt-1 block text-[14px] text-body md:text-[15px]"><b class="font-display text-[16px] font-normal text-ink">{{ c.price }}</b><span class="max-sm:hidden">・{{ c.hours }} 小時・{{ c.instructor }}</span></span>
            </router-link>
          </li>
        </ul>
        <div class="mt-10 flex flex-col items-center gap-3 text-center">
          <router-link :to="{ name: 'search', query: { domain: domain.name } }" class="btn btn-ghost btn-lg">看{{ domain.label }}全部 {{ total }} 門課<AppIcon name="arrow-right" /></router-link>
          <p class="text-[14px] text-mute">封面底色越深，課程程度越高</p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.tile { animation: tile 0.55s var(--ease-out) both; }
@keyframes tile { from { opacity: 0; transform: translateY(22px) scale(0.97); } }
</style>
