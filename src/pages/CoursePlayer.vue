<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CourseHeaderNav from '../components/course/CourseHeaderNav.vue'
import CourseNotFound from '../components/course/CourseNotFound.vue'
import VideoPlayer from '../components/player/VideoPlayer.vue'
import LessonPlaylist from '../components/player/LessonPlaylist.vue'
import PlayerLessonInfo from '../components/player/PlayerLessonInfo.vue'
import PlayerTabs from '../components/player/PlayerTabs.vue'
import Footer from '../components/common/Footer.vue'
import { useCourseContent } from '../composables/useCourseContent.js'
import { getLessonVideo } from '../data/lessonVideos.js'
import { getBadges } from '../data/achievements.js'
import { useLearningStore } from '../stores/learning.js'

const route = useRoute()
const router = useRouter()
const learning = useLearningStore()

const { course, enrolled, progress, nextLesson, modules, extras } = useCourseContent(() => route.params.id)

const lessons = computed(() => modules.value.flatMap((m) => m.lessons))

/* 網址有指定且已解鎖的章節就播那一章，否則從目前進度開始（全部完成則從頭複習） */
function resolveLessonNo() {
  const asked = lessons.value.find((l) => l.no === Number(route.query.lesson))
  if (asked && asked.status !== 'locked') return asked.no
  return nextLesson.value?.no ?? 1
}

const lessonNo = ref(1)
const autoplay = ref(false)
const result = ref(null)

/* 只在換課程或換章節時重算；看完影片使進度改變時，畫面要停在原本這一章 */
watch(() => [route.params.id, route.query.lesson], () => {
  if (route.name !== 'coursePlayer' || !course.value) return
  if (!enrolled.value) {
    router.replace({ name: 'courseDetail', params: { id: course.value.id } })
    return
  }
  lessonNo.value = resolveLessonNo()
  result.value = null
}, { immediate: true })

const lesson = computed(() => lessons.value.find((l) => l.no === lessonNo.value))
const following = computed(() => lessons.value.find((l) => l.no === lessonNo.value + 1))
const video = computed(() => getLessonVideo(course.value.id, lessonNo.value))

/* 播放頁的筆記分頁只列目前這一章的筆記 */
const lessonNotes = computed(() =>
  extras.value.notes
    .filter((n) => n.chapter.startsWith(`章節 ${lesson.value.label} `))
    .map((n, i) => ({ id: i + 1, timestamp: n.time, text: n.text, chapterRef: `Ch ${lesson.value.label}` }))
)

const unlockedNames = () => getBadges(learning).filter((b) => b.status === 'unlocked').map((b) => b.name)

function onWatched() {
  const before = { progress: progress.value, badges: unlockedNames() }
  if (!learning.completeLesson(course.value.id, lessonNo.value)) return
  result.value = {
    from: before.progress,
    to: progress.value,
    badges: unlockedNames().filter((name) => !before.badges.includes(name))
  }
}

function openLesson(no) {
  if (no === lessonNo.value) return
  autoplay.value = true
  router.push({ query: { lesson: no } })
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#F8F9FA] pt-20">
    <!-- Header -->
    <CourseHeaderNav :progress="progress" userName="小凌" :showBack="false" :allNotes="extras.notes" />

    <CourseNotFound v-if="!course" class="flex-1" />

    <!-- Content wrapper with 64px side padding -->
    <div v-else-if="enrolled && lesson" class="flex flex-1 flex-col px-0 md:px-8 lg:px-16">
      <!-- Back link -->
      <div class="px-4 py-3 md:px-0">
        <router-link :to="{ name: 'courseDetail', params: { id: course.id } }"
          class="inline-flex items-center gap-[7px] rounded-lg border border-[#E5E7EB] px-[13px] py-[6px] text-[12px] font-medium text-[#666] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm">
          <i class="fa-solid fa-chevron-left text-[12px]"></i>
          返回課程
        </router-link>
      </div>
      <!-- Breadcrumbs -->
      <div class="border-b border-[#E5E7EB] bg-white px-4 py-[10px] md:px-0">
        <div class="flex items-center gap-2 text-[12px] text-[#888]">
          <router-link :to="{ name: 'myCourses' }" class="transition-colors hover:text-[#1B3A5C]">已購課程</router-link>
          <span class="text-[#CCC]">/</span>
          <span class="font-medium text-[#1B3A5C]">{{ course.title }}</span>
        </div>
      </div>

      <!-- Main: video + sidebar -->
      <div class="flex flex-1 flex-col lg:flex-row">
        <!-- Left: player + info -->
        <div class="flex min-w-0 flex-1 flex-col">
          <!-- Video -->
          <VideoPlayer :key="`${course.id}-${lessonNo}`" :sources="video.sources" :isSample="video.isSample"
            :lessonLabel="`${lesson.label} · ${lesson.title}`" :instructor="course.instructor"
            :instructorTitle="`${course.categoryLabel}講師`" :autoplay="autoplay" :hasNext="Boolean(following)"
            @watched="onWatched" @next="openLesson(following.no)" />

          <!-- Below player -->
          <div class="w-full max-w-[960px] px-4 md:px-6">
            <!-- Completion result -->
            <div v-if="result" role="status"
              class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[#D4EFDF] bg-[#EAFAF1] px-5 py-4 text-[13px] text-[#1A5C3A]">
              <span class="font-bold">
                <i class="fa-solid fa-check mr-1"></i>
                {{ result.to === 100 ? '恭喜完成整門課程！' : '已完成本章節' }}
              </span>
              <span>課程進度 {{ result.from }}% → {{ result.to }}%</span>
              <span v-if="result.badges.length">🏅 解鎖成就：{{ result.badges.join('、') }}</span>
              <router-link :to="{ name: 'skillMetrics' }" class="ml-auto font-semibold underline">
                查看能力指標
              </router-link>
            </div>

            <PlayerLessonInfo :chapterLabel="`CHAPTER ${lesson.label}`" :title="lesson.title"
              :duration="lesson.duration" :instructor="course.instructor" />
            <PlayerTabs :key="course.id" :notes="lessonNotes" :qaItems="extras.qaItems"
              :attachments="extras.attachments" />
          </div>
        </div>

        <!-- Right sidebar -->
        <LessonPlaylist :courseTitle="course.title" :progressPercent="progress" :sections="modules"
          :activeNo="lessonNo" @select="openLesson" />
      </div>
    </div>

    <!-- Footer -->
    <Footer />
  </div>
</template>
