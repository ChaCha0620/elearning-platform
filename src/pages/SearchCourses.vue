<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import InstructorAvatar from '../components/common/InstructorAvatar.vue'
import SidebarLayout from '../components/common/SidebarLayout.vue'
import CourseHall from '../components/search/CourseHall.vue'
import CourseList from '../components/search/CourseList.vue'
import EmptyState from '../components/search/EmptyState.vue'
import FilterSidebar from '../components/search/FilterSidebar.vue'
import LearningPathView from '../components/search/LearningPathView.vue'
import Pagination from '../components/search/Pagination.vue'
import SearchDiagnosis from '../components/search/SearchDiagnosis.vue'
import SearchHero from '../components/search/SearchHero.vue'
import TourTip from '../components/search/TourTip.vue'
import { useFit } from '../composables/useFit.js'
import { useOnboarding } from '../composables/useOnboarding.js'
import { courses } from '../data/courses.js'
import { getDomain } from '../data/domains.js'
import { findInstructors, getInstructor } from '../data/instructors.js'
import { filterCourses, priceRanges, searchCourses, sortCourses, sortOptions } from '../utils/courseSearch.js'
import { scrollWay } from '../utils/motion.js'

const ALL = '全部'
const PAGE_SIZE = 12

const route = useRoute()
const router = useRouter()
const { hasPrefs, rank, prereqs } = useFit()

/*
 * 條件全部放在網址：結果可以分享，看完課程按上一頁，篩選和頁碼都還在。
 *   q 關鍵字　by 選課方式（gap、match）　domain／level／price／fit／ready 篩選　sort 排序　page 頁碼　view 領域頁的看法（cards）
 * 離開這一頁時網址先變、畫面還在播換頁動畫，所以只在還停留時跟著更新。
 */
const query = ref(route.query)
watch(() => route.query, (q) => { if (route.name === 'search') query.value = q })

function setQuery(patch) {
  router.push({ name: 'search', query: { ...query.value, focus: undefined, page: undefined, ...patch } })
}

const keyword = computed(() => String(query.value.q || '').trim())
const pick = (key, allowed) => (allowed.includes(query.value[key]) ? query.value[key] : ALL)
const filters = computed(() => ({
  level: pick('level', ['基礎', '進階', '實戰']),
  price: pick('price', priceRanges.map((r) => r.label)),
  domain: getDomain(query.value.domain)?.name || ALL, // 名稱或代號都可以
  fit: Boolean(query.value.fit) && hasPrefs.value,
  ready: Boolean(query.value.ready)
}))
const mode = computed(() => (keyword.value || query.value.by === 'match' ? 'list' : filters.value.domain !== ALL ? 'path' : 'hall'))
/* 路徑頁的領域是「目前在哪裡」，不算篩選條件 */
const activeCount = computed(() => Object.entries(filters.value).filter(([k, v]) => (typeof v === 'boolean' ? v : v !== ALL) && !(k === 'domain' && mode.value !== 'list')).length)

const toQuery = (value) => (value === ALL || value === false ? undefined : value === true ? '1' : value)
function changeFilters(patch) {
  setQuery(Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, toQuery(v)])))
  /* 在列表中間換了篩選，從第一筆開始看 */
  if (resultsTop.value?.getBoundingClientRect().top < 0) scrollToTop(resultsTop)
}
const clearFilters = () => changeFilters({ level: ALL, price: ALL, fit: false, ready: false, ...(mode.value === 'list' && { domain: ALL }) })

/* ── 列表：搜尋結果，或「幫我比對」的全部課程 ── */
const found = computed(() => searchCourses(courses, keyword.value))
/* 搜尋講師的名字：課程上面先放這位講師的介紹 */
const people = computed(() => findInstructors(keyword.value).map(getInstructor))
const filtered = computed(() => {
  const list = filterCourses(courses, { keyword: keyword.value, level: filters.value.level, domain: filters.value.domain, price: filters.value.price })
  return filters.value.ready ? list.filter((c) => prereqs(c).every((p) => !['missing', 'cart'].includes(p.status))) : list
})
const ranking = computed(() => rank(filtered.value))
const sort = computed({
  get: () => (sortOptions.some((o) => o.value === query.value.sort) ? query.value.sort : 'default'),
  set: (value) => setQuery({ sort: value === 'default' ? undefined : value })
})
const sorted = computed(() => {
  const items = filters.value.fit ? ranking.value.items.filter((i) => i.fit?.percent >= 60) : ranking.value.items
  const list = items.map((i) => i.course)
  return sort.value === 'default' ? list : sortCourses(list, sort.value)
})
/* 有條件但這次搜尋沒有適合的，就指路到全站比對 */
const nothingFits = computed(() => keyword.value && hasPrefs.value && !filters.value.fit && sorted.value.length > 0 && !ranking.value.items.some((i) => i.fit?.percent >= 60))

const totalPages = computed(() => Math.max(1, Math.ceil(sorted.value.length / PAGE_SIZE)))
const resultsTop = ref(null)
const listTop = ref(null)
const scrollToTop = (target) => nextTick(() => target.value?.scrollIntoView({ behavior: scrollWay() }))
const page = computed({
  get: () => Math.min(totalPages.value, Math.max(1, Number.parseInt(query.value.page, 10) || 1)),
  set: (n) => {
    setQuery({ page: n > 1 ? n : undefined })
    scrollToTop(listTop)
  }
})
const paged = computed(() => sorted.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))

const search = (q) => router.push({ name: 'search', query: { q: q || undefined } })
const backToHall = () => router.push({ name: 'search' })
function pickWay(way) {
  router.push({ name: 'search', query: { by: way === 'interest' ? undefined : way } })
}

/* ── 進場動畫 ── */
const ready = ref(false)
onMounted(() => nextTick(() => {
  if (query.value.focus) document.querySelector('header input[role="combobox"]')?.focus()
  ready.value = true
}))

/* ── 新手導覽（四步）：搜尋 → 認識診斷 → 開始診斷 → 看結果 ── */
const { isTourActive, currentStep, nextStep, endTour } = useOnboarding()
const isTourStep = (step) => isTourActive.value && currentStep.value === step
const enough = computed(() => mode.value === 'list' && filtered.value.length >= 2)
const quizOpen = ref(false)
watch([enough, isTourActive, currentStep], () => { if (isTourStep(1) && enough.value) nextStep() }, { immediate: true })
/* 導覽途中回到大廳或換成沒有結果的關鍵字，就退回第一步，提示才不會指向不存在的東西 */
watch(enough, (on) => { if (!on && isTourActive.value && currentStep.value > 1) currentStep.value = 1 })
function onDiagnosed() {
  quizOpen.value = false
  if (isTourStep(2)) nextStep()
  if (isTourStep(3)) nextStep()
  setQuery({})
}
onBeforeUnmount(endTour)
</script>

<template>
  <div class="min-h-screen bg-page text-ink" @keydown.esc="endTour">
    <!-- 引導步驟遮罩 -->
    <div v-if="isTourActive && !quizOpen" class="pointer-events-none fixed inset-0 z-[31] bg-black/30"></div>

    <div :class="['relative', isTourStep(1) ? 'z-[45]' : 'z-30']">
      <Header :keyword="keyword" @search="search" />
    </div>

    <TourTip :show="isTourStep(1) && !enough" :step="1" arrow="up" class="fixed left-1/2 top-[84px] -translate-x-1/2" @end="endTour">
      <template v-if="keyword">「{{ keyword }}」的課程太少，不需要診斷。換一個主題試試，例如 <b class="text-sky">React</b> 或 <b class="text-sky">品牌</b></template>
      <template v-else>在上方搜尋列輸入想學的主題，例如 <b class="text-sky">React</b>、<b class="text-sky">品牌</b> 或 <b class="text-sky">css</b>，再按 Enter 或放大鏡</template>
    </TourTip>

    <SidebarLayout label="篩選" class="transition-[transform,opacity] duration-700 ease-(--ease-out)" :class="!ready && 'translate-y-6 opacity-0'">
      <template #side><FilterSidebar :mode="mode" :filters="filters" :has-prefs="hasPrefs" :active-count="activeCount" @change="changeFilters" @clear="clearFilters" /></template>

      <!-- 搜尋結果／幫我比對 -->
      <div v-if="mode === 'list'" class="space-y-5">
        <div ref="resultsTop">
          <SearchHero :title="keyword ? `「${keyword}」的搜尋結果` : hasPrefs ? '全部課程，依適配度排列' : '全部課程'" :total-count="sorted.length" :note="keyword ? found.note : ''" @back="backToHall" />
        </div>

        <router-link v-for="p in people" :key="p.id" :to="{ name: 'instructor', params: { id: p.id } }" class="group flex items-center gap-4 rounded-[22px] bg-white p-4 shadow-sm transition-shadow hover:shadow-md md:gap-5 md:p-5">
          <InstructorAvatar :name="p.name" class="size-16" />
          <span class="min-w-0 flex-1"><b class="block font-display text-[19px] font-normal text-ink">講師 {{ p.name }}</b><span class="mt-0.5 block text-[15px] leading-[1.6] text-body">{{ p.style }}</span></span>
          <span class="btn btn-soft btn-sm max-sm:hidden">看介紹</span><AppIcon name="caret-right" class="text-mute sm:hidden" />
        </router-link>

        <div v-if="filtered.length >= 2" :class="['relative', isTourStep(2) || isTourStep(3) || isTourStep(4) ? 'z-[45]' : '']">
          <SearchDiagnosis :keyword="keyword" :courses="keyword ? filtered : courses" :auto-start="query.by === 'match' && !keyword" @open="quizOpen = true" @close="quizOpen = false" @done="onDiagnosed" />
          <TourTip :show="isTourStep(2)" :step="2" arrow="up" has-next class="absolute left-1/2 top-full mt-3 -translate-x-1/2" @next="nextStep" @end="endTour">
            <template v-if="hasPrefs">這裡是<b class="text-sky">你的選課條件</b>，課程會依這些條件標出適配度</template>
            <template v-else>搜尋後會出現<b class="text-sky">學習診斷</b>，幫你分析搜尋結果中哪些課程最符合需求</template>
          </TourTip>
          <TourTip :show="isTourStep(3) && !quizOpen" :step="3" arrow="up" class="absolute left-1/2 top-full mt-3 -translate-x-1/2" @end="endTour">
            現在點擊<b class="text-sky">{{ hasPrefs ? '重新診斷' : '開始診斷' }}</b>，回答幾個問題就能看到推薦
          </TourTip>
          <TourTip :show="isTourStep(4)" :step="4" arrow="up" class="absolute left-1/2 top-full mt-3 -translate-x-1/2" @end="endTour">
            課程已經依<b class="text-sky">適配度</b>排好，卡片上寫著適合你的原因。想選幾門、哪個程度，都由你決定
          </TourTip>
        </div>

        <p v-if="nothingFits" class="rounded-[20px] bg-warn-soft px-5 py-4 text-[15px] text-ink">
          這次搜尋到的課和你的條件都有些距離。
          <router-link :to="{ name: 'search', query: { by: 'match' } }" class="font-bold underline underline-offset-4">看全站最適合你的課</router-link>
        </p>

        <template v-if="sorted.length">
          <div v-if="sorted.length > 1" ref="listTop" class="flex items-center justify-end gap-3 text-[15px] text-body">
            <p v-if="totalPages > 1" class="mr-auto whitespace-nowrap"><span class="max-sm:hidden">第 </span>{{ (page - 1) * PAGE_SIZE + 1 }}–{{ Math.min(page * PAGE_SIZE, sorted.length) }}<span class="max-sm:hidden"> 門，共 </span><span class="sm:hidden"> / </span>{{ sorted.length }} 門</p>
            <label for="course-sort" class="whitespace-nowrap">排序</label>
            <select id="course-sort" v-model="sort" class="field w-auto! py-2! text-[15px]!">
              <option value="default">{{ hasPrefs ? '適配度' : keyword ? '相關程度' : '預設' }}</option>
              <option v-for="o in sortOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
            </select>
          </div>
          <CourseList :courses="paged" :top-id="ranking.top" />
          <Pagination v-if="totalPages > 1" class="pt-3" :current-page="page" :total-pages="totalPages" @update:current-page="page = $event" />
        </template>
        <EmptyState v-else :has-filters="activeCount > 0" @clear="clearFilters" @back="backToHall" @search="search" />
      </div>

      <!-- 單一領域：我的組合、模組地圖、分級課程 -->
      <LearningPathView v-else-if="mode === 'path'" :key="filters.domain" :name="filters.domain" :level="filters.level" :view="query.view === 'cards' ? 'cards' : 'map'" @back="backToHall" @clear-level="changeFilters({ level: ALL })" @view="setQuery({ view: $event === 'cards' ? 'cards' : undefined })" />

      <!-- 課程大廳 -->
      <CourseHall v-else :way="query.by === 'gap' ? 'gap' : 'interest'" @select="router.push({ name: 'search', query: { domain: $event } })" @way="pickWay" />
    </SidebarLayout>

    <Footer />
  </div>
</template>
