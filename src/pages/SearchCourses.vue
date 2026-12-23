<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Header from '../components/common/Header.vue'
import Footer from '../components/common/Footer.vue'
import SearchHero from '../components/search/SearchHero.vue'
import FilterSidebar from '../components/search/FilterSidebar.vue'
import CourseHall from '../components/search/CourseHall.vue'
import CourseList from '../components/search/CourseList.vue'
import EmptyState from '../components/search/EmptyState.vue'
import LearningPathView from '../components/search/LearningPathView.vue'
import Pagination from '../components/search/Pagination.vue'
import PrereqModal from '../components/search/PrereqModal.vue'
import SearchDiagnosis from '../components/search/SearchDiagnosis.vue'
import TourTip from '../components/search/TourTip.vue'
import { useCart } from '../composables/useCart.js'
import { useOnboarding } from '../composables/useOnboarding.js'
import { courses } from '../data/courses.js'
import { domainGroups } from '../data/learningPaths.js'
import { filterCourses, priceRanges, sortByMatch } from '../utils/courseSearch.js'

const ALL = '全部'
const PAGE_SIZE = 6
const levels = [ALL, '基礎', '進階', '實戰']
const availableDomains = new Set(courses.map((c) => c.category))

const { toggleCart } = useCart()
const route = useRoute()
const router = useRouter()
const { isTourActive, currentStep, nextStep, endTour } = useOnboarding()

/* ── 搜尋與篩選 ── */
const searchKeyword = ref('')
const selectedLevel = ref(ALL)
const selectedDomain = ref(ALL)
const selectedPrice = ref(ALL)
const currentPage = ref(1)
const diagnosisResult = ref(null)

const isSearchMode = computed(() => searchKeyword.value.trim().length > 0)

const filteredCourses = computed(() =>
  filterCourses(courses, {
    keyword: searchKeyword.value,
    level: selectedLevel.value,
    domain: selectedDomain.value,
    price: selectedPrice.value
  })
)
const sortedCourses = computed(() => sortByMatch(filteredCourses.value, diagnosisResult.value?.items))
const totalPages = computed(() => Math.max(1, Math.ceil(sortedCourses.value.length / PAGE_SIZE)))
const paginatedCourses = computed(() => {
  const start = (currentPage.value - 1) * PAGE_SIZE
  return sortedCourses.value.slice(start, start + PAGE_SIZE)
})

/* 關鍵字以網址 ?q= 為準，結果頁才能分享，瀏覽器上一頁也正常 */
function setKeyword(q) {
  router.push({ name: 'search', query: q ? { q } : {} })
}

watch(() => route.query.q, (q) => {
  if (route.name === 'search') searchKeyword.value = String(q || '')
}, { immediate: true })

/* 條件或診斷結果改變時回到第一頁 */
watch([searchKeyword, selectedLevel, selectedDomain, selectedPrice, diagnosisResult], () => {
  currentPage.value = 1
})

function backToHall() {
  selectedDomain.value = ALL
  selectedLevel.value = ALL
  selectedPrice.value = ALL
  setKeyword('')
}

/* ── 進場與搜尋動畫 ── */
const ready = ref(false)
const searchLoading = ref(false)
let searchLoadingTimer = null

watch(searchKeyword, () => {
  clearTimeout(searchLoadingTimer)
  searchLoading.value = isSearchMode.value
  if (searchLoading.value) searchLoadingTimer = setTimeout(() => { searchLoading.value = false }, 600)
})

onMounted(() => {
  nextTick(() => {
    if (route.query.focus) document.querySelector('header input[placeholder="搜尋課程"]')?.focus()
    ready.value = true
  })
})

/* ── 實戰課程先修提醒 ── */
const prereqCourse = ref(null)

function confirmPrereqAdd() {
  toggleCart(prereqCourse.value.id)
  prereqCourse.value = null
}

/* ── 新手導覽（四步） ── */
const isTourStep = (step) => isTourActive.value && currentStep.value === step

watch([() => sortedCourses.value.length, isTourActive, currentStep], ([count]) => {
  if (isTourStep(1) && isSearchMode.value && count >= 2) nextStep()
})

function onDiagnosisOpen() {
  if (isTourStep(3)) nextStep()
}
</script>

<template>
  <div class="min-h-screen bg-[#F8F9FA] pt-20 text-[#111111]">
    <!-- 引導步驟遮罩 -->
    <div v-if="isTourActive" class="pointer-events-none fixed inset-0 z-40 bg-black/30"></div>

    <div :class="['relative', isTourStep(1) ? 'z-[45]' : '']">
      <Header :keyword="searchKeyword" @search="setKeyword" />
    </div>

    <TourTip :show="isTourStep(1) && !isSearchMode" :step="1" arrow="up"
      class="fixed left-1/2 top-[84px] -translate-x-1/2" @end="endTour">
      在上方搜尋列輸入想學的主題，例如 <b class="text-[#60A5FA]">React</b>、<b class="text-[#60A5FA]">品牌</b> 或
      <b class="text-[#60A5FA]">css</b>，然後按下 Enter 送出
    </TourTip>

    <FilterSidebar :levels="levels" v-model:selected-level="selectedLevel" :domain-groups="domainGroups"
      v-model:selected-domain="selectedDomain" :show-level-filter="isSearchMode" :available-domains="availableDomains"
      :price-ranges="priceRanges" v-model:selected-price="selectedPrice" :show-price-filter="isSearchMode" />

    <main
      :class="['transition-all duration-700 ease-out lg:ml-[260px]', ready ? 'opacity-100' : 'translate-y-6 opacity-0']">
      <section class="w-full rounded-xl bg-[#F8F9FA] px-4 py-5 md:px-8 lg:px-12">
        <div class="mx-auto w-full max-w-[1000px] space-y-5">

          <!-- 搜尋模式 -->
          <template v-if="isSearchMode">
            <SearchHero :keyword="searchKeyword" :total-count="sortedCourses.length" @back="backToHall" />

            <div :class="['relative', isTourStep(2) || isTourStep(3) ? 'z-[45]' : '']">
              <SearchDiagnosis v-if="sortedCourses.length >= 2" :keyword="searchKeyword" :courses="filteredCourses"
                @open="onDiagnosisOpen" @result="diagnosisResult = $event" />
              <TourTip :show="isTourStep(2)" :step="2" arrow="up" has-next
                class="absolute left-1/2 top-full mt-3 -translate-x-1/2" @next="nextStep" @end="endTour">
                搜尋後會出現<b class="text-[#60A5FA]">學習診斷</b>，幫你分析搜尋結果中哪些課程最符合需求
              </TourTip>
              <TourTip :show="isTourStep(3)" :step="3" arrow="up"
                class="absolute left-1/2 top-full mt-3 -translate-x-1/2" @end="endTour">
                現在點擊<b class="text-[#60A5FA]">開始診斷</b>，回答幾個問題就能看到推薦
              </TourTip>
            </div>

            <EmptyState v-if="!searchLoading && paginatedCourses.length === 0" />

            <!-- Search loading animation -->
          <Transition enter-active-class="transition duration-300 ease-out" enter-from-class="opacity-0 scale-95"
            enter-to-class="opacity-100 scale-100" leave-active-class="transition duration-200 ease-in"
            leave-from-class="opacity-100 scale-100" leave-to-class="opacity-0 scale-95">
            <div v-if="searchLoading" class="flex flex-col items-center justify-center gap-4 py-16">
              <div class="relative size-12">
                <div class="absolute inset-0 rounded-full border-[3px] border-[#E5E7EB]"></div>
                <div class="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-[#3672B5]"></div>
              </div>
              <div class="text-center">
                <p class="text-sm font-semibold text-[#333]">搜尋中</p>
                <p class="mt-1 text-xs text-[#999]">正在為你篩選最合適的課程...</p>
              </div>
            </div>
          </Transition>

            <template v-if="!searchLoading">
              <CourseList v-if="paginatedCourses.length > 0" :courses="paginatedCourses"
                :match-results="diagnosisResult" @toggle="toggleCart" @prereq="prereqCourse = $event" />
              <Pagination :current-page="currentPage" :total-pages="totalPages"
                @update:current-page="currentPage = $event" />
            </template>
          </template>

          <!-- 學習路徑 -->
          <LearningPathView v-else-if="selectedDomain !== ALL" :domain="selectedDomain" @back="backToHall"
            @toggle="toggleCart" @prereq="prereqCourse = $event" />

          <!-- 課程大廳 -->
          <CourseHall v-else @select="selectedDomain = $event" />
        </div>
      </section>
    </main>

    <div class="lg:ml-[260px]">
      <Footer />
    </div>
  </div>

  <Teleport to="body">
    <TourTip :show="isTourStep(4)" :step="4" class="fixed bottom-6 left-4 z-[60] md:left-6" @end="endTour">
      診斷會從搜尋結果中挑出<b class="text-[#60A5FA]">最適合你的課程</b>並說明原因。換個關鍵字就會重新分析
    </TourTip>
  </Teleport>

  <PrereqModal v-if="prereqCourse" :course="prereqCourse" @cancel="prereqCourse = null" @confirm="confirmPrereqAdd" />
</template>
