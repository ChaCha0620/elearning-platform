<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import CatArt from '../components/common/CatArt.vue'
import CourseArt from '../components/common/CourseArt.vue'
import DotTrack from '../components/common/DotTrack.vue'
import LevelDots from '../components/common/LevelDots.vue'
import CourseCard from '../components/search/CourseCard.vue'
import { useCompare } from '../composables/useCompare.js'
import { useFinalStep } from '../composables/useFinalStep.js'
import { useOutlook } from '../composables/useOutlook.js'
import { getCourse } from '../data/courses.js'
import { getDomain } from '../data/domains.js'
import { useLearningStore } from '../stores/learning.js'
import { useProfileStore } from '../stores/profile.js'
import { rememberCover } from '../utils/pageTransition.js'

const router = useRouter()
const learning = useLearningStore()
const profile = useProfileStore()
const { finalStep } = useFinalStep()
const { openCompare } = useCompare()
const outlook = useOutlook()

const statusText = { 'in-progress': '進行中', 'not-started': '尚未開始', completed: '已完成' }
const statusDot = { completed: 'bg-ok', 'in-progress': 'bg-sun', 'not-started': 'bg-faint' }
const domainOf = (course) => getDomain(getCourse(course.id).category)
const themeOf = (course) => domainOf(course).theme

const tab = ref('all')
const sort = ref('recent')
const tabs = computed(() => [
  { value: 'all', label: '全部', count: learning.enrolledCourses.length },
  ...Object.entries(statusText).map(([value, label]) => ({
    value, label, count: learning.enrolledCourses.filter((c) => c.status === value).length
  })),
  { value: 'favorites', label: '收藏', count: profile.favorites.length }
])

const lastStudied = (id) => Object.values(learning.completions[id] || {}).sort().at(-1) || ''
const sorters = {
  recent: (a, b) => lastStudied(b.id).localeCompare(lastStudied(a.id)),
  progress: (a, b) => b.progress - a.progress,
  title: (a, b) => a.title.localeCompare(b.title, 'zh-Hant')
}
/* 最近在上、還沒上完的那一門放大在最上面；篩選或換排序時收起來 */
const latest = computed(() => (tab.value === 'all' && sort.value === 'recent' && learning.enrolledCourses.filter((c) => c.status === 'in-progress').sort(sorters.recent)[0]) || null)
const next = computed(() => learning.nextLesson(latest.value.id))
const courses = computed(() =>
  learning.enrolledCourses.filter((c) => (tab.value === 'all' || c.status === tab.value) && c.id !== latest.value?.id).sort(sorters[sort.value]))
const favorites = computed(() => profile.favorites.map(getCourse).filter(Boolean))

const start = (course) => router.push({ name: 'coursePlayer', params: { id: course.id } })
</script>

<template>
  <div class="grid grid-cols-1 gap-6">
    <header class="flex flex-wrap items-end justify-between gap-x-6">
      <div>
        <h1 class="page-title">已購課程</h1>
        <p class="page-desc">管理你購買的所有課程，隨時繼續學習。</p>
      </div>
      <router-link v-if="learning.enrolledIds.length" :to="{ name: 'settings', hash: '#orders' }" class="dot-link">訂單與退課</router-link>
    </header>

    <!-- 最近在上的那一門 -->
    <section v-if="latest" aria-label="接著上" class="relative overflow-hidden rounded-[28px]" :style="{ background: themeOf(latest).light }">
      <div class="grid items-center md:grid-cols-[minmax(0,1fr)_minmax(0,0.72fr)]">
        <div class="p-5 md:p-8 md:pr-2">
          <p class="font-display text-[15px]" :style="{ color: themeOf(latest).ink }">接著上</p>
          <h2 class="mt-1 text-[24px] leading-[1.35] text-ink md:text-[30px]"><router-link :to="{ name: 'courseDetail', params: { id: latest.id } }" class="hover:underline">{{ latest.title }}</router-link></h2>
          <p class="mt-1.5 text-[15px] text-body">下一章：{{ next.label }} {{ next.title }}（{{ next.duration }}）</p>
          <DotTrack :groups="learning.unitProgress(latest.id)" :color="domainOf(latest).color" off="rgb(16 35 61 / 0.2)" cat class="mt-14" />
          <div class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button type="button" class="btn btn-primary btn-lg max-sm:w-full" @click="start(latest)"><AppIcon name="play-fill" />繼續學習</button>
            <p class="text-[15px] text-body"><b class="font-display font-normal text-ink">{{ latest.progress }}%</b>，還剩 {{ outlook(latest).left }}</p>
          </div>
        </div>
        <CourseArt :course="latest" kind="photo" eager class="aspect-[8/5] self-stretch max-md:order-first md:aspect-auto md:min-h-[280px]" />
      </div>
    </section>

    <div v-if="learning.enrolledIds.length || profile.favorites.length" class="flex flex-wrap items-center justify-between gap-3">
      <div class="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:px-0" role="group" aria-label="篩選">
        <button v-for="t in tabs" :key="t.value" type="button" :aria-pressed="tab === t.value" class="chip shrink-0" @click="tab = t.value">{{ t.label }}<span class="ml-1.5 opacity-75">{{ t.count }}</span></button>
      </div>
      <select v-if="tab !== 'favorites'" v-model="sort" aria-label="排序方式" class="field w-auto! py-2! text-[15px]!">
        <option value="recent">最近學習</option>
        <option value="progress">進度高到低</option>
        <option value="title">課名</option>
      </select>
      <button v-else-if="favorites.length > 1" type="button" class="btn btn-ghost btn-sm" @click="openCompare()">並排比較</button>
    </div>

    <TransitionGroup v-if="tab !== 'favorites' && courses.length" name="list" tag="div" class="relative grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      <article v-for="course in courses" :key="course.id" class="group relative flex rounded-[24px] bg-white p-2 shadow-sm transition-[transform,box-shadow] duration-300 ease-(--ease-out) hover:-translate-y-1.5 hover:shadow-lg sm:flex-col">
        <CourseArt :course="course" mobile="thumb" class="rounded-[18px] max-sm:w-[112px] max-sm:shrink-0 sm:aspect-[8/5]" />
        <div class="flex min-w-0 flex-1 flex-col px-3 pb-3 pt-3.5 max-sm:py-2 max-sm:pr-2">
          <p class="mb-1 flex items-center gap-1.5 font-display text-[14px] text-body"><span class="size-2 rounded-full" :class="statusDot[course.status]"></span>{{ statusText[course.status] }}</p>
          <h2 class="text-[18px] leading-[1.4] text-ink max-sm:text-[16px]">
            <!-- 整張卡都可以點，按鈕另外疊在上層 -->
            <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="after:absolute after:inset-0 after:rounded-[24px] after:content-['']" @click="rememberCover($event.currentTarget.closest('article').querySelector('.art'))">{{ course.title }}</router-link>
          </h2>
          <p class="mt-1.5 flex items-center gap-2 text-[14px] text-mute"><LevelDots :level="course.level" />{{ course.level }}・{{ course.instructor }}</p>
          <DotTrack :groups="learning.unitProgress(course.id)" :color="course.status === 'completed' ? 'var(--color-ok)' : domainOf(course).color" :size="9" class="mt-4 gap-1! max-sm:mt-2.5" />
          <p class="mt-1.5 flex justify-between text-[14px] text-body"><span>{{ course.completedChapters }} / {{ course.totalChapters }} 章節</span><b class="font-display font-normal" :class="course.status === 'completed' ? 'text-ok' : 'text-ink'">{{ course.progress }}%</b></p>
          <p v-if="course.status !== 'completed'" class="mt-1.5 text-[14px] leading-[1.5] text-body">
            還剩 {{ outlook(course).left }}<template v-if="outlook(course).link">・<router-link :to="outlook(course).to" class="relative z-[1] -my-2 py-2 font-semibold text-brand-deep underline-offset-4 hover:underline">{{ outlook(course).link }}</router-link></template><template v-else><span class="max-sm:hidden">・</span><span class="max-sm:block">{{ outlook(course).note }}</span></template>
          </p>
          <div class="relative z-[1] mt-auto flex gap-2 pt-4 *:flex-1 max-sm:pt-2.5 max-sm:*:px-2!">
            <router-link v-if="learning.certificate(course.id)" :to="{ name: 'certificate', params: { id: course.id } }" class="btn btn-green btn-sm"><AppIcon name="medal-duotone" />查看證書</router-link>
            <router-link v-else-if="finalStep(course.id)" :to="finalStep(course.id).to" class="btn btn-green btn-sm">{{ finalStep(course.id).label }}</router-link>
            <button type="button" class="btn btn-soft btn-sm" @click="start(course)">{{ { completed: '複習', 'not-started': '開始學習' }[course.status] || '繼續學習' }}</button>
          </div>
        </div>
      </article>
    </TransitionGroup>

    <TransitionGroup v-else-if="tab === 'favorites' && favorites.length" name="list" tag="div" class="relative grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      <CourseCard v-for="course in favorites" :key="course.id" :course="course" />
    </TransitionGroup>

    <section v-else class="panel pb-12! text-center">
      <CatArt :pose="tab === 'favorites' ? 'please' : 'box'" class="mx-auto mb-3 w-[220px]" />
      <p class="font-display text-[20px] text-ink">{{ tab === 'favorites' ? '還沒有收藏的課程' : learning.enrolledIds.length ? '這個分類沒有課程' : '你目前沒有已購課程' }}</p>
      <p class="mt-1.5 text-[15px] text-mute">{{ tab === 'favorites' ? '在課程卡片按下愛心，就會收在這裡。' : '每門課的第一章都可以免費試看。' }}</p>
      <router-link :to="{ name: 'search' }" class="btn btn-primary mt-6">探索課程</router-link>
    </section>
  </div>
</template>
