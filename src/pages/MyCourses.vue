<script setup>
import CourseCover from '../components/common/CourseCover.vue'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import FavoriteButton from '../components/common/FavoriteButton.vue'
import StationCode from '../components/common/StationCode.vue'
import { useCart } from '../composables/useCart.js'
import { useToast } from '../composables/useToast.js'
import { getQuiz } from '../data/courseQuizzes.js'
import { getCourse } from '../data/courses.js'
import { getStation } from '../data/learningPaths.js'
import { useLearningStore } from '../stores/learning.js'
import { useProfileStore } from '../stores/profile.js'

const router = useRouter()
const learning = useLearningStore()
const profile = useProfileStore()
const { addToCart, isInCart, isOwned } = useCart()
const { toast } = useToast()

const statusText = { completed: '已完成', 'in-progress': '進行中', 'not-started': '尚未開始' }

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

function start(course) {
  router.push({ name: 'coursePlayer', params: { id: course.id } })
}
function addFavorite(course) {
  addToCart(course.id)
  toast('已加入購物車', { action: '去結帳', onAction: () => router.push({ name: 'checkout' }) })
}
</script>

<template>
  <div>
    <h1 class="page-title">我的課程</h1>

    <div class="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line">
      <div class="flex gap-6 overflow-x-auto [scrollbar-width:none]" role="tablist" aria-label="課程狀態">
        <button v-for="t in tabs" :key="t.value" type="button" role="tab" :aria-selected="tab === t.value" class="tab" @click="tab = t.value">{{ t.label }} {{ t.count }}</button>
      </div>
      <select v-if="tab !== 'favorites'" v-model="sort" aria-label="排序方式" class="field mb-2 !w-auto !py-1.5">
        <option value="recent">最近學習</option>
        <option value="progress">進度高到低</option>
        <option value="title">課名</option>
      </select>
    </div>

    <TransitionGroup v-if="tab !== 'favorites' && courses.length" name="list" tag="div" class="relative divide-y divide-line">
      <article v-for="course in courses" :key="course.id" class="flex flex-wrap items-center gap-x-6 gap-y-4 py-6" :style="{ '--line': getStation(course.id).color }">
        <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="w-[176px] shrink-0 max-sm:hidden" tabindex="-1" aria-hidden="true"><CourseCover :course-id="course.id" class="aspect-[2/1] rounded-lg" /></router-link>
        <div class="min-w-[240px] flex-1">
          <h2 class="text-lead"><router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="hover:underline">{{ course.title }}</router-link></h2>
          <p class="text-note text-ink-3">{{ course.instructor }}・{{ statusText[course.status] }}</p>
          <div class="mt-3 flex items-center gap-3"><span class="bar flex-1"><span :style="{ width: course.progress + '%' }"></span></span><b class="w-10 text-right tabular-nums">{{ course.progress }}%</b></div>
          <p class="mt-1 text-note text-ink-3">{{ course.completedChapters }} / {{ course.totalChapters }} 章</p>
        </div>
        <div class="flex shrink-0 gap-2 max-sm:w-full md:w-[212px] md:justify-end">
          <router-link v-if="learning.certificate(course.id)" :to="{ name: 'certificate', params: { id: course.id } }" class="btn max-sm:flex-1">查看證書</router-link>
          <router-link v-else-if="course.status === 'completed' && getQuiz(course.id)" :to="{ name: 'courseQuiz', params: { id: course.id } }" class="btn max-sm:flex-1">參加結業測驗</router-link>
          <button type="button" class="btn max-sm:flex-1" :class="{ 'btn-ghost': course.status !== 'in-progress' }" @click="start(course)">{{ { completed: '複習', 'not-started': '開始學習' }[course.status] || '繼續學習' }}</button>
        </div>
      </article>
    </TransitionGroup>

    <TransitionGroup v-else-if="tab === 'favorites' && favorites.length" name="list" tag="ul" class="relative divide-y divide-line">
      <li v-for="course in favorites" :key="course.id" class="flex flex-wrap items-center gap-4 py-4">
        <StationCode :course-id="course.id" />
        <div class="min-w-[200px] flex-1">
          <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="font-title text-lead font-bold hover:underline">{{ course.title }}</router-link>
          <p class="text-note text-ink-3">{{ course.level }}・{{ course.hours }} 小時・{{ course.price }}</p>
        </div>
        <FavoriteButton :course-id="course.id" />
        <router-link v-if="isOwned(course.id)" :to="{ name: 'courseDetail', params: { id: course.id } }" class="btn btn-ghost">去上課</router-link>
        <router-link v-else-if="isInCart(course.id)" :to="{ name: 'checkout' }" class="btn btn-ghost">去結帳</router-link>
        <button v-else type="button" class="btn" @click="addFavorite(course)">加入購物車</button>
      </li>
    </TransitionGroup>

    <div v-else class="empty mt-8">
      <h2 class="text-h3">{{ tab === 'favorites' ? '還沒有收藏的課程' : learning.enrolledIds.length ? '這個分類沒有課程' : '還沒有課程' }}</h2>
      <p class="mt-1 text-ink-2">{{ tab === 'favorites' ? '在課程卡片按下愛心，就會收在這裡。' : '每門課的第一章都可以免費試看。' }}</p>
      <router-link :to="{ name: 'search' }" class="btn mt-6">探索課程</router-link>
    </div>
  </div>
</template>
