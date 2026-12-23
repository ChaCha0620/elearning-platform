<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import CourseNotFound from '../components/course/CourseNotFound.vue'
import LessonPlaylist from '../components/player/LessonPlaylist.vue'
import PlayerTabs from '../components/player/PlayerTabs.vue'
import VideoPlayer from '../components/player/VideoPlayer.vue'
import { useCart } from '../composables/useCart.js'
import { useCourseContent } from '../composables/useCourseContent.js'
import { useToast } from '../composables/useToast.js'
import { getQuiz } from '../data/courseQuizzes.js'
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
const tabs = ref(null)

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
function askHere() {
  tabs.value.show('qa')
  nextTick(() => tabs.value.$el.scrollIntoView({ behavior: 'smooth' }))
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#F8F9FA] pt-20">
    <Header />
    <CourseNotFound v-if="!course" class="flex-1" />

    <main v-else-if="lesson" class="flex flex-1 flex-col pb-10 md:px-8 lg:px-16">
      <nav aria-label="所在位置" class="flex items-center gap-2 px-4 py-4 text-[13px] text-[#666] md:px-0">
        <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="font-medium transition-colors hover:text-[#1B3A5C]">
          <i class="fa-solid fa-chevron-left mr-1 text-[11px]"></i>{{ course.title }}
        </router-link>
        <span class="text-[#5F6673]">/</span>
        <span class="truncate font-semibold text-[#1B3A5C]">{{ lesson.label }}</span>
      </nav>

      <div v-if="!owned" class="mx-4 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#1B3A5C] px-5 py-3 text-white md:mx-0">
        <p class="text-[13px]"><b>免費試看中。</b>購買後解鎖全部 {{ course.lessonCount }} 章、筆記、作業與證書。</p>
        <router-link v-if="isInCart(course.id)" :to="{ name: 'checkout' }" class="btn !bg-white !text-[#1B3A5C]">前往結帳</router-link>
        <button v-else class="btn !bg-white !text-[#1B3A5C]" @click="buy">{{ course.price }} 加入購物車</button>
      </div>

      <div class="flex flex-col overflow-hidden border-[#E5E7EB] bg-white md:rounded-xl md:border lg:flex-row">
        <div class="flex min-w-0 flex-1 flex-col">
          <VideoPlayer :key="`${course.id}-${lessonNo}-${route.query.t || ''}`" ref="player" v-model:speed="profile.playbackSpeed"
            :sources="video.sources" :isSample="video.isSample" :lessonLabel="`${lesson.label} · ${lesson.title}`" :instructor="course.instructor"
            :instructorTitle="`${course.categoryLabel}講師`" :autoplay="autoplay" :startAt="startAt"
            :hasNext="Boolean(following && following.status !== 'locked')" @watched="onWatched" @position="onPosition" @next="openLesson(following.no)" />

          <div class="w-full max-w-[960px] px-4 pb-4 md:px-6">
            <Transition name="page">
              <div v-if="result" role="status" class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[#BFE3CF] bg-[#EAFAF1] px-5 py-4 text-[13px] text-[#1A5C3A]">
                <b class="text-[14px]"><i class="fa-solid fa-circle-check mr-1"></i>{{ result.finished ? '恭喜完成整門課程！' : '已完成本章節' }}</b>
                <span>課程進度 {{ result.from }}% → {{ result.to }}%</span>
                <router-link v-if="result.finished" class="btn ml-auto !bg-[#1A5C3A]"
                  :to="{ name: getQuiz(course.id) ? 'courseQuiz' : 'certificate', params: { id: course.id } }">{{ getQuiz(course.id) ? '參加結業測驗' : '領取證書' }}</router-link>
                <router-link v-else :to="{ name: 'skillMetrics' }" class="ml-auto font-semibold underline">查看能力指標</router-link>
              </div>
            </Transition>

            <div class="flex flex-wrap items-start justify-between gap-4 py-5">
              <div class="min-w-0">
                <h1 class="text-[20px] font-extrabold leading-7 text-[#111]">{{ lesson.label }} {{ lesson.title }}</h1>
                <p class="mt-1 text-[13px] text-[#666]">{{ course.instructor }} · {{ lesson.duration }}
                  <span v-if="lesson.status === 'done'" class="ml-1 font-semibold text-[#1A5C3A]">✓ 已完成</span></p>
                <p v-if="video.isSample" class="mt-1 text-[12px] text-[#666]">目前播放的是 20 秒示範影片。</p>
              </div>
              <div class="flex gap-2">
                <button class="btn btn-ghost !px-3" :disabled="!previous || previous.status === 'locked'" @click="openLesson(previous.no)">上一章</button>
                <button v-if="following" class="btn !px-4" :disabled="following.status === 'locked'" :title="lockHint" @click="openLesson(following.no)">
                  <i v-if="following.status === 'locked'" class="fa-solid fa-lock text-[11px]"></i>下一章</button>
                <button v-if="owned" class="btn btn-ghost !px-3" @click="askHere">在這章提問</button>
              </div>
            </div>

            <p v-if="lockHint" class="-mt-2 mb-4 text-[13px] text-[#555]">{{ lockHint }}</p>

            <PlayerTabs :key="`${course.id}`" ref="tabs" :course="course" :modules="modules" :lesson="lesson" :owned="owned" :currentTime="currentTime" @jump="jumpTo" />
          </div>
        </div>
        <LessonPlaylist :courseTitle="course.title" :progressPercent="progress" :sections="modules" :activeNo="lessonNo" @select="openLesson" />
      </div>
    </main>
    <Footer />
  </div>
</template>
