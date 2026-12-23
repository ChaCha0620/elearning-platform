<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CourseHeaderNav from '../components/course/CourseHeaderNav.vue'
import CourseHero from '../components/course/CourseHero.vue'
import CourseCurriculum from '../components/course/CourseCurriculum.vue'
import CourseNotFound from '../components/course/CourseNotFound.vue'
import AchievementCard from '../components/course/AchievementCard.vue'
import NotesPanel from '../components/course/NotesPanel.vue'
import QAPanel from '../components/course/QAPanel.vue'
import { useCourseContent } from '../composables/useCourseContent.js'
import { useCart } from '../composables/useCart.js'
import { getBadges } from '../data/achievements.js'
import { useLearningStore } from '../stores/learning.js'

const route = useRoute()
const router = useRouter()
const learning = useLearningStore()
const { isInCart, addToCart } = useCart()

const { course, enrolled, progress, nextLesson, modules, extras } = useCourseContent(() => route.params.id)

const statusText = { completed: '已完成', 'in-progress': '進行中', 'not-started': '尚未開始' }

const hero = computed(() => {
  const c = course.value
  const done = enrolled.value?.completedChapters ?? 0
  const remain = c.hours - (enrolled.value?.doneHours ?? 0)
  return {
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
    estimatedHours: remain.toFixed(1),
    nextLabel: nextLesson.value?.label || ''
  }
})

const sections = computed(() =>
  modules.value.map((m) => ({
    label: `單元 ${m.index}`,
    chapters: `${m.lessons[0].label} ~ ${m.lessons.at(-1).label}`,
    percent: Math.round((m.completedCount / m.totalCount) * 100),
    status: m.status
  }))
)

const outline = computed(() =>
  modules.value.map((m) => ({
    title: `單元 ${m.index}：${m.title}`,
    meta: `${m.totalCount} 支影片${m.assignment ? ' · 1 份作業' : ''}`,
    status: m.status,
    defaultOpen: m.status === 'current' || (!enrolled.value && m.index === 1),
    lessons: [
      ...m.lessons.map((l) => ({
        no: l.no,
        title: `${l.label} ${l.title}`,
        duration: l.duration,
        status: l.status,
        isCurrent: l.status === 'current'
      })),
      ...(m.assignment ? [{ isAssignment: true, title: m.assignment, duration: '選做，不計入課程進度' }] : [])
    ]
  }))
)

const assignmentCount = computed(() => modules.value.filter((m) => m.assignment).length)

/* 和這門課有關、還沒解鎖的成就 */
const achievement = computed(() =>
  enrolled.value
    ? getBadges(learning).find((b) => b.status === 'locked' && b.courseIds.includes(course.value.id))
    : null
)

function openPlayer(no) {
  router.push({ name: 'coursePlayer', params: { id: course.value.id }, query: no ? { lesson: no } : {} })
}
</script>

<template>
  <!-- Course Detail page -->
  <div class="min-h-screen bg-[#F8F9FA] pt-20">
    <!-- Header -->
    <CourseHeaderNav :progress="progress" :showProgress="Boolean(enrolled)" :showBack="false" :allNotes="extras.notes"
      userName="小凌" />

    <CourseNotFound v-if="!course" />

    <template v-else>
      <!-- Breadcrumbs + Hero -->
      <div class="mx-auto w-full max-w-[1440px] px-6 pt-5 md:px-16">
        <!-- Back link (above breadcrumbs, not in header) -->
        <router-link :to="{ name: enrolled ? 'myCourses' : 'search' }"
          class="mb-3 inline-flex items-center gap-[7px] text-[13px] font-medium text-[#888] transition-colors duration-200 hover:text-[#555]">
          <i class="fa-solid fa-chevron-left text-[12px]"></i>
          {{ enrolled ? '返回已購課程' : '返回探索課程' }}
        </router-link>

        <!-- Breadcrumbs -->
        <nav class="flex items-center gap-[6px] text-[13px]">
          <span class="text-[#999]">{{ course.categoryLabel }}</span>
          <i class="fa-solid fa-chevron-right text-[12px] text-[#999]"></i>
          <span class="font-semibold text-[#3672B5]">{{ course.title }}</span>
        </nav>

        <!-- Hero card -->
        <div class="mt-4">
          <CourseHero v-bind="hero" :sections="sections" @play="openPlayer(nextLesson?.no)"
            @buy="addToCart(course.id)" />
        </div>
      </div>

      <!-- Main content: Curriculum + Sidebar -->
      <div class="mx-auto w-full max-w-[1440px] px-6 py-12 md:px-16">
        <div class="grid gap-7 lg:grid-cols-[2fr_1fr]">
          <!-- Left: Curriculum -->
          <CourseCurriculum :key="course.id" :modules="outline" :totalUnits="modules.length"
            :totalChapters="course.lessonCount" :totalAssignments="assignmentCount" @select="openPlayer" />

          <!-- Right: Sidebar -->
          <div class="flex min-w-0 flex-col gap-4">
            <AchievementCard v-if="achievement" :badge="achievement.name" :symbol="achievement.symbol"
              :description="achievement.description" :reward="achievement.rewardLabel"
              :progress="achievement.progress" :hint="achievement.remainText" />
            <NotesPanel v-if="enrolled" :notes="extras.notes.slice(0, 2)" :allNotes="extras.notes" />
            <QAPanel :questions="extras.questions" />
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
