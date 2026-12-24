<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import FavoriteButton from '../components/common/FavoriteButton.vue'
import LevelTag from '../components/common/LevelTag.vue'
import { useAddCourse } from '../composables/useAddCourse.js'
import { useFinalStep } from '../composables/useFinalStep.js'
import { getCourse } from '../data/courses.js'
import { useLearningStore } from '../stores/learning.js'
import { useProfileStore } from '../stores/profile.js'
import { useScheduleStore } from '../stores/schedule.js'
import { finishOf } from '../utils/agenda.js'
import { weeksFor } from '../utils/fit.js'

const router = useRouter()
const learning = useLearningStore()
const profile = useProfileStore()
const schedule = useScheduleStore()
const { toggle, isInCart, isOwned } = useAddCourse()
const { finalStep } = useFinalStep()

const statusText = { 'in-progress': '進行中', 'not-started': '尚未開始', completed: '已完成' }
const statusStyle = {
  completed: 'bg-[#1A5C3A] text-white', 'in-progress': 'bg-[#3672B5] text-white', 'not-started': 'bg-[#F3F4F6] text-[#555]'
}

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
const courses = computed(() =>
  learning.enrolledCourses.filter((c) => tab.value === 'all' || c.status === tab.value).sort(sorters[sort.value]))
const favorites = computed(() => profile.favorites.map(getCourse).filter(Boolean))

/* 還剩多少、什麼時候會上完：看得到終點，才不會只看到一大串還沒上的章節 */
function outlook(c) {
  const left = Math.max(0.1, Math.round((c.totalHours - c.doneHours) * 10) / 10)
  const at = finishOf(schedule.plan, c.id, learning)
  if (at) return { left, note: `照課表 ${at.getMonth() + 1}/${at.getDate()} 上完` }
  if (!schedule.plan) return { left, note: `每週 ${profile.weeklyGoal} 小時，約 ${weeksFor(left, profile.weeklyGoal)} 週` }
  /* 排過但錯過了，就到課表頁一鍵重排；還沒排的直接帶著這門課去排 */
  const planned = schedule.plan.savedSelectedCourseIds.includes(c.id)
  return { left, link: planned ? '課表要重新排' : '排進課表', query: planned ? {} : { plan: c.id } }
}

const start = (course) => router.push({ name: 'coursePlayer', params: { id: course.id } })
</script>

<template>
  <div class="flex flex-col gap-6">
    <header>
      <h1 class="page-title">已購課程</h1>
      <p class="page-desc">管理你購買的所有課程，隨時繼續學習。</p>
    </header>

    <div v-if="learning.enrolledIds.length || profile.favorites.length" class="flex flex-wrap items-center justify-between gap-3">
      <div class="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0" role="group" aria-label="篩選">
        <button v-for="t in tabs" :key="t.value" type="button" :aria-pressed="tab === t.value"
          class="min-h-10 shrink-0 rounded-full border px-4 text-[13px] font-semibold transition-colors"
          :class="tab === t.value ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white' : 'border-[#E4E6EA] bg-white text-[#555] hover:bg-[#EEF2F7]'" @click="tab = t.value">{{ t.label }} {{ t.count }}</button>
      </div>
      <select v-if="tab !== 'favorites'" v-model="sort" aria-label="排序方式" class="field !w-auto">
        <option value="recent">最近學習</option>
        <option value="progress">進度高到低</option>
        <option value="title">課名</option>
      </select>
    </div>

    <TransitionGroup v-if="tab !== 'favorites' && courses.length" name="list" tag="div" class="relative grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      <article v-for="course in courses" :key="course.id"
        class="group relative flex flex-col overflow-hidden rounded-xl border border-[#E4E6EA] bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
        <div class="relative h-[140px] overflow-hidden bg-[#DDE3EA] md:h-[180px]">
          <img :src="course.image" alt="" loading="lazy" class="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
          <span class="absolute left-3 top-3 rounded-md px-2.5 py-1 text-[12px] font-semibold" :class="statusStyle[course.status]">{{ statusText[course.status] }}</span>
        </div>
        <div class="flex flex-1 flex-col p-5">
          <h2 class="text-[16px] font-bold leading-6 text-[#111]">
            <!-- 整張卡都可以點，按鈕另外疊在上層 -->
            <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="after:absolute after:inset-0 after:content-[''] group-hover:text-[#2D5F97]">{{ course.title }}</router-link>
          </h2>
          <p class="mt-1.5 flex items-center gap-2 text-[14px] text-[#666]"><LevelTag :level="course.level" />{{ course.instructor }}</p>
          <div class="mb-4 mt-4">
            <p class="mb-1.5 flex justify-between text-[12px] text-[#555]">
              <span>{{ course.completedChapters }} / {{ course.totalChapters }} 章節</span><b :class="course.status === 'completed' ? 'text-[#1A5C3A]' : 'text-[#3672B5]'">{{ course.progress }}%</b>
            </p>
            <div class="h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]">
              <div class="h-full rounded-full transition-all duration-500" :class="course.status === 'completed' ? 'bg-[#1A5C3A]' : 'bg-[#3672B5]'" :style="{ width: course.progress + '%' }"></div>
            </div>
            <p v-if="course.status !== 'completed'" class="mt-2 text-[12px] leading-[18px] text-[#555]">
              還剩 {{ outlook(course).left }} 小時・<router-link v-if="outlook(course).link" :to="{ name: 'schedule', query: outlook(course).query }" class="relative -my-2 py-2 font-semibold text-[#3672B5] hover:underline">{{ outlook(course).link }}</router-link><template v-else>{{ outlook(course).note }}</template>
            </p>
          </div>
          <div class="relative mt-auto flex gap-2 [&>*]:flex [&>*]:min-h-10 [&>*]:flex-1 [&>*]:items-center [&>*]:justify-center [&>*]:gap-1.5 [&>*]:rounded-lg [&>*]:text-[14px] [&>*]:font-medium [&>*]:transition-colors">
            <router-link v-if="learning.certificate(course.id)" :to="{ name: 'certificate', params: { id: course.id } }" class="bg-[#EAFAF1] !font-semibold text-[#1A5C3A] hover:bg-[#D4EFE1]"><i class="fa-solid fa-award"></i>查看證書</router-link>
            <router-link v-else-if="finalStep(course.id)" :to="finalStep(course.id).to" class="bg-[#1B3A5C] !font-semibold text-white hover:bg-[#14304D]">{{ finalStep(course.id).label }}</router-link>
            <button type="button" class="bg-[#F3F5F8] text-[#2D5F97] hover:bg-[#E4EBF4]" @click="start(course)">{{ { completed: '複習', 'not-started': '開始學習 →' }[course.status] || '繼續學習 →' }}</button>
          </div>
        </div>
      </article>
    </TransitionGroup>

    <TransitionGroup v-else-if="tab === 'favorites' && favorites.length" name="list" tag="ul" class="relative flex flex-col gap-3">
      <li v-for="course in favorites" :key="course.id" class="flex flex-wrap items-center gap-4 rounded-xl border border-[#E4E6EA] bg-white p-4">
        <img :src="course.image" alt="" loading="lazy" class="h-14 w-24 rounded-lg bg-[#DDE3EA] object-cover" />
        <div class="min-w-[160px] flex-1">
          <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="text-[14px] font-bold text-[#111] hover:text-[#2D5F97] hover:underline">{{ course.title }}</router-link>
          <p class="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[#666]"><LevelTag :level="course.level" />{{ course.instructor }} · {{ course.hours }} 小時 · {{ course.price }}</p>
        </div>
        <FavoriteButton :course-id="course.id" />
        <router-link v-if="isOwned(course.id)" :to="{ name: 'courseDetail', params: { id: course.id } }" class="btn btn-ghost">去上課</router-link>
        <button v-else type="button" class="btn" :class="isInCart(course.id) && '!bg-[#4A7C59]'" :aria-pressed="isInCart(course.id)" @click="toggle(course)">{{ isInCart(course.id) ? '✓ 已加入' : '+ 加入' }}</button>
      </li>
    </TransitionGroup>

    <div v-else class="panel py-16 text-center">
      <p class="text-[15px] font-semibold text-[#333]">{{ tab === 'favorites' ? '還沒有收藏的課程' : learning.enrolledIds.length ? '這個分類沒有課程' : '你目前沒有已購課程' }}</p>
      <p class="mt-1 text-[13px] text-[#666]">{{ tab === 'favorites' ? '在課程卡片按下愛心，就會收在這裡。' : '每門課的第一章都可以免費試看。' }}</p>
      <router-link :to="{ name: 'search' }" class="btn mt-5">探索課程</router-link>
    </div>
  </div>
</template>
