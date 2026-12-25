<script setup>
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BackLink from '../components/common/BackLink.vue'
import CatArt from '../components/common/CatArt.vue'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import ModalHost from '../components/common/ModalHost.vue'
import AchievementCard from '../components/course/AchievementCard.vue'
import AssignmentDialog from '../components/course/AssignmentDialog.vue'
import CourseAudience from '../components/course/CourseAudience.vue'
import CourseCurriculum from '../components/course/CourseCurriculum.vue'
import CourseFacts from '../components/course/CourseFacts.vue'
import CourseFit from '../components/course/CourseFit.vue'
import CourseHeader from '../components/course/CourseHeader.vue'
import CourseHero from '../components/course/CourseHero.vue'
import CourseNotFound from '../components/course/CourseNotFound.vue'
import CourseOutcomes from '../components/course/CourseOutcomes.vue'
import InstructorCard from '../components/course/InstructorCard.vue'
import NextCourses from '../components/course/NextCourses.vue'
import NotesPanel from '../components/course/NotesPanel.vue'
import PurchaseBar from '../components/course/PurchaseBar.vue'
import QAPanel from '../components/course/QAPanel.vue'
import ReviewPanel from '../components/course/ReviewPanel.vue'
import TopicLevels from '../components/course/TopicLevels.vue'
import { useCourseContent } from '../composables/useCourseContent.js'
import { useFinalStep } from '../composables/useFinalStep.js'
import { useToast } from '../composables/useToast.js'
import { dashboardNav } from '../data/dashboardNav.js'
import { useLearningStore } from '../stores/learning.js'
import { useRewardsStore } from '../stores/rewards.js'

const UnitQuizDialog = defineAsyncComponent(() => import('../components/course/UnitQuizDialog.vue'))

/*
 * 同一門課有兩種樣子：
 *   還沒買  幫使用者判斷適不適合（適配度、適合誰、先修、能力提升、講師、時間）
 *   已擁有  回到上課（進度、大綱與作業、筆記、問答、成就）
 */
/* 會列出課程的頁面；從這些地方來的，就返回那裡 */
const ORIGINS = ['home', 'search', 'instructor', ...dashboardNav.map((n) => n.route)]

const route = useRoute()
const router = useRouter()
const learning = useLearningStore()
const rewards = useRewardsStore()
const { toast } = useToast()

const { course, enrolled, progress, nextLesson, modules } = useCourseContent(() => route.params.id)

/* 頁首的進度：每個單元有幾章、上完幾章 */
const sections = computed(() => modules.value.map((m) => ({ title: m.title, status: m.status, total: m.totalCount, done: m.completedCount })))
const nextLabel = computed(() => (nextLesson.value ? `第 ${nextLesson.value.no} 章` : ''))
const ctaVisible = ref(true)

/* 上完之後：驗收（測驗或專案成果）→ 證書；作品還沒交的話，順便提醒可以收進作品集 */
const { finalOf } = useFinalStep()
const final = computed(() => finalOf(course.value.id))
const quizResult = computed(() => learning.quizzes[course.value.id])
const certificate = computed(() => learning.certificate(course.value.id))
const spareWork = computed(() => modules.value.find((m) => m.assignment && !m.assignment.required && !m.submission))

const achievement = computed(() => rewards.badges.find((b) => b.status === 'locked' && b.courseIds.includes(course.value.id)))

function openPlayer(no) {
  router.push({ name: 'coursePlayer', params: { id: course.value.id }, query: no ? { lesson: no } : {} })
}

const quizIndex = ref(null)
const quizUnit = computed(() => modules.value.find((m) => m.index === quizIndex.value))

const openUnit = ref(null)
const assignmentUnit = computed(() => modules.value.find((m) => m.index === openUnit.value))
function openAssignment(index) {
  if (enrolled.value) openUnit.value = index
  else toast('加入課程後就能繳交作業與作品', { type: 'info' })
}
function closeAssignment() {
  openUnit.value = null
  if (route.query.work) router.replace({ query: { ...route.query, work: undefined } })
}
/* 從其他頁的「繳交專案成果」過來時，直接打開那一份 */
watch(() => route.query.work, (index) => {
  if (index && enrolled.value && modules.value.some((m) => m.index === Number(index) && m.assignment)) openUnit.value = Number(index)
}, { immediate: true })
</script>

<template>
  <div class="flex min-h-screen flex-col bg-page pt-24">
    <CourseHeader v-if="enrolled" :course-id="course.id" :progress="progress" />
    <Header v-else />
    <CourseNotFound v-if="!course" class="flex-1" />

    <main v-else :key="course.id" class="mx-auto w-full max-w-[1280px] flex-1 px-4 md:px-6">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <BackLink :to="{ name: enrolled ? 'schedule' : 'search' }" :from="ORIGINS" class="btn-ghost" />
        <nav aria-label="所在位置" class="flex flex-wrap items-center gap-x-1.5 text-[14px] max-sm:hidden">
          <router-link v-if="enrolled" :to="{ name: 'myCourses' }" class="-my-2 py-2 text-body hover:underline">已購課程</router-link>
          <router-link v-else :to="{ name: 'search', query: { domain: course.category } }" class="-my-2 py-2 text-body hover:underline">{{ course.categoryLabel }}</router-link>
          <AppIcon name="caret-right" class="text-[11px] text-mute" />
          <span aria-current="page" class="font-semibold text-ink">{{ course.title }}</span>
        </nav>
      </div>

      <CourseHero class="mt-4" :course="course" :enrolled="enrolled" :sections="sections" :next-label="nextLabel"
        @play="openPlayer(nextLesson?.no)" @preview="openPlayer(1)" @cta-visible="ctaVisible = $event" />

      <!-- 已擁有 -->
      <template v-if="enrolled">
        <section v-if="enrolled.status === 'completed'" class="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4 rounded-[28px] bg-ok-soft px-6 py-5 md:px-8">
          <CatArt :pose="certificate ? 'happy' : 'clap'" class="-my-5 w-[128px] max-sm:hidden" />
          <div class="min-w-0 flex-1 basis-[280px]">
            <h2 class="text-[22px] text-ink">{{ certificate ? '證書已核發' : `章節全部完成，只差${final.name}` }}</h2>
            <p class="mt-1 text-[15px] text-body">{{ certificate ? `編號 ${certificate.no}` : final.hint }}<template v-if="!certificate && quizResult">（最佳成績 {{ quizResult.score }}/{{ quizResult.total }}）</template></p>
            <p v-if="certificate && spareWork" class="text-[15px] text-body">做好「{{ spareWork.assignment.title }}」了嗎？<button type="button" class="min-h-9 font-semibold text-ok underline underline-offset-4" @click="openAssignment(spareWork.index)">放進我的作品</button></p>
          </div>
          <div class="flex flex-wrap gap-3">
            <router-link v-if="final.type === 'quiz'" :to="final.to" class="btn" :class="certificate ? 'btn-light' : 'btn-green'">{{ quizResult ? '再考一次' : '開始測驗' }}</router-link>
            <router-link v-else :to="final.to" class="btn" :class="certificate ? 'btn-light' : 'btn-green'">{{ certificate?.by === 'work' ? '看專案成果' : final.label }}</router-link>
            <router-link v-if="certificate" :to="{ name: 'certificate', params: { id: course.id } }" class="btn btn-green"><AppIcon name="medal" />查看證書</router-link>
          </div>
        </section>

        <div class="mt-6 grid gap-5 max-lg:grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-6">
          <div class="flex min-w-0 flex-col gap-5 lg:gap-6">
            <CourseCurriculum :units="modules" :final="enrolled.status === 'completed' ? null : final" owned @select="openPlayer" @quiz="quizIndex = $event" @assignment="openAssignment" />
            <ReviewPanel :course="course" :progress="progress" owned />
          </div>
          <!-- 上完的課，接下來上什麼比較重要：排到最前面，手機也先看到 -->
          <aside class="flex min-w-0 flex-col gap-5 max-lg:contents lg:gap-6">
            <NextCourses v-if="enrolled.status === 'completed'" class="max-lg:-order-1" :course="course" />
            <AchievementCard v-if="achievement" :badge="achievement" />
            <NotesPanel :course-id="course.id" />
            <QAPanel :course-id="course.id" can-ask />
            <NextCourses v-if="enrolled.status !== 'completed'" :course="course" />
          </aside>
        </div>
      </template>

      <!-- 還沒買；手機改成單欄，依「判斷適不適合」的順序排 -->
      <div v-else class="mt-6 grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
        <div class="flex min-w-0 flex-col gap-5 max-lg:contents lg:gap-6">
          <CourseFit :course="course" />
          <CourseAudience :course="course" />
          <CourseOutcomes class="max-lg:order-2" :course="course" />
          <CourseCurriculum class="max-lg:order-4" :units="modules" :final="final" @select="openPlayer" @quiz="quizIndex = $event" @assignment="openAssignment" />
          <ReviewPanel class="max-lg:order-6" :course="course" :progress="progress" />
        </div>
        <aside class="flex min-w-0 flex-col gap-5 max-lg:contents lg:gap-6">
          <CourseFacts class="max-lg:order-1" :course="course" />
          <InstructorCard class="max-lg:order-3" :name="course.instructor" />
          <TopicLevels class="max-lg:order-5" :course="course" />
          <QAPanel class="max-lg:order-7" :course-id="course.id" />
        </aside>
      </div>
      <PurchaseBar v-if="!enrolled" :course="course" :hidden="ctaVisible" />
    </main>

    <Footer />
    <ModalHost><AssignmentDialog v-if="assignmentUnit" :course-id="course.id" :module="assignmentUnit" @close="closeAssignment" /></ModalHost>
    <ModalHost><UnitQuizDialog v-if="quizUnit" :course-id="course.id" :unit="quizUnit" @close="quizIndex = null" @open="openPlayer" /></ModalHost>
  </div>
</template>
