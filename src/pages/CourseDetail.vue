<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import NoteItem from '../components/common/NoteItem.vue'
import QuestionPanel from '../components/common/QuestionPanel.vue'
import AchievementCard from '../components/course/AchievementCard.vue'
import AssignmentDialog from '../components/course/AssignmentDialog.vue'
import CourseCurriculum from '../components/course/CourseCurriculum.vue'
import CourseHero from '../components/course/CourseHero.vue'
import CourseNotFound from '../components/course/CourseNotFound.vue'
import ReviewPanel from '../components/course/ReviewPanel.vue'
import PrereqModal from '../components/search/PrereqModal.vue'
import { useCart } from '../composables/useCart.js'
import { useCourseContent } from '../composables/useCourseContent.js'
import { useToast } from '../composables/useToast.js'
import { getQuiz } from '../data/courseQuizzes.js'
import { useLearningStore } from '../stores/learning.js'
import { useNotesStore } from '../stores/notes.js'
import { useRewardsStore } from '../stores/rewards.js'

const route = useRoute()
const router = useRouter()
const learning = useLearningStore()
const notesStore = useNotesStore()
const rewards = useRewardsStore()
const { isInCart, addToCart } = useCart()
const { toast } = useToast()

const { course, enrolled, progress, nextLesson, modules } = useCourseContent(() => route.params.id)

const statusText = { completed: '已完成', 'in-progress': '進行中', 'not-started': '尚未開始' }

const hero = computed(() => {
  const c = course.value
  const done = enrolled.value?.completedChapters ?? 0
  return {
    courseId: c.id,
    owned: Boolean(enrolled.value),
    inCart: isInCart(c.id),
    price: c.price,
    status: enrolled.value ? statusText[enrolled.value.status] : '尚未購買',
    title: c.title,
    description: c.description,
    instructor: c.instructor,
    totalChapters: c.lessonCount,
    totalHours: String(c.hours),
    completedChapters: done,
    remainingChapters: c.lessonCount - done,
    progressPercent: progress.value,
    estimatedHours: (c.hours - (enrolled.value?.doneHours ?? 0)).toFixed(1),
    nextLabel: nextLesson.value?.label || ''
  }
})

const sections = computed(() =>
  modules.value.map((m) => ({
    label: `單元 ${m.index}`,
    chapters: `${m.lessons[0].label} ~ ${m.lessons.at(-1).label}`,
    percent: Math.round((m.completedCount / m.totalCount) * 100),
    status: m.status
  })))

const outline = computed(() =>
  modules.value.map((m) => ({
    title: `單元 ${m.index}：${m.title}`,
    meta: `${m.totalCount} 支影片${m.assignment ? ' · 1 份作業' : ''}`,
    status: m.status,
    owned: Boolean(enrolled.value),
    defaultOpen: m.status === 'current' || (!enrolled.value && m.index === 1),
    lessons: [
      ...m.lessons.map((l) => ({
        no: l.no, title: `${l.label} ${l.title}`, duration: l.duration, status: l.status, isCurrent: l.status === 'current'
      })),
      ...(m.assignment
        ? [{ no: m.index, isAssignment: true, title: m.assignment, duration: '選做，不計入課程進度', status: m.submission ? 'done' : 'current' }]
        : [])
    ]
  })))
const assignmentCount = computed(() => modules.value.filter((m) => m.assignment).length)

/* ── 結業：測驗與證書 ── */
const quiz = computed(() => getQuiz(course.value.id))
const quizResult = computed(() => learning.quizzes[course.value.id])
const certificate = computed(() => learning.certificate(course.value.id))
const isFinished = computed(() => enrolled.value?.status === 'completed')

/* ── 筆記 ── */
const notes = computed(() => notesStore.forCourse(course.value.id))
const showAllNotes = ref(false)
const lessonLabel = (no) => modules.value.flatMap((m) => m.lessons).find((l) => l.no === no)?.label

/* 和這門課有關、還沒解鎖的成就 */
const achievement = computed(() =>
  enrolled.value ? rewards.badges.find((b) => b.status === 'locked' && b.courseIds.includes(course.value.id)) : null)

function openPlayer(no) {
  router.push({ name: 'coursePlayer', params: { id: course.value.id }, query: no ? { lesson: no } : {} })
}

/* 實戰課先提醒先修課，與搜尋頁一致 */
const showPrereq = ref(false)
function buy() {
  if (course.value.module === '實戰' && !showPrereq.value) return (showPrereq.value = true)
  showPrereq.value = false
  addToCart(course.value.id)
  toast('已加入購物車', { action: '去結帳', onAction: () => router.push({ name: 'checkout' }) })
}

const openAssignment = ref(null)
const assignmentModule = computed(() => modules.value.find((m) => m.index === openAssignment.value))
function selectAssignment(index) {
  if (!enrolled.value) return toast('購買課程後即可繳交作業', { type: 'info' })
  openAssignment.value = index
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#F8F9FA] pt-20">
    <Header />
    <CourseNotFound v-if="!course" class="flex-1" />

    <main v-else :key="course.id" class="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-12 pt-5 md:px-10 lg:px-16">
      <router-link :to="{ name: enrolled ? 'myCourses' : 'search' }"
        class="mb-3 inline-flex items-center gap-[7px] text-[13px] font-medium text-[#666] transition-colors duration-200 hover:text-[#222]">
        <i class="fa-solid fa-chevron-left text-[12px]"></i>
        {{ enrolled ? '返回我的課程' : '返回探索課程' }}
      </router-link>
      <nav aria-label="所在位置" class="flex items-center gap-[6px] text-[13px]">
        <router-link :to="{ name: 'search', query: { domain: course.category } }" class="text-[#666] hover:underline">{{ course.categoryLabel }}</router-link>
        <i class="fa-solid fa-chevron-right text-[11px] text-[#777]"></i>
        <span class="font-semibold text-[#3672B5]">{{ course.title }}</span>
      </nav>

      <CourseHero class="mt-4" v-bind="hero" :sections="sections" @play="openPlayer(nextLesson?.no)" @preview="openPlayer(1)" @buy="buy" />

      <!-- 上完課之後：測驗 → 證書 -->
      <section v-if="isFinished" class="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#BFE3CF] bg-[#EAFAF1] px-6 py-5">
        <div>
          <h2 class="text-[16px] font-extrabold text-[#1A5C3A]">{{ certificate ? '證書已核發' : '章節全部完成，只差結業測驗' }}</h2>
          <p class="mt-1 text-[13px] text-[#2F5D45]">
            {{ certificate ? `編號 ${certificate.no}` : `${quiz.length} 題選擇題，答對 80% 即可領取證書${quizResult ? `（最佳成績 ${quizResult.score}/${quizResult.total}）` : ''}` }}
          </p>
        </div>
        <div class="flex gap-3">
          <router-link v-if="quiz" :to="{ name: 'courseQuiz', params: { id: course.id } }" class="btn" :class="{ 'btn-ghost': certificate }">
            {{ quizResult ? '再考一次' : '開始測驗' }}
          </router-link>
          <router-link v-if="certificate" :to="{ name: 'certificate', params: { id: course.id } }" class="btn !bg-[#1A5C3A]"><i class="fa-solid fa-award"></i>查看證書</router-link>
        </div>
      </section>

      <div class="grid gap-7 py-10 lg:grid-cols-[2fr_1fr]">
        <div class="flex min-w-0 flex-col gap-8">
          <CourseCurriculum :modules="outline" :totalUnits="modules.length" :totalChapters="course.lessonCount"
            :totalAssignments="assignmentCount" @select="openPlayer" @assignment="selectAssignment" />
          <ReviewPanel :course="course" :progress="progress" :owned="Boolean(enrolled)" />
        </div>

        <aside class="flex min-w-0 flex-col gap-5">
          <AchievementCard v-if="achievement" :badge="achievement.name" :symbol="achievement.symbol"
            :description="achievement.description" :reward="achievement.rewardLabel" :progress="achievement.progress" :hint="achievement.remainText" />

          <section v-if="enrolled" class="panel">
            <div class="flex items-center justify-between">
              <h2 class="panel-title">本課筆記 {{ notes.length || '' }}</h2>
              <button v-if="notes.length > 3" class="text-[12px] font-medium text-[#3672B5] hover:underline" @click="showAllNotes = !showAllNotes">{{ showAllNotes ? '收合' : '全部' }}</button>
            </div>
            <TransitionGroup name="list" tag="div" class="relative mt-3 flex flex-col gap-2">
              <NoteItem v-for="n in showAllNotes ? notes : notes.slice(0, 3)" :key="n.id" :note="n" :caption="`章節 ${lessonLabel(n.lessonNo)}`" />
            </TransitionGroup>
            <p v-if="!notes.length" class="py-4 text-center text-[13px] text-[#666]">上課時可以邊看邊記，點筆記就能跳回影片。</p>
          </section>

          <section class="panel">
            <h2 class="panel-title mb-4">討論區</h2>
            <QuestionPanel :courseId="course.id" :canAsk="Boolean(enrolled)" />
          </section>
        </aside>
      </div>
    </main>

    <Footer />
    <AssignmentDialog v-if="assignmentModule" :courseId="course.id" :module="assignmentModule" @close="openAssignment = null" />
    <PrereqModal v-if="showPrereq" :course="course" @cancel="showPrereq = false" @confirm="buy" />
  </div>
</template>
