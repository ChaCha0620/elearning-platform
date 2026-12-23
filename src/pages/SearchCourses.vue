<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Header from '../components/common/Header.vue'
import Footer from '../components/common/Footer.vue'
import SearchBox from '../components/common/SearchBox.vue'
import FilterSidebar from '../components/search/FilterSidebar.vue'
import CourseHall from '../components/search/CourseHall.vue'
import CourseList from '../components/search/CourseList.vue'
import EmptyState from '../components/search/EmptyState.vue'
import LearningPathView from '../components/search/LearningPathView.vue'
import Pagination from '../components/search/Pagination.vue'
import PrereqModal from '../components/search/PrereqModal.vue'
import SearchDiagnosis from '../components/search/SearchDiagnosis.vue'
import { useCart } from '../composables/useCart.js'
import { useToast } from '../composables/useToast.js'
import { courses } from '../data/courses.js'
import { filterCourses, priceRanges, searchCourses, sortByMatch, sortCourses, sortOptions } from '../utils/courseSearch.js'

const ALL = '全部'
const PAGE_SIZE = 9
const levels = [ALL, '基礎', '進階', '實戰']
const availableDomains = new Set(courses.map((c) => c.category))

const { addToCart, toggleCart } = useCart()
const { toast } = useToast()
const route = useRoute()
const router = useRouter()
const diagnosisResult = ref(null)
const resultsTop = ref(null)

/* 搜尋條件全部放在網址：結果可以分享，看完課程按上一頁，篩選和頁碼都還在。
   離開這一頁時網址先變、畫面還在播換頁動畫，所以只在還停留時跟著更新 */
const query = ref(route.query)
watch(() => route.query, (q) => { if (route.name === 'search') query.value = q })

function setQuery(patch) {
  router.push({ name: 'search', query: { ...query.value, focus: undefined, diagnose: undefined, page: undefined, ...patch } })
}
const fromQuery = (key, allowed) => computed({
  get: () => (allowed.includes(query.value[key]) ? query.value[key] : ALL),
  set: (value) => setQuery({ [key]: value === ALL ? undefined : value })
})
const searchKeyword = computed(() => String(query.value.q || '').trim())
const selectedDomain = fromQuery('domain', [...availableDomains])
const selectedLevel = fromQuery('level', levels)
const selectedPrice = fromQuery('price', priceRanges.map((r) => r.label))
const selectedSort = computed({
  get: () => (sortOptions.some((o) => o.value === query.value.sort) ? query.value.sort : 'default'),
  set: (value) => setQuery({ sort: value === 'default' ? undefined : value })
})

const isListMode = computed(() => Boolean(searchKeyword.value || query.value.all))
const hasFilters = computed(() => [selectedDomain, selectedLevel, selectedPrice].some((s) => s.value !== ALL))

const filteredCourses = computed(() =>
  filterCourses(courses, {
    keyword: searchKeyword.value,
    level: selectedLevel.value,
    domain: selectedDomain.value,
    price: selectedPrice.value
  })
)
const searchNote = computed(() => (searchKeyword.value ? searchCourses(courses, searchKeyword.value).note : ''))
const sortedCourses = computed(() => (selectedSort.value === 'default'
  ? sortByMatch(filteredCourses.value, diagnosisResult.value?.items)
  : sortCourses(filteredCourses.value, selectedSort.value)))
const totalPages = computed(() => Math.max(1, Math.ceil(sortedCourses.value.length / PAGE_SIZE)))
const currentPage = computed({
  get: () => Math.min(totalPages.value, Math.max(1, Number.parseInt(query.value.page, 10) || 1)),
  set: (page) => {
    setQuery({ page: page > 1 ? page : undefined })
    nextTick(() => resultsTop.value?.scrollIntoView({ behavior: 'smooth' }))
  }
})
const paginatedCourses = computed(() => sortedCourses.value.slice((currentPage.value - 1) * PAGE_SIZE, currentPage.value * PAGE_SIZE))

const search = (q) => router.push({ name: 'search', query: { q: q || undefined } })
const clearFilters = () => setQuery({ domain: undefined, level: undefined, price: undefined })

onMounted(() => {
  /* 手機的搜尋框在頁面裡，桌機的在頁首 */
  if (query.value.focus) nextTick(() => [...document.querySelectorAll('input[role="combobox"]')].find((el) => el.offsetParent)?.focus())
  /* 自動診斷只啟動一次，之後按上一頁回來不會再跳出來 */
  if (route.query.diagnose) router.replace({ query: { ...route.query, diagnose: undefined } })
})

/* ── 實戰課程先修提醒 ── */
const prereqCourse = ref(null)
function confirmPrereqAdd(ids) {
  ids.forEach((id) => addToCart(id))
  prereqCourse.value = null
  toast(ids.length > 1 ? `已加入 ${ids.length} 門課` : '已加入購物車', { action: '去結帳', onAction: () => router.push({ name: 'checkout' }) })
}
</script>

<template>
  <div class="flex min-h-screen flex-col pt-16">
    <Header :keyword="searchKeyword" @search="search" />

    <main class="wrap flex-1 pb-24 pt-5 md:pt-12">
      <SearchBox class="mb-7 md:hidden" :keyword="searchKeyword" @submit="search" />

      <!-- 搜尋結果與全部課程 -->
      <template v-if="isListMode">
        <div ref="resultsTop" class="flex scroll-mt-24 flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <h1 class="page-title">{{ searchKeyword ? `「${searchKeyword}」的搜尋結果` : '全部課程' }}
            <span class="ml-1 font-sans text-ui font-normal text-ink-2">{{ sortedCourses.length }} 門</span></h1>
          <label v-if="sortedCourses.length > 1" class="flex items-center gap-2 text-ink-2"><span class="max-sm:sr-only">排序</span>
            <select v-model="selectedSort" class="field !w-auto">
              <option value="default">{{ diagnosisResult ? '符合度' : searchKeyword ? '相關程度' : '預設' }}</option>
              <option v-for="o in sortOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
            </select>
          </label>
        </div>
        <p v-if="searchNote" role="status" class="mt-1 text-ink-2">{{ searchNote }}</p>

        <div class="mt-6 grid gap-x-12 gap-y-6 lg:mt-8 lg:grid-cols-[190px_minmax(0,1fr)]">
          <FilterSidebar :levels="levels" v-model:selected-level="selectedLevel" v-model:selected-domain="selectedDomain"
            :price-ranges="priceRanges" v-model:selected-price="selectedPrice" :has-filters="hasFilters" @clear="clearFilters" />
          <div class="min-w-0 space-y-8">
            <SearchDiagnosis v-if="filteredCourses.length >= 2" :keyword="searchKeyword" :courses="filteredCourses"
              :auto-start="Boolean(query.diagnose)" @result="diagnosisResult = $event"
              @done="currentPage > 1 && setQuery({})" />
            <template v-if="sortedCourses.length">
              <CourseList :courses="paginatedCourses" :match-results="diagnosisResult" @toggle="toggleCart" @prereq="prereqCourse = $event" />
              <Pagination v-if="totalPages > 1" class="pt-6" :current-page="currentPage" :total-pages="totalPages"
                @update:current-page="currentPage = $event" />
            </template>
            <EmptyState v-else :has-filters="hasFilters" @clear="clearFilters" @search="search" />
          </div>
        </div>
      </template>

      <!-- 一條路線 -->
      <LearningPathView v-else-if="selectedDomain !== ALL" :key="selectedDomain" :domain="selectedDomain"
        @toggle="toggleCart" @prereq="prereqCourse = $event" />

      <!-- 路線總覽 -->
      <CourseHall v-else @toggle="toggleCart" @prereq="prereqCourse = $event" />
    </main>

    <Footer />
    <PrereqModal v-if="prereqCourse" :course="prereqCourse" @cancel="prereqCourse = null" @confirm="confirmPrereqAdd" />
  </div>
</template>
