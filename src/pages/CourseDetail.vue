<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import CourseCover from '../components/common/CourseCover.vue'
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
import { getCourse } from '../data/courses.js'
import { prerequisites } from '../data/prerequisites.js'
import { coursePathImpact, pathSkills } from '../data/skills.js'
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

/* 完成後對各技能的加分，取最明顯的四項 */
const gains = computed(() => Object.entries(coursePathImpact[course.value.id] || {})
  .flatMap(([path, impact]) => Object.entries(impact).map(([key, value]) => ({ label: pathSkills[path].dimensions.find((d) => d.key === key)?.label, value })))
  .filter((g) => g.label).sort((a, b) => b.value - a.value).slice(0, 4))
const prereqs = computed(() => (prerequisites[course.value.id] || []).map((id) => ({ ...getCourse(id), owned: learning.isOwned(id) })))

const hero = computed(() => {
  const c = course.value
  const done = enrolled.value?.completedChapters ?? 0
  return {
    courseId: c.id,
    owned: Boolean(enrolled.value),
    inCart: isInCart(c.id),
    price: c.price,
    rating: c.rating,
    students: c.students,
    gains: gains.value,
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

/* ── 分頁：課綱、評價、討論各自獨立，不再擠在側欄 ── */
const tab = ref('content')
const tabs = computed(() => [
  { key: 'content', label: '課程內容' }, { key: 'reviews', label: '評價' }, { key: 'qa', label: '討論區' }
])
const perks = computed(() => [
  `上完整 ${course.value.lessonCount} 章，進度自動記錄`, '在影片任何一刻記筆記，點一下跳回去',
  '自動排進你有空的時段', quiz.value ? '通過結業測驗領取證書' : '上完全部章節領取證書'
])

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
function add(ids) {
  showPrereq.value = false
  ids.forEach((id) => addToCart(id))
  toast(ids.length > 1 ? `已加入 ${ids.length} 門課` : '已加入購物車', { action: '去結帳', onAction: () => router.push({ name: 'checkout' }) })
}
function buy() {
  if (course.value.module === '實戰') showPrereq.value = true
  else add([course.value.id])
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
      <nav aria-label="所在位置" class="flex flex-wrap items-center gap-x-2 text-[13px] text-[#555]">
        <router-link :to="{ name: enrolled ? 'myCourses' : 'search' }" class="hover:underline">{{ enrolled ? '我的課程' : '課程大廳' }}</router-link>
        <span class="text-[#5F6673]">/</span>
        <router-link :to="{ name: 'search', query: { domain: course.category } }" class="hover:underline">{{ course.categoryLabel }}</router-link>
      </nav>

      <CourseHero class="mt-3" v-bind="hero" :sections="sections" @play="openPlayer(nextLesson?.no)" @preview="openPlayer(1)" @buy="buy" />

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

      <div class="grid items-start gap-8 pt-8 lg:grid-cols-[1fr_340px]">
        <div class="min-w-0">
          <div role="tablist" aria-label="課程資訊" class="mb-6 flex gap-6 border-b border-[#D9DDE4]">
            <button v-for="t in tabs" :key="t.key" role="tab" :aria-selected="tab === t.key" type="button" @click="tab = t.key"
              class="-mb-px border-b-[3px] pb-3 pt-1 text-[15px] font-bold transition-colors"
              :class="tab === t.key ? 'border-[#3672B5] text-[#111]' : 'border-transparent text-[#555] hover:text-[#111]'">{{ t.label }}</button>
          </div>
          <CourseCurriculum v-show="tab === 'content'" :modules="outline" :totalUnits="modules.length" :totalChapters="course.lessonCount"
            :totalAssignments="assignmentCount" :owned="Boolean(enrolled)" @select="openPlayer" @assignment="selectAssignment" />
          <ReviewPanel v-if="tab === 'reviews'" :course="course" :progress="progress" :owned="Boolean(enrolled)" />
          <section v-if="tab === 'qa'" class="panel"><QuestionPanel :courseId="course.id" :canAsk="Boolean(enrolled)" /></section>
        </div>

        <aside class="flex min-w-0 flex-col gap-5 lg:sticky lg:top-24">
          <section v-if="prereqs.length && !enrolled" class="panel">
            <h2 class="panel-title">建議先學過</h2>
            <ul class="mt-3 space-y-1">
              <li v-for="c in prereqs" :key="c.id">
                <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="flex items-center gap-3 rounded-[10px] p-2 transition-colors hover:bg-[#F3F5F8]">
                  <CourseCover :course-id="c.id" compact class="h-10 w-14 shrink-0 rounded-[8px]" />
                  <span class="min-w-0 text-[13px] font-bold leading-5 text-[#111]">{{ c.title }}<span class="block font-medium text-[#5F6673]">{{ c.owned ? '已擁有' : c.price }}</span></span>
                </router-link>
              </li>
            </ul>
          </section>

          <AchievementCard v-if="achievement" :badge="achievement.name" :symbol="achievement.symbol"
            :description="achievement.description" :reward="achievement.rewardLabel" :progress="achievement.progress" :hint="achievement.remainText" />

          <section v-if="enrolled" class="panel">
            <div class="flex items-center justify-between">
              <h2 class="panel-title">本課筆記 {{ notes.length || '' }}</h2>
              <button v-if="notes.length > 3" class="text-[13px] font-medium text-[#3672B5] hover:underline" @click="showAllNotes = !showAllNotes">{{ showAllNotes ? '收合' : '全部' }}</button>
            </div>
            <TransitionGroup name="list" tag="div" class="relative mt-3 flex flex-col gap-2">
              <NoteItem v-for="n in showAllNotes ? notes : notes.slice(0, 3)" :key="n.id" :note="n" :caption="`章節 ${lessonLabel(n.lessonNo)}`" />
            </TransitionGroup>
            <p v-if="!notes.length" class="py-4 text-center text-[13px] text-[#555]">上課時可以邊看邊記，點筆記就能跳回影片。</p>
          </section>

          <section v-if="!enrolled" class="panel">
            <h2 class="panel-title">購買後可以</h2>
            <ul class="mt-3 space-y-2.5 text-[14px] text-[#444]">
              <li v-for="t in perks" :key="t" class="flex gap-2.5"><i class="fa-solid fa-check mt-1 text-[12px] text-[#1A5C3A]"></i>{{ t }}</li>
            </ul>
          </section>
        </aside>
      </div>
    </main>

    <Footer />
    <!-- 手機：捲到哪裡都能購買或繼續上課 -->
    <div v-if="course" class="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-[#D9DDE4] bg-white px-4 py-3 md:hidden">
      <template v-if="enrolled">
        <span class="flex-1 text-[14px] font-semibold text-[#333]">已完成 {{ progress }}%</span>
        <button class="btn !px-6 !py-3" @click="openPlayer(nextLesson?.no)">{{ !nextLesson ? '複習課程' : progress ? '繼續上課' : '開始上課' }}</button>
      </template>
      <template v-else>
        <b class="flex-1 text-[20px] font-black tracking-[-0.02em] text-[#111]">{{ course.price }}</b>
        <router-link v-if="hero.inCart" :to="{ name: 'checkout' }" class="btn !bg-[#1A5C3A] !px-6 !py-3">前往結帳</router-link>
        <button v-else class="btn !px-6 !py-3" @click="buy">加入購物車</button>
      </template>
    </div>
    <AssignmentDialog v-if="assignmentModule" :courseId="course.id" :module="assignmentModule" @close="openAssignment = null" />
    <PrereqModal v-if="showPrereq" :course="course" @cancel="showPrereq = false" @confirm="add" />
  </div>
</template>
