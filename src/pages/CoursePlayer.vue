<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import CourseNotFound from '../components/course/CourseNotFound.vue'
import LessonPlaylist from '../components/player/LessonPlaylist.vue'
import PlayerTabs from '../components/player/PlayerTabs.vue'
import VideoPlayer from '../components/player/VideoPlayer.vue'
import PhraseText from '../components/common/PhraseText.js'
import { useCart } from '../composables/useCart.js'
import { useCourseContent } from '../composables/useCourseContent.js'
import { useToast } from '../composables/useToast.js'
import { getQuiz } from '../data/courseQuizzes.js'
import { getStation } from '../data/learningPaths.js'
import { getLessonVideo } from '../data/lessonVideos.js'
import { useLearningStore } from '../stores/learning.js'
import { useProfileStore } from '../stores/profile.js'

const route = useRoute()
const router = useRouter()
const learning = useLearningStore()
const profile = useProfileStore()
const { isInCart, addToCart } = useCart()
const { toast } = useToast()

const { course, enrolled, progress, nextLesson, modules } = useCourseContent(() => route.params.id)
const lessons = computed(() => modules.value.flatMap((m) => m.lessons))
const owned = computed(() => Boolean(enrolled.value))

/* 網址指定且已解鎖的章節就播那一章，否則從目前進度開始（全部完成則從頭複習） */
function resolveLessonNo() {
  const asked = lessons.value.find((l) => l.no === Number(route.query.lesson))
  if (asked && asked.status !== 'locked') return asked.no
  return nextLesson.value?.no ?? 1
}

const lessonNo = ref(1)
const autoplay = ref(false)
const startAt = ref(0)
const currentTime = ref(0)
const result = ref(null)
const player = ref(null)

/* 只在換課程、換章節或擁有狀態改變時重算；看完影片使進度改變時，畫面要停在原本這一章 */
watch(() => [route.params.id, route.query.lesson, route.query.t, owned.value], () => {
  if (route.name !== 'coursePlayer' || !course.value) return
  lessonNo.value = resolveLessonNo()
  /* 連結指到還沒解鎖的章節時，說明為什麼看到的是另一章 */
  const wanted = lessons.value.find((l) => l.no === Number(route.query.lesson))
  if (wanted && wanted.no !== lessonNo.value) toast(`${wanted.label} 還沒解鎖，先看 ${lessons.value.find((l) => l.no === lessonNo.value).label}`)
  const asked = Number(route.query.t)
  startAt.value = asked > 0 ? asked : learning.positions[`${course.value.id}-${lessonNo.value}`] || 0
  currentTime.value = startAt.value
  result.value = null
}, { immediate: true })

const lesson = computed(() => lessons.value.find((l) => l.no === lessonNo.value))
const following = computed(() => lessons.value.find((l) => l.no === lessonNo.value + 1))
const lockHint = computed(() => (following.value?.status !== 'locked' ? '' : owned.value ? '看完這一章，下一章就會解鎖。' : '購買課程後可以接著看下一章。'))
const previous = computed(() => lessons.value.find((l) => l.no === lessonNo.value - 1))
const video = computed(() => getLessonVideo(course.value.id, lessonNo.value))

function onPosition(time, duration) {
  currentTime.value = time
  if (!owned.value) return
  /* 每秒存一次就夠了；快結束時記為 0，下次從頭看 */
  const seconds = duration - time < 2 ? 0 : time
  const key = `${course.value.id}-${lessonNo.value}`
  if (Math.floor(seconds) !== (learning.positions[key] || 0)) learning.savePosition(course.value.id, lessonNo.value, seconds)
}

function onWatched() {
  if (!owned.value) return
  const from = progress.value
  if (!learning.completeLesson(course.value.id, lessonNo.value)) return
  result.value = { from, to: progress.value, finished: enrolled.value.status === 'completed' }
}

function openLesson(no) {
  if (no === lessonNo.value) return
  autoplay.value = true
  router.push({ query: { lesson: no } })
}

/* 同一章直接跳時間；別章先換章節再從該時間開始 */
function jumpTo(note) {
  if (note.lessonNo === lessonNo.value) {
    player.value.seekTo(note.seconds)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  router.push({ query: { lesson: note.lessonNo, t: note.seconds } })
}

function buy() {
  addToCart(course.value.id)
  toast('已加入購物車', { action: '去結帳', onAction: () => router.push({ name: 'checkout' }) })
}
</script>

<template>
  <div class="flex min-h-screen flex-col pt-16">
    <Header wide />
    <CourseNotFound v-if="!course" />

    <main v-else-if="lesson" class="mx-auto w-full max-w-[1440px] flex-1 pb-20 md:px-10" :style="{ '--line': getStation(course.id).color }">
      <nav aria-label="所在位置" class="flex min-w-0 items-center gap-2 px-5 py-4 text-ink-2 md:px-0">
        <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="truncate hover:text-ink hover:underline"><i class="fa-solid fa-arrow-left mr-2 text-note"></i>{{ course.title }}</router-link>
      </nav>

      <div v-if="!owned" class="mb-4 flex flex-wrap items-center justify-between gap-3 bg-sun-soft px-5 py-3 md:rounded-xl">
        <p><b>免費試看中。</b>購買後解鎖全部 {{ course.lessonCount }} 章、筆記、作業與證書。</p>
        <router-link v-if="isInCart(course.id)" :to="{ name: 'checkout' }" class="btn">前往結帳</router-link>
        <button v-else type="button" class="btn" @click="buy">{{ course.price }} 加入購物車</button>
      </div>

      <div class="grid items-start gap-x-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div class="min-w-0">
          <VideoPlayer :key="`${course.id}-${lessonNo}-${route.query.t || ''}`" ref="player" v-model:speed="profile.playbackSpeed"
            :sources="video.sources" :isSample="video.isSample" :autoplay="autoplay" :startAt="startAt"
            :hasNext="Boolean(following && following.status !== 'locked')" @watched="onWatched" @position="onPosition" @next="openLesson(following.no)" />

          <div class="px-5 md:px-0">
            <Transition name="page">
              <div v-if="result" role="status" class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-ok-soft px-5 py-4">
                <b class="text-ok"><i class="fa-solid fa-circle-check mr-2"></i>{{ result.finished ? '恭喜完成整門課程！' : '已完成本章節' }}</b>
                <span>課程進度 {{ result.from }}% → {{ result.to }}%</span>
                <router-link v-if="result.finished" class="btn ml-auto"
                  :to="{ name: getQuiz(course.id) ? 'courseQuiz' : 'certificate', params: { id: course.id } }">{{ getQuiz(course.id) ? '參加結業測驗' : '領取證書' }}</router-link>
                <router-link v-else :to="{ name: 'skillMetrics' }" class="link ml-auto">查看能力指標</router-link>
              </div>
            </Transition>

            <div class="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 py-5">
              <div class="min-w-0">
                <h1 class="text-h2">{{ lesson.label }} <PhraseText :text="lesson.title" /></h1>
                <p class="mt-1 text-ink-2">{{ course.instructor }}・{{ lesson.duration }}<b v-if="lesson.status === 'done'" class="ml-2 text-ok">已完成</b><template v-if="video.isSample">・目前播放 20 秒示範影片</template></p>
                <p v-if="lockHint" class="mt-1 text-ink-2">{{ lockHint }}</p>
              </div>
              <div class="flex flex-wrap gap-2">
                <button type="button" class="btn btn-ghost" :disabled="!previous || previous.status === 'locked'" @click="openLesson(previous.no)">上一章</button>
                <button v-if="following" type="button" class="btn" :disabled="following.status === 'locked'" :title="lockHint" @click="openLesson(following.no)">
                  <i v-if="following.status === 'locked'" class="fa-solid fa-lock text-note"></i>下一章</button>
              </div>
            </div>
          </div>
        </div>

        <LessonPlaylist class="lg:row-span-2" :progressPercent="progress" :sections="modules" :activeNo="lessonNo" @select="openLesson" />

        <PlayerTabs :key="`${course.id}`" class="min-w-0 px-5 pt-6 md:px-0 lg:pt-2" :course="course" :modules="modules" :lesson="lesson" :owned="owned" :currentTime="currentTime" @jump="jumpTo" />
      </div>
    </main>
    <Footer wide />
  </div>
</template>
