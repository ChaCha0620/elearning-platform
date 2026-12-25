<script setup>
import { computed } from 'vue'
import CatArt from '../common/CatArt.vue'
import DomainIcon from '../common/DomainIcon.vue'
import BundlesCarousel from './BundlesCarousel.vue'
import GapFinder from './GapFinder.vue'
import PrefsBar from './PrefsBar.vue'
import { useFit } from '../../composables/useFit.js'
import { courses } from '../../data/courses.js'
import { domainGroups, domains, domainStats } from '../../data/domains.js'
import { useLearningStore } from '../../stores/learning.js'
import { useProfileStore } from '../../stores/profile.js'

/* way：interest 依興趣、gap 依缺口；match（幫我比對）是列表模式，由 SearchCourses 處理 */
defineProps({ way: { type: String, default: 'interest' } })
const emit = defineEmits(['select', 'way'])

const learning = useLearningStore()
const profile = useProfileStore()
const { hasPrefs } = useFit()

const totals = [
  { value: courses.length, label: '門課程' },
  { value: courses.reduce((sum, c) => sum + c.hours, 0), label: '小時內容' },
  { value: domains.length, label: '個學習領域' }
]

const ways = [
  { value: 'interest', icon: 'stack-duotone', title: '依興趣選', desc: '從想學的領域開始，挑你要的程度與主題' },
  { value: 'gap', icon: 'chart-bar-duotone', title: '依能力缺口選', desc: '勾出你現在會的，找最能補上缺口的課' },
  { value: 'match', icon: 'compass-duotone', title: '幫我比對', desc: '回答幾題，全部課程依適配度排序' }
]

const ownedCount = (name) => learning.enrolledIds.filter((id) => courses.find((c) => c.id === id)?.category === name).length
const stats = computed(() => Object.fromEntries(domains.map((d) => [d.key, { ...domainStats(d.name), owned: ownedCount(d.name) }])))
const chosen = (key) => profile.prefs?.domains?.includes(key)
</script>

<template>
  <div class="space-y-10">
    <div>
      <section class="relative overflow-hidden rounded-[28px] bg-brand px-6 pb-24 pt-8 text-white md:rounded-[36px] md:px-11 md:pb-28 md:pt-11">
        <span aria-hidden="true" class="absolute -right-16 -top-24 size-[420px] rounded-full bg-white/10 md:-right-6"></span>
        <div class="relative max-w-[560px] md:mr-[calc(34%+8px)]">
          <p class="font-display text-[15px]">課程大廳</p>
          <h1 class="mt-2 text-[34px] font-black leading-[1.25] md:text-[44px] xl:text-[48px]">找到你的學習路徑</h1>
          <p class="mt-3 text-[16px] leading-[1.75]">每門課都能單獨選，不用整條買完。依興趣、依能力缺口，或用適配度比對，組出自己的路徑。</p>
          <dl class="mt-6 flex gap-x-8 max-sm:gap-x-7">
            <div v-for="t in totals" :key="t.label" class="flex items-baseline gap-1.5 max-sm:flex-col">
              <dd class="font-display text-[28px] leading-none">{{ t.value }}</dd>
              <dt class="text-[14px]">{{ t.label }}</dt>
            </div>
          </dl>
        </div>
        <CatArt pose="clap" class="pointer-events-none absolute -bottom-6 right-[2.5%] w-[min(340px,34%)] max-md:hidden" />
      </section>

      <!-- 三種選課方式 -->
      <nav id="ways" aria-label="選課方式" class="relative -mt-16 grid gap-3 px-3 sm:grid-cols-3 md:gap-4 md:px-7">
        <button v-for="w in ways" :key="w.value" type="button" :aria-pressed="way === w.value" @click="emit('way', w.value)"
          class="group flex items-center gap-4 rounded-[22px] border-[3px] bg-white p-4 text-left shadow-md transition-[transform,box-shadow,border-color] duration-300 ease-(--ease-out) hover:-translate-y-1 hover:shadow-lg sm:flex-col sm:items-start sm:gap-3 md:p-5"
          :class="way === w.value ? 'border-sun' : 'border-transparent'">
          <span class="grid size-12 shrink-0 place-items-center rounded-2xl text-[26px] transition-colors" :class="way === w.value ? 'bg-sun text-ink' : 'bg-brand-soft text-brand'"><AppIcon :name="w.icon" /></span>
          <span>
            <span class="block font-display text-[18px] text-ink">{{ w.title }}</span>
            <span class="mt-1 block text-[14px] leading-[1.55] text-body">{{ w.desc }}</span>
          </span>
        </button>
      </nav>
    </div>

    <GapFinder v-if="way === 'gap'" @select="emit('select', $event)" />

    <template v-else>
      <PrefsBar v-if="hasPrefs">
        <button type="button" class="btn btn-light btn-sm" @click="emit('way', 'match')">看最適合我的</button>
      </PrefsBar>

      <!-- 領域 -->
      <section v-for="group in domainGroups" :key="group.name">
        <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 class="text-[26px] text-ink md:text-[30px]">{{ group.name }}</h2>
          <span class="font-display text-[15px] text-mute" lang="en">{{ group.en }}</span>
          <p class="text-[15px] text-body max-md:w-full md:ml-auto">{{ group.desc }}</p>
        </div>

        <!-- 手機是一列一個，平板圖在上面，桌機圖在右上角 -->
        <div class="mt-5 grid gap-3 md:grid-cols-3 md:gap-4">
          <button v-for="d in group.domains" :key="d.key" type="button" @click="emit('select', d.name)"
            class="group relative grid grid-cols-[84px_minmax(0,1fr)] gap-x-4 overflow-hidden rounded-[22px] p-4 text-left transition-[transform,box-shadow] duration-300 ease-(--ease-out) hover:-translate-y-1.5 hover:shadow-lg md:flex md:flex-col md:items-start md:rounded-[26px] md:p-5 xl:p-6" :style="{ background: d.theme.light }">
            <span aria-hidden="true" class="absolute -left-9 -top-6 size-[164px] rounded-full bg-white/50 transition-transform duration-500 ease-(--ease-out) group-hover:scale-125 xl:-right-10 xl:-top-10 xl:left-auto xl:size-[190px]"></span>
            <DomainIcon :domain="d.key" class="relative row-span-3 size-[84px] self-center transition-transform duration-500 ease-(--ease-spring) group-hover:-rotate-6 group-hover:scale-112 md:size-[104px] md:self-start xl:absolute xl:right-3 xl:top-3 xl:size-[132px]" />
            <span class="relative flex flex-wrap items-center gap-2 max-md:pr-11 md:mt-3 xl:mt-0 xl:min-h-[116px] xl:flex-col xl:items-start">
              <span class="font-display text-[20px] text-ink md:text-[22px] xl:text-[24px]">{{ d.label }}</span>
              <span v-if="chosen(d.key)" class="rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold leading-none" :style="{ color: d.theme.ink }">你選的方向</span>
              <span v-if="stats[d.key].owned" class="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold leading-none text-ok"><AppIcon name="check" />已擁有 {{ stats[d.key].owned }} 門</span>
            </span>
            <span class="relative mt-1 text-[14px] leading-[1.55] text-body xl:mt-3 xl:text-[15px] xl:leading-[1.6]">{{ d.topics.map((t) => t.name).join('、') }}</span>
            <span class="mt-auto flex w-full items-center gap-3 pt-1.5 text-[14px] text-ink md:relative md:pt-4 xl:gap-4 xl:pt-5">
              <span class="relative"><b class="font-display text-[17px] font-normal md:text-[20px]">{{ stats[d.key].count }}</b> 門</span>
              <span class="relative"><b class="font-display text-[17px] font-normal md:text-[20px]">{{ stats[d.key].hours }}</b> 小時</span>
              <span class="grid size-9 place-items-center rounded-full text-[15px] text-white transition-transform duration-300 ease-(--ease-spring) group-hover:translate-x-1 max-md:absolute max-md:right-3.5 max-md:top-3.5 md:ml-auto xl:size-11 xl:text-[18px]" :style="{ background: d.color }"><AppIcon name="arrow-right" /></span>
            </span>
          </button>
        </div>
      </section>

      <BundlesCarousel />
    </template>
  </div>
</template>
