<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import FavoriteButton from '../components/common/FavoriteButton.vue'
import { useCart } from '../composables/useCart.js'
import { useToast } from '../composables/useToast.js'
import { getQuiz } from '../data/courseQuizzes.js'
import { getCourse } from '../data/courses.js'
import { useLearningStore } from '../stores/learning.js'
import { useProfileStore } from '../stores/profile.js'

const router = useRouter()
const learning = useLearningStore()
const profile = useProfileStore()
const { addToCart, isInCart, isOwned } = useCart()
const { toast } = useToast()

const statusText = { completed: '已完成', 'in-progress': '進行中', 'not-started': '尚未開始' }
const statusStyle = {
  completed: 'bg-[#1A5C3A] text-white', 'in-progress': 'bg-[#3672B5] text-white', 'not-started': 'bg-white text-[#555]'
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

function start(course) {
  router.push({ name: 'coursePlayer', params: { id: course.id } })
}
function addFavorite(course) {
  addToCart(course.id)
  toast('已加入購物車', { action: '去結帳', onAction: () => router.push({ name: 'checkout' }) })
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <header>
      <h1 class="page-title">我的課程</h1>
      <p class="page-desc">繼續學習、參加結業測驗、領取證書</p>
    </header>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex gap-1 overflow-x-auto" role="tablist">
        <button v-for="t in tabs" :key="t.value" role="tab" :aria-selected="tab === t.value"
          class="shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors"
          :class="tab === t.value ? 'bg-[#1B3A5C] text-white' : 'bg-white text-[#555] hover:bg-[#EEF2F7]'" @click="tab = t.value">
          {{ t.label }} {{ t.count }}
        </button>
      </div>
      <select v-if="tab !== 'favorites'" v-model="sort" aria-label="排序方式" class="field !w-auto !py-2 text-[13px]">
        <option value="recent">最近學習</option>
        <option value="progress">進度高到低</option>
        <option value="title">課名</option>
      </select>
    </div>

    <TransitionGroup v-if="tab !== 'favorites' && courses.length" name="list" tag="div" class="relative grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      <article v-for="course in courses" :key="course.id"
        class="group flex flex-col overflow-hidden rounded-xl border border-[#E4E6EA] bg-white transition-shadow duration-300 hover:shadow-lg">
        <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="relative block h-[150px] overflow-hidden bg-[#E9EDF2]">
          <img :src="course.thumb" :alt="course.title" loading="lazy" class="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
          <span class="absolute left-3 top-3 rounded-md px-2.5 py-1 text-xs font-semibold" :class="statusStyle[course.status]">{{ statusText[course.status] }}</span>
        </router-link>
        <div class="flex flex-1 flex-col p-5">
          <h2 class="text-[15px] font-bold leading-6 text-[#111]">
            <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="hover:text-[#3672B5]">{{ course.title }}</router-link>
          </h2>
          <p class="mt-1 text-[13px] text-[#666]">{{ course.instructor }}</p>
          <div class="mb-4 mt-4">
            <div class="mb-1.5 flex justify-between text-xs text-[#555]">
              <span>{{ course.completedChapters }} / {{ course.totalChapters }} 章</span><b class="text-[#3672B5]">{{ course.progress }}%</b>
            </div>
            <div class="h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]">
              <div class="h-full rounded-full transition-all duration-500" :class="course.status === 'completed' ? 'bg-[#1A5C3A]' : 'bg-[#3672B5]'" :style="{ width: course.progress + '%' }"></div>
            </div>
          </div>
          <div class="mt-auto flex gap-2">
            <router-link v-if="learning.certificate(course.id)" :to="{ name: 'certificate', params: { id: course.id } }" class="btn flex-1 !bg-[#1A5C3A]">
              <i class="fa-solid fa-award"></i>查看證書
            </router-link>
            <router-link v-else-if="course.status === 'completed' && getQuiz(course.id)" :to="{ name: 'courseQuiz', params: { id: course.id } }" class="btn flex-1">
              參加結業測驗
            </router-link>
            <button class="btn flex-1" :class="{ 'btn-ghost': course.status === 'completed' }" @click="start(course)">
              {{ { completed: '複習', 'not-started': '開始學習' }[course.status] || '繼續學習' }}
            </button>
          </div>
        </div>
      </article>
    </TransitionGroup>

    <TransitionGroup v-else-if="tab === 'favorites' && favorites.length" name="list" tag="ul" class="relative flex flex-col gap-3">
      <li v-for="course in favorites" :key="course.id" class="flex flex-wrap items-center gap-4 rounded-xl border border-[#E4E6EA] bg-white p-4">
        <img :src="course.image" :alt="course.title" loading="lazy" class="h-14 w-24 rounded-lg bg-[#E9EDF2] object-cover" />
        <div class="min-w-[160px] flex-1">
          <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="text-[14px] font-bold text-[#111] hover:text-[#3672B5]">{{ course.title }}</router-link>
          <p class="text-[12px] text-[#666]">{{ course.level }} · {{ course.hours }} 小時 · {{ course.price }}</p>
        </div>
        <FavoriteButton :course-id="course.id" />
        <router-link v-if="isOwned(course.id)" :to="{ name: 'courseDetail', params: { id: course.id } }" class="btn btn-ghost">去上課</router-link>
        <router-link v-else-if="isInCart(course.id)" :to="{ name: 'checkout' }" class="btn btn-ghost">去結帳</router-link>
        <button v-else class="btn" @click="addFavorite(course)">加入購物車</button>
      </li>
    </TransitionGroup>

    <div v-else class="panel py-16 text-center">
      <p class="text-[15px] font-semibold text-[#333]">{{ tab === 'favorites' ? '還沒有收藏的課程' : learning.enrolledIds.length ? '這個分類沒有課程' : '還沒有課程' }}</p>
      <p class="mt-1 text-[13px] text-[#666]">{{ tab === 'favorites' ? '在課程卡片按下愛心，就會收在這裡。' : '每門課的第一章都可以免費試看。' }}</p>
      <router-link :to="{ name: 'search' }" class="btn mt-5">探索課程</router-link>
    </div>
  </div>
</template>
