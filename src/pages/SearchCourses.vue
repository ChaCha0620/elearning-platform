<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Header from '../components/common/Header.vue'
import Footer from '../components/common/Footer.vue'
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
import { domainGroups } from '../data/learningPaths.js'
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


/* ── 進場動畫 ── */
const ready = ref(false)
onMounted(() => {
  nextTick(() => {
    if (query.value.focus) document.querySelector('header input[role="combobox"]')?.focus()
    ready.value = true
    /* 自動診斷只啟動一次，之後按上一頁回來不會再跳出來 */
    if (route.query.diagnose) router.replace({ query: { ...route.query, diagnose: undefined } })
  })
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
  <div class="min-h-screen bg-[#F8F9FA] pt-20 text-[#111111]">
    <Header :keyword="searchKeyword" @search="search" />

    <FilterSidebar :levels="levels" v-model:selected-level="selectedLevel" :domain-groups="domainGroups"
      v-model:selected-domain="selectedDomain" :price-ranges="priceRanges" v-model:selected-price="selectedPrice"
      :show-filters="isListMode" :has-filters="hasFilters" @clear="clearFilters" />

    <main
      :class="['transition-all duration-500 ease-out lg:ml-[260px]', ready ? 'opacity-100' : 'translate-y-4 opacity-0']">
      <section class="mx-auto w-full max-w-[1096px] space-y-6 px-4 py-6 md:px-8 lg:px-12 lg:py-8">
        <!-- 搜尋結果與全部課程 -->
        <template v-if="isListMode">
          <div ref="resultsTop" class="flex scroll-mt-28 flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div>
              <nav aria-label="所在位置" class="text-[13px] text-[#555]"><router-link :to="{ name: 'search' }" class="hover:underline">課程大廳</router-link></nav>
              <h1 class="mt-1 text-[26px] font-black leading-9 tracking-[-0.02em]">{{ searchKeyword ? `「${searchKeyword}」的搜尋結果` : '全部課程' }}
                <span class="ml-1 text-[14px] font-semibold tracking-normal text-[#555]">{{ sortedCourses.length }} 門</span></h1>
            </div>
            <label v-if="sortedCourses.length > 1" class="flex items-center gap-2 text-[13px] text-[#555]">排序
              <select v-model="selectedSort" class="field !w-auto !py-2 !text-[13px]">
                <option value="default">{{ diagnosisResult ? '符合度' : searchKeyword ? '相關程度' : '預設' }}</option>
                <option v-for="o in sortOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
            </label>
          </div>

          <p v-if="searchNote" role="status" class="!mt-3 text-[14px] text-[#444]">{{ searchNote }}</p>

          <SearchDiagnosis v-if="filteredCourses.length >= 2" :keyword="searchKeyword" :courses="filteredCourses"
            :auto-start="Boolean(query.diagnose)" @result="diagnosisResult = $event"
            @done="currentPage > 1 && setQuery({})" />

          <template v-if="sortedCourses.length">
            <CourseList :courses="paginatedCourses" :match-results="diagnosisResult" @toggle="toggleCart" @prereq="prereqCourse = $event" />
            <Pagination v-if="totalPages > 1" :current-page="currentPage" :total-pages="totalPages"
              @update:current-page="currentPage = $event" />
          </template>
          <EmptyState v-else :has-filters="hasFilters" @clear="clearFilters" @search="search" />
        </template>

        <!-- 學習路徑 -->
        <LearningPathView v-else-if="selectedDomain !== ALL" :key="selectedDomain" :domain="selectedDomain"
          @toggle="toggleCart" @prereq="prereqCourse = $event" />

        <!-- 課程大廳 -->
        <CourseHall v-else @toggle="toggleCart" @prereq="prereqCourse = $event" />
      </section>
    </main>

    <div class="lg:ml-[260px]">
      <Footer />
    </div>

    <PrereqModal v-if="prereqCourse" :course="prereqCourse" @cancel="prereqCourse = null" @confirm="confirmPrereqAdd" />
  </div>
</template>
