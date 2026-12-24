<script setup>
import { computed } from 'vue'
import BundlesCarousel from './BundlesCarousel.vue'
import GapFinder from './GapFinder.vue'
import PrefsBar from './PrefsBar.vue'
import { useFit } from '../../composables/useFit.js'
import { courses } from '../../data/courses.js'
import { domainGroups, domains, domainStats } from '../../data/domains.js'
import { useLearningStore } from '../../stores/learning.js'
import { useProfileStore } from '../../stores/profile.js'

/* way：interest 依興趣、gap 依缺口；match（幫我比對）是列表模式，由 SearchCourses 處理 */
const props = defineProps({ way: { type: String, default: 'interest' } })
const emit = defineEmits(['select', 'way'])

const learning = useLearningStore()
const profile = useProfileStore()
const { hasPrefs } = useFit()

const totals = [
  { icon: 'fa-solid fa-book', value: courses.length, label: '堂課程' },
  { icon: 'fa-solid fa-clock', value: courses.reduce((sum, c) => sum + c.hours, 0), label: '小時內容' },
  { icon: 'fa-solid fa-road', value: domains.length, label: '個學習領域' }
]
const promises = ['基礎、進階、實戰都能單獨選', '自己搭的組合也有優惠', '上完課、通過驗收可領證書']

const ways = [
  { value: 'interest', icon: 'fa-solid fa-layer-group', title: '依興趣選', desc: '從想學的領域開始，挑你要的程度與主題' },
  { value: 'gap', icon: 'fa-solid fa-chart-simple', title: '依能力缺口選', desc: '勾出你現在會的，找最能補上缺口的課' },
  { value: 'match', icon: 'fa-solid fa-compass', title: '幫我比對', desc: '回答幾題，全部課程依適配度排序' }
]

const ownedCount = (name) => learning.enrolledIds.filter((id) => courses.find((c) => c.id === id)?.category === name).length
const stats = computed(() => Object.fromEntries(domains.map((d) => [d.key, { ...domainStats(d.name), owned: ownedCount(d.name) }])))
const chosen = (key) => profile.prefs?.domains?.includes(key)
</script>

<template>
  <div class="space-y-5">
    <!-- Hall hero -->
    <section class="relative overflow-hidden rounded-2xl border border-[#E4E6EA] bg-white px-5 py-8 md:px-8 md:py-10">
      <div class="space-y-3">
        <span class="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2F7] px-3 py-1 text-xs font-medium text-[#2D5F97]"><i class="fa-solid fa-compass text-[11px]"></i>課程大廳</span>
        <h1 class="text-[28px] font-black leading-[38px] tracking-[-0.56px] text-[#111]">找到你的學習路徑</h1>
        <p class="max-w-[520px] text-sm leading-[22px] text-[#555]">每門課都能單獨選，不用整條買完。依興趣、依能力缺口，或用適配度比對，組出自己的路徑。</p>
      </div>
      <dl class="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4">
        <div v-for="t in totals" :key="t.label" class="flex items-center gap-2">
          <span class="flex size-8 items-center justify-center rounded-lg bg-[#EEF2F7] text-xs text-[#3672B5]"><i :class="t.icon"></i></span>
          <div class="flex flex-col-reverse">
            <dt class="text-[11px] text-[#666]">{{ t.label }}</dt>
            <dd class="text-lg font-bold leading-none text-[#111]">{{ t.value }}</dd>
          </div>
        </div>
      </dl>
      <ul class="mt-6 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-[#F0F2F5] pt-4 text-[12px] text-[#555]">
        <li v-for="p in promises" :key="p"><span class="mr-1 font-bold text-[#1A5C3A]">✓</span>{{ p }}</li>
      </ul>
    </section>

    <!-- 三種選課方式 -->
    <nav aria-label="選課方式" class="grid gap-4 sm:grid-cols-3">
      <button v-for="w in ways" :key="w.value" type="button" :aria-pressed="way === w.value" @click="emit('way', w.value)"
        class="flex items-start gap-3 rounded-xl border bg-white p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
        :class="way === w.value ? 'border-[#3672B5] ring-1 ring-[#3672B5]' : 'border-[#E4E6EA]'">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-lg text-sm transition-colors" :class="way === w.value ? 'bg-[#3672B5] text-white' : 'bg-[#EEF2F7] text-[#3672B5]'"><i :class="w.icon"></i></span>
        <span>
          <span class="block text-[14px] font-bold text-[#111]">{{ w.title }}</span>
          <span class="mt-1 block text-[12px] leading-[18px] text-[#666]">{{ w.desc }}</span>
        </span>
      </button>
    </nav>

    <GapFinder v-if="way === 'gap'" @select="emit('select', $event)" />

    <template v-else>
      <PrefsBar v-if="hasPrefs">
        <button type="button" class="min-h-10 rounded-lg border border-[#C9D6E4] bg-white px-4 text-[13px] font-semibold text-[#1B3A5C] transition-colors hover:bg-[#F8F9FA]" @click="emit('way', 'match')">看最適合我的</button>
      </PrefsBar>

      <!-- Domain groups -->
      <section v-for="group in domainGroups" :key="group.name" class="space-y-5">
        <div class="flex items-center gap-4 rounded-xl border border-[#E4E6EA] bg-white px-6 py-4">
          <span class="flex size-10 items-center justify-center rounded-xl text-lg" :style="{ background: group.accent + '14' }">{{ group.icon }}</span>
          <div class="flex-1">
            <div class="flex items-baseline gap-2">
              <h2 class="text-lg font-bold text-[#111]">{{ group.name }}</h2>
              <span class="text-xs font-medium text-[#6E6E6E]">{{ group.en }}</span>
            </div>
            <p class="mt-0.5 text-xs text-[#666]">{{ group.desc }}</p>
          </div>
        </div>

        <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <button v-for="d in group.domains" :key="d.key" type="button" @click="emit('select', d.name)"
            class="group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border border-[#E4E6EA] bg-white text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
            <span class="block h-1 w-full" :style="{ background: d.color }"></span>
            <span class="flex flex-1 flex-col gap-4 p-5">
              <span class="flex items-center gap-3">
                <span class="flex size-10 items-center justify-center rounded-xl text-white" :style="{ background: d.color }"><i :class="d.icon" class="text-[14px]"></i></span>
                <span class="text-[15px] font-bold text-[#111]">{{ d.label }}</span>
                <span v-if="chosen(d.key)" class="ml-auto rounded-md bg-[#EEF2F7] px-2 py-1 text-[11px] font-semibold text-[#1B3A5C]">你選的方向</span>
              </span>
              <span class="text-xs leading-[19px] text-[#555]">{{ d.topics.map((t) => t.name).join('、') }}</span>
              <span class="flex flex-wrap items-center gap-2">
                <span class="inline-flex items-center gap-1 rounded-md bg-[#F3F4F6] px-2 py-1 text-[11px] font-medium text-[#555]"><i class="fa-solid fa-book-open text-[10px] text-[#6E6E6E]"></i>{{ stats[d.key].count }} 堂</span>
                <span class="inline-flex items-center gap-1 rounded-md bg-[#F3F4F6] px-2 py-1 text-[11px] font-medium text-[#555]"><i class="fa-regular fa-clock text-[10px] text-[#6E6E6E]"></i>{{ stats[d.key].hours }} hr</span>
                <span v-if="stats[d.key].owned" class="rounded-md bg-[#EAFAF1] px-2 py-1 text-[11px] font-medium text-[#1A5C3A]">已擁有 {{ stats[d.key].owned }}</span>
              </span>
              <span class="flex gap-3 text-[11px] text-[#666]">
                <span v-for="l in stats[d.key].byLevel" :key="l.name"><span class="mr-1 inline-block size-1.5 rounded-full align-middle" :style="{ background: l.color }"></span>{{ l.name }} {{ l.count }}</span>
              </span>
              <span class="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-[#2D5F97]">
                挑選模組<i class="fa-solid fa-arrow-right text-[11px] transition-transform duration-200 group-hover:translate-x-0.5"></i>
              </span>
            </span>
          </button>
        </div>
      </section>

      <BundlesCarousel />
    </template>
  </div>
</template>
