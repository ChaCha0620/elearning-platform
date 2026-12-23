<script setup>
import { ref, computed, onMounted } from 'vue'
import HeaderLoggedIn from '../../components/common/HeaderLoggedIn.vue'
import Footer from '../../components/common/Footer.vue'
import ScheduleSidebar from '../../components/schedule/ScheduleSidebar.vue'
import SkillRadar from '../../components/skill/SkillRadar.vue'
import { pathSkills } from '../../data/skills.js'
import { useLearningStore } from '../../stores/learning.js'
import {
  getEstimatedGain, getGapAdvice, getHelpfulCourses, getPathDimensions, getPathInProgress,
  getPathMastery, getPathRecommendations, getTopGaps
} from '../../utils/skillAnalysis.js'

/* 已購課程與進度一律讀學習紀錄，完成章節後分數會跟著變 */
const learning = useLearningStore()
const enrolled = computed(() => learning.enrolledCourses)

/* 進場後才把進度條拉到目標寬度，產生動畫 */
const animated = ref(false)
onMounted(() => requestAnimationFrame(() => { animated.value = true }))

const pathList = Object.entries(pathSkills).map(([key, val]) => ({ key, ...val }))
const selectedPath = ref('frontendDev')
const currentPathInfo = computed(() => pathSkills[selectedPath.value])

const pathDimensions = computed(() => getPathDimensions(selectedPath.value, enrolled.value))
const pathMastery = computed(() => getPathMastery(pathDimensions.value))
const topGaps = computed(() => getTopGaps(pathDimensions.value))
const pathInProgressCourses = computed(() => getPathInProgress(selectedPath.value, enrolled.value))
const recommendations = computed(() => getPathRecommendations(selectedPath.value, enrolled.value))

const completedCount = computed(() => enrolled.value.filter((c) => c.status === 'completed').length)
const inProgressCount = computed(() => enrolled.value.filter((c) => c.status === 'in-progress').length)
const totalHours = computed(() => Math.round(enrolled.value.reduce((sum, c) => sum + c.doneHours, 0) * 10) / 10)

function levelColor(level) {
  return {
    基礎: 'bg-emerald-50 text-emerald-700',
    進階: 'bg-purple-50 text-purple-700',
    實戰: 'bg-orange-50 text-orange-700'
  }[level]
}
</script>

<template>
  <div class="min-h-screen bg-[#F8F9FA]">
    <!-- Header -->
    <HeaderLoggedIn userName="小凌" />

    <!-- Body -->
    <div class="flex pt-20">
      <!-- Sidebar -->
      <ScheduleSidebar userName="小凌" activeItem="能力指標" />

      <!-- Main content -->
      <main class="min-w-0 flex-1 px-4 pb-9 pt-20 md:px-8 lg:ml-[260px] lg:px-16 lg:py-9">
        <div class="mx-auto flex max-w-[1120px] flex-col gap-10">

          <!-- ===== Page header ===== -->
          <section>
            <h1 class="text-[26px] font-black leading-[36px] md:text-[32px] md:leading-[42px] tracking-[-0.64px] text-[#111]">能力指標</h1>
            <p class="mt-2 text-sm font-medium leading-[21px] tracking-[0.14px] text-[#555]">
              根據你的學習歷程，追蹤技能成長、找出能力缺口並取得補強建議。
            </p>
          </section>

          <!-- ===== 區塊 A：總覽 KPI + 分組技能條 ===== -->
          <section class="flex flex-col gap-6">
            <!-- KPI 小卡 -->
            <div class="grid grid-cols-3 gap-3 md:gap-5">
              <div class="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm md:p-6">
                <p class="text-xs font-semibold uppercase tracking-wider text-[#888]">已完成課程</p>
                <p class="mt-2 text-3xl font-extrabold text-[#111]">{{ completedCount }}</p>
              </div>
              <div class="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm md:p-6">
                <p class="text-xs font-semibold uppercase tracking-wider text-[#888]">進行中課程</p>
                <p class="mt-2 text-3xl font-extrabold text-[#3672B5]">{{ inProgressCount }}</p>
              </div>
              <div class="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm md:p-6">
                <p class="text-xs font-semibold uppercase tracking-wider text-[#888]">總學習時數</p>
                <p class="mt-2 text-3xl font-extrabold text-[#111]">
                  {{ totalHours }}<span class="ml-1 text-base font-semibold text-[#999]">hr</span>
                </p>
              </div>
            </div>

            <!-- 技能雷達：路徑選擇 + 技能條 -->
            <div class="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm md:p-6">
              <div class="mb-6 flex items-center justify-between">
                <div>
                  <h2 class="text-lg font-bold text-[#111]">技能雷達</h2>
                  <p class="mt-1 text-sm text-[#888]">
                    選擇學習路徑，比較目前能力與目標的差距。
                  </p>
                </div>
                <!-- 路徑掌握度圓圈 -->
                <div class="flex flex-col items-center gap-1">
                  <div class="relative grid size-16 place-items-center">
                    <svg class="absolute inset-0" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="15.5" fill="none" stroke="#EEF2F7" stroke-width="3" />
                      <circle
                        cx="18" cy="18" r="15.5" fill="none"
                        :stroke="currentPathInfo.color" stroke-width="3" stroke-linecap="round"
                        :stroke-dasharray="97.4"
                        :stroke-dashoffset="animated ? 97.4 - (97.4 * pathMastery / 100) : 97.4"
                        transform="rotate(-90 18 18)"
                        class="transition-all duration-[1200ms] ease-out"
                      />
                    </svg>
                    <span class="text-sm font-extrabold text-[#111]">{{ pathMastery }}%</span>
                  </div>
                  <span class="text-[11px] font-medium text-[#888]">路徑掌握度</span>
                </div>
              </div>

              <!-- 路徑選擇器 -->
              <div class="mb-6 flex flex-wrap gap-2">
                <button
                  v-for="p in pathList"
                  :key="p.key"
                  @click="selectedPath = p.key"
                  class="rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-200"
                  :class="selectedPath === p.key
                    ? 'bg-[#1B3A5C] text-white shadow-md'
                    : 'bg-[#EEF2F7] text-[#555] hover:bg-[#E1E5EB]'"
                >
                  <i :class="p.icon" class="mr-1.5 text-xs"></i>
                  {{ p.label }}
                </button>
              </div>

              <div class="grid items-center gap-6 lg:grid-cols-2">
                <SkillRadar :dimensions="pathDimensions" :color="currentPathInfo.color" :title="currentPathInfo.label" />

                <!-- 路徑技能條 -->
                <div
                  class="rounded-xl p-5"
                  :class="currentPathInfo.color === '#3672B5' ? 'bg-blue-50/60' : 'bg-purple-50/60'"
                >
                  <div class="mb-4 flex items-center justify-between">
                    <div class="flex items-center gap-2">
                      <span
                        class="grid size-7 place-items-center rounded-lg text-white"
                        :style="{ backgroundColor: currentPathInfo.color }"
                      >
                        <i :class="currentPathInfo.icon" class="text-xs"></i>
                      </span>
                      <span class="text-sm font-bold text-[#333]">{{ currentPathInfo.label }}</span>
                    </div>
                  </div>
  
                  <div class="flex flex-col gap-5">
                    <div v-for="dim in pathDimensions" :key="dim.key">
                      <div class="mb-1.5 flex items-center justify-between">
                        <div class="flex items-center gap-2">
                          <span class="text-sm font-medium text-[#333]">{{ dim.label }}</span>
                          <span class="rounded-md px-1.5 py-0.5 text-[10px] font-semibold" :class="dim.level.bg">
                            {{ dim.level.label }}
                          </span>
                        </div>
                        <span class="text-xs font-semibold" :class="dim.current >= dim.target ? 'text-emerald-600' : 'text-[#555]'">
                          {{ dim.current }}%
                        </span>
                      </div>
                      <!-- Progress bar -->
                      <div class="relative h-3 w-full overflow-hidden rounded-full bg-white/80">
                        <div
                          class="absolute top-0 h-full border-r-2 border-dashed border-[#CBD5E1]"
                          :style="{ left: dim.target + '%' }"
                        />
                        <div
                          class="h-full rounded-full transition-all duration-[1000ms] ease-out"
                          :style="{ backgroundColor: currentPathInfo.color, width: animated ? Math.min(dim.current, 100) + '%' : '0%' }"
                        />
                      </div>
                      <!-- 狀態文字 -->
                      <div class="mt-1 flex items-center justify-between text-[11px]">
                        <span v-if="dim.current >= dim.target" class="text-emerald-600 font-medium">已達標</span>
                        <span v-else-if="dim.current >= dim.target * 0.7" class="text-[#888]">接近目標，再加把勁</span>
                        <span v-else-if="dim.current >= dim.target * 0.4" class="text-[#888]">持續學習中</span>
                        <span v-else class="text-[#888]">建議開始探索此領域</span>
                        <span class="text-[#BCBCBC]">{{ dim.current }} / {{ dim.target }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 等級說明 -->
              <div class="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                <span class="text-[11px] text-[#999]">等級參考：</span>
                <span class="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">入門 0–19</span>
                <span class="rounded-md bg-purple-50 px-1.5 py-0.5 text-[10px] font-semibold text-purple-600">初學 20–44</span>
                <span class="rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-600">熟練 45–69</span>
                <span class="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600">精通 70–89</span>
                <span class="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600">大師 90+</span>
              </div>
            </div>
          </section>

          <!-- ===== 區塊 B：課程進度與成長 ===== -->
          <section v-if="pathInProgressCourses.length" class="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm md:p-6">
            <h2 class="mb-1 text-lg font-bold text-[#111]">進行中的課程</h2>
            <p class="mb-5 text-sm text-[#888]">與「{{ currentPathInfo.label }}」路徑相關的進行中課程，完成後可提升對應技能。</p>

            <div class="grid gap-5 md:grid-cols-2">
              <div
                v-for="course in pathInProgressCourses"
                :key="course.id"
                class="flex flex-col gap-4 rounded-xl border border-[#E4E6EA] p-4 sm:flex-row transition-all duration-200 hover:shadow-md"
              >
                <!-- Thumbnail -->
                <img
                  :src="course.thumb"
                  :alt="course.title"
                  class="h-32 w-full shrink-0 rounded-lg object-cover sm:h-24 sm:w-36"
                />

                <!-- Info -->
                <div class="flex flex-1 flex-col justify-between">
                  <div>
                    <h3 class="text-sm font-bold leading-5 text-[#111]">{{ course.title }}</h3>
                    <div class="mt-1.5 flex items-center gap-2">
                      <span class="rounded-md px-2 py-0.5 text-[11px] font-semibold" :class="levelColor(course.level)">
                        {{ course.level }}
                      </span>
                      <span class="text-xs text-[#999]">{{ course.category }}</span>
                    </div>
                  </div>

                  <!-- progress -->
                  <div class="mt-2">
                    <div class="mb-1 flex items-center justify-between text-xs text-[#555]">
                      <span>完成 {{ course.progress }}%</span>
                      <span class="text-[#999]">剩餘 {{ course.remainHours }} hr</span>
                    </div>
                    <div class="h-1.5 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                      <div
                        class="h-full rounded-full bg-[#3672B5] transition-all duration-500"
                        :style="{ width: course.progress + '%' }"
                      />
                    </div>
                  </div>

                  <!-- Skill tag -->
                  <div class="mt-2">
                    <span class="inline-flex items-center rounded-md bg-[#EEF2F7] px-2 py-0.5 text-[11px] font-semibold text-[#3672B5]">
                      <i class="fa-solid fa-bolt mr-1 text-[10px]"></i>
                      強化：{{ course.topSkillLabel }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- ===== 區塊 C：能力缺口與補強建議 ===== -->
          <section class="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm md:p-6">
            <h2 class="mb-1 text-lg font-bold text-[#111]">能力缺口與補強建議</h2>
            <p class="mb-5 text-sm text-[#888]">「{{ currentPathInfo.label }}」路徑中，目前與目標差距最大的技能維度。</p>

            <div class="flex flex-col gap-6">
              <div
                v-for="gap in topGaps"
                :key="gap.key"
                class="rounded-xl border border-amber-100 bg-amber-50/40 p-5"
              >
                <!-- Gap header -->
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-3">
                    <span class="grid size-9 place-items-center rounded-lg bg-amber-100 text-amber-600">
                      <i class="fa-solid fa-triangle-exclamation text-sm"></i>
                    </span>
                    <div>
                      <p class="text-sm font-bold text-[#111]">{{ gap.label }}</p>
                      <p class="text-xs text-[#888]">
                        目前 <span class="font-semibold text-[#333]">{{ gap.current }}</span>
                        ／ 目標 <span class="font-semibold text-[#333]">{{ gap.target }}</span>
                        　缺口 <span class="font-semibold text-amber-600">{{ gap.gap }}</span>
                      </p>
                    </div>
                  </div>
                  <!-- 達成率 badge -->
                  <span class="shrink-0 rounded-full px-3 py-1 text-xs font-bold"
                    :class="gap.pct >= 80 ? 'bg-emerald-50 text-emerald-600' : gap.pct >= 50 ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-700'">
                    達成 {{ gap.pct }}%
                  </span>
                </div>

                <!-- 缺口視覺化進度條 -->
                <div class="mt-3 flex items-center gap-2">
                  <div class="h-2 flex-1 overflow-hidden rounded-full bg-[#E5E7EB]">
                    <div class="h-full rounded-full transition-all duration-700"
                      :class="gap.pct >= 80 ? 'bg-emerald-500' : gap.pct >= 50 ? 'bg-blue-500' : 'bg-amber-500'"
                      :style="{ width: gap.pct + '%' }"></div>
                  </div>
                  <span class="text-[11px] font-semibold text-[#999]">{{ gap.current }}/{{ gap.target }}</span>
                </div>

                <!-- Advice -->
                <p class="mt-3 text-sm leading-relaxed text-[#555]">
                  {{ getGapAdvice(selectedPath, gap, enrolled) }}
                </p>

                <!-- 進行中的相關課程 -->
                <div v-if="getHelpfulCourses(selectedPath, gap.key, enrolled).length" class="mt-4">
                  <p class="mb-2 text-xs font-semibold text-[#555]">
                    <i class="fa-solid fa-spinner fa-spin-pulse mr-1 text-[10px] text-[#3672B5]"></i>
                    進行中的相關課程
                  </p>
                  <div class="flex flex-wrap gap-3">
                    <div
                      v-for="rc in getHelpfulCourses(selectedPath, gap.key, enrolled)"
                      :key="rc.id"
                      class="flex items-center gap-3 rounded-lg border border-[#E4E6EA] bg-white px-4 py-3"
                    >
                      <img :src="rc.thumb" :alt="rc.title" class="h-10 w-16 rounded object-cover" />
                      <div>
                        <p class="text-xs font-bold text-[#111]">{{ rc.title }}</p>
                        <div class="mt-0.5 flex items-center gap-2">
                          <span class="inline-block rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                            進度 {{ rc.progress }}%
                          </span>
                          <span v-if="getEstimatedGain(rc, selectedPath, gap.key) > 0"
                            class="inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                            完成後預估 +{{ getEstimatedGain(rc, selectedPath, gap.key) }} 分
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 推薦未購買的課程（路徑層級） -->
              <div v-if="recommendations.length" class="rounded-xl border border-amber-200 bg-[#FFFBF0] p-5">
                <p class="mb-3 text-sm font-bold text-[#111]">
                  <i class="fa-solid fa-cart-plus mr-1.5 text-xs text-amber-600"></i>
                  推薦課程 — 強化「{{ currentPathInfo.label }}」路徑
                </p>
                <div class="flex flex-wrap gap-3">
                  <router-link
                    v-for="uc in recommendations"
                    :key="uc.id"
                    :to="{ name: 'courseDetail', params: { id: uc.id } }"
                    class="flex items-center gap-3 rounded-lg border border-amber-200 bg-white px-4 py-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <img :src="uc.thumb" :alt="uc.title" class="h-10 w-16 rounded object-cover" />
                    <div>
                      <p class="text-xs font-bold text-[#111]">{{ uc.title }}</p>
                      <div class="mt-0.5 flex items-center gap-2">
                        <span class="rounded px-1.5 py-0.5 text-[10px] font-semibold" :class="levelColor(uc.level)">
                          {{ uc.level }}
                        </span>
                        <span class="text-[11px] font-bold text-amber-700">{{ uc.price }}</span>
                      </div>
                      <p v-if="uc.reason" class="mt-1 text-[10px] leading-tight text-[#888]">{{ uc.reason }}</p>
                    </div>
                  </router-link>
                </div>
              </div>

              <p v-if="!topGaps.length" class="text-sm text-[#888]">
                此路徑目前沒有明顯能力缺口，繼續保持！
              </p>
            </div>
          </section>

        </div>
      </main>
    </div>

    <!-- Footer -->
    <div class="lg:ml-[260px]">
      <Footer />
    </div>
  </div>
</template>
