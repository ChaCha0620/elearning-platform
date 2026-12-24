<script setup>
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import AssignmentDialog from '../components/course/AssignmentDialog.vue'
import CourseHeader from '../components/course/CourseHeader.vue'
import CourseNotFound from '../components/course/CourseNotFound.vue'
import LessonPlaylist from '../components/player/LessonPlaylist.vue'
import PlayerTabs from '../components/player/PlayerTabs.vue'
import VideoPlayer from '../components/player/VideoPlayer.vue'
import { useAddCourse } from '../composables/useAddCourse.js'
import { useCourseContent } from '../composables/useCourseContent.js'
import { useFinalStep } from '../composables/useFinalStep.js'
import { useFit } from '../composables/useFit.js'
import { useToast } from '../composables/useToast.js'
import { getDomain } from '../data/domains.js'
import { getInstructor } from '../data/instructors.js'
import { getHandout } from '../data/lessonHandouts.js'
import { getLessonVideo } from '../data/lessonVideos.js'
import { useLearningStore } from '../stores/learning.js'
import { useNotesStore } from '../stores/notes.js'
import { useProfileStore } from '../stores/profile.js'

const UnitQuizDialog = defineAsyncComponent(() => import('../components/course/UnitQuizDialog.vue'))

const route = useRoute()
const router = useRouter()
const learning = useLearningStore()
const notes = useNotesStore()
const profile = useProfileStore()
const { user } = useFit()
const { isInCart, toggle } = useAddCourse()
const { toast } = useToast()
const { finalStep } = useFinalStep()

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
  if (wanted && wanted.no !== lessonNo.value) explainLock(wanted)
  const asked = Number(route.query.t)
  startAt.value = asked > 0 ? asked : learning.positions[`${course.value.id}-${lessonNo.value}`] || 0
  currentTime.value = startAt.value
  result.value = null
}, { immediate: true })

const lesson = computed(() => lessons.value.find((l) => l.no === lessonNo.value))
const following = computed(() => lessons.value.find((l) => l.no === lessonNo.value + 1))
const previous = computed(() => lessons.value.find((l) => l.no === lessonNo.value - 1))
const unit = computed(() => modules.value.find((m) => m.lessons.some((l) => l.no === lessonNo.value)))
/* 從筆記跳來指定的時間點時不蓋封面，直接看到那一格 */
const cover = computed(() => (route.query.t ? null : { unit: `單元 ${unit.value.index} · ${unit.value.title}`, title: lesson.value.title, code: getHandout(course.value.id, lessonNo.value)?.code }))
const video = computed(() => getLessonVideo(course.value.id, lessonNo.value))
const lessonNotes = computed(() => (owned.value ? notes.forCourse(course.value.id).filter((n) => n.lessonNo === lessonNo.value) : []))

function onPosition(time, duration) {
  currentTime.value = time
  if (!owned.value) return
  /* 每秒存一次就夠了；快結束時記為 0，下次從頭看 */
  const seconds = duration - time < 2 ? 0 : time
  const key = `${course.value.id}-${lessonNo.value}`
  if (Math.floor(seconds) !== (learning.positions[key] || 0)) learning.savePosition(course.value.id, lessonNo.value, seconds)
}

/* 看完一章：進度、能力分數、接著能做的事一次交代清楚 */
function onWatched() {
  if (!owned.value) return
  const scores = () => user.value.dimensionsOf(getDomain(course.value.category).key)
  const from = progress.value
  const before = scores()
  if (!learning.completeLesson(course.value.id, lessonNo.value)) return
  result.value = {
    from, to: progress.value, finished: enrolled.value.status === 'completed',
    gains: scores().map((d, i) => ({ label: d.label, from: before[i].current, to: d.current })).filter((d) => d.to > d.from)
  }
}
/* 這個單元上完、還沒做的事：先測驗，再做作業 */
const task = computed(() => {
  const { status, quiz, quizResult, assignment, submission } = unit.value
  if (!result.value || status !== 'done') return null
  if (quiz && !quizResult) return { type: 'quiz', text: `做單元測驗「${quiz.title}」`, action: `測 ${quiz.count} 題` }
  /* 整門課上完時，實戰課的專案成果已經是上面那顆按鈕 */
  if (!assignment || submission || (result.value.finished && assignment.required)) return null
  return { type: 'work', text: `做${assignment.kind}「${assignment.title}」`, action: '現在就交' }
})
const opened = ref('')

function openLesson(no) {
  opened.value = ''
  if (no === lessonNo.value) return
  autoplay.value = true
  router.push({ query: { lesson: no } })
}
function explainLock(l) {
  toast(owned.value ? `${l.label} 還沒解鎖，先看完 ${nextLesson.value.label} ${nextLesson.value.title}` : '加入課程後就能看全部章節', { type: 'info' })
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
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#F8F9FA] pt-20">
    <CourseHeader v-if="enrolled" :course-id="course.id" :progress="progress" />
    <Header v-else />
    <CourseNotFound v-if="!course" class="flex-1" />

    <main v-else-if="lesson" class="mx-auto w-full max-w-[1440px] flex-1 pb-12 md:px-10 lg:px-16">
      <div class="px-4 py-3 md:px-0">
        <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="inline-flex min-h-9 items-center gap-[7px] rounded-lg border border-[#E5E7EB] bg-white px-[13px] text-[13px] font-medium text-[#444] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm"><i class="fa-solid fa-chevron-left text-[12px]"></i>返回課程</router-link>
      </div>
      <nav aria-label="所在位置" class="flex min-w-0 items-center gap-2 border-b border-[#E5E7EB] bg-white px-4 py-[10px] text-[13px] text-[#666]">
        <router-link v-if="owned" :to="{ name: 'myCourses' }" class="-my-2 shrink-0 py-2 transition-colors hover:text-[#1B3A5C] hover:underline">已購課程</router-link>
        <router-link v-else :to="{ name: 'search', query: { domain: course.category } }" class="-my-2 shrink-0 py-2 transition-colors hover:text-[#1B3A5C] hover:underline">{{ course.categoryLabel }}</router-link>
        <span class="text-[#6E6E6E]" aria-hidden="true">/</span>
        <span aria-current="page" class="truncate font-medium text-[#1B3A5C]">{{ course.title }}</span>
      </nav>

      <div v-if="!owned" class="flex flex-wrap items-center justify-between gap-3 bg-[#1B3A5C] px-5 py-3 text-white">
        <p class="text-[13px] leading-5"><b>免費試看第一章。</b>加入課程後解鎖全部 {{ course.lessonCount }} 章、筆記、作業與證書。</p>
        <router-link v-if="isInCart(course.id)" :to="{ name: 'checkout' }" class="btn !bg-white !text-[#1B3A5C]">前往結帳</router-link>
        <button v-else type="button" class="btn !bg-white !text-[#1B3A5C]" @click="toggle(course)">{{ course.price }} 加入購物車</button>
      </div>

      <div class="grid lg:grid-cols-[minmax(0,1fr)_300px] lg:grid-rows-[auto_1fr]">
        <div class="min-w-0">
          <VideoPlayer :key="`${course.id}-${lessonNo}-${route.query.t || ''}`" ref="player" v-model:speed="profile.playbackSpeed"
            :sources="video.sources" :is-sample="video.isSample" :lesson-label="`${lesson.label} · ${lesson.title}`" :instructor="course.instructor"
            :instructor-title="getInstructor(course.instructor).focus" :autoplay="autoplay" :start-at="startAt" :notes="lessonNotes" :can-note="owned" :cover="cover" :unfinished="owned && lesson.status !== 'done'"
            :has-next="Boolean(following && following.status !== 'locked')" @watched="onWatched" @position="onPosition" @next="openLesson(following.no)" @note="tabs.writeNote($event)" />

          <div class="px-4 md:px-6">
            <Transition name="page">
              <div v-if="result" role="status" class="mt-5 rounded-xl border border-[#BFE3CF] bg-[#EAFAF1] px-5 py-4 text-[13px] leading-5 text-[#1A5C3A]">
                <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <b class="text-[14px]"><i class="fa-solid fa-circle-check mr-1.5"></i>{{ result.finished ? '恭喜完成整門課程！' : '已完成本章節' }}</b>
                  <span>課程進度 {{ result.from }}% → {{ result.to }}%</span>
                  <router-link v-if="result.gains.length" :to="{ name: 'skillMetrics' }" class="underline-offset-2 hover:underline"><i class="fa-solid fa-bolt mr-1 text-[11px]"></i>{{ result.gains.map((g) => `${g.label} ${g.from} → ${g.to} 分`).join('、') }}</router-link>
                  <router-link v-if="result.finished" class="btn ml-auto !bg-[#1A5C3A]" :to="finalStep(course.id)?.to || { name: 'certificate', params: { id: course.id } }">{{ finalStep(course.id)?.label || '查看證書' }}</router-link>
                </div>
                <p v-if="task" class="mt-2.5 flex flex-wrap items-center gap-x-3 border-t border-[#BFE3CF] pt-2.5">這個單元也上完了，趁記得的時候{{ task.text }}<button type="button" class="min-h-9 font-bold underline underline-offset-2" @click="opened = task.type">{{ task.action }}</button></p>
              </div>
            </Transition>

            <div class="flex flex-col gap-3 py-5">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span class="rounded bg-[#EEF2F7] px-[10px] py-[3px] text-[12px] font-bold tracking-[0.5px] text-[#1B3A5C]">CHAPTER {{ lesson.label }}</span>
                <h1 class="text-[18px] font-extrabold leading-7 text-[#111] md:text-[20px]">{{ lesson.title }}</h1>
              </div>
              <p class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#666]">
                <span><i class="fa-regular fa-clock mr-[5px] text-[12px]"></i>{{ lesson.duration }}</span>
                <span><i class="fa-regular fa-user mr-[5px] text-[12px]"></i>{{ course.instructor }}</span>
                <span v-if="lesson.status === 'done'" class="font-semibold text-[#1A5C3A]"><i class="fa-solid fa-check mr-[5px] text-[12px]"></i>已完成</span>
                <span v-if="video.isSample">目前播放 20 秒的示範影片{{ owned && lesson.status !== 'done' ? '，看完就算完成這一章' : '' }}</span>
              </p>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" class="btn btn-ghost" :disabled="!previous || previous.status === 'locked'" @click="openLesson(previous.no)">上一章</button>
                <button v-if="following" type="button" class="btn btn-ghost" @click="following.status === 'locked' ? explainLock(following) : openLesson(following.no)">下一章<i v-if="following.status === 'locked'" class="fa-solid fa-lock text-[10px] text-[#666]"></i></button>
                <button v-if="owned" type="button" class="btn btn-ghost" @click="tabs.report(currentTime)"><span aria-hidden="true">⚑</span>回報問題</button>
              </div>
            </div>
          </div>
        </div>

        <LessonPlaylist :key="course.id" class="lg:col-start-2 lg:row-span-2 lg:row-start-1" :course-title="course.title" :progress-percent="owned ? progress : null" :sections="modules" :active-no="lessonNo" @select="openLesson" @locked="explainLock" />

        <PlayerTabs :key="course.id" ref="tabs" class="min-w-0 px-4 md:px-6 max-lg:pt-2" :course="course" :modules="modules" :lesson="lesson" :owned="owned" :current-time="currentTime" @jump="jumpTo" />
      </div>
    </main>
    <Footer />
    <AssignmentDialog v-if="opened === 'work'" :course-id="course.id" :module="unit" @close="opened = ''" />
    <UnitQuizDialog v-if="opened === 'quiz'" :course-id="course.id" :unit="unit" @close="opened = ''" @open="openLesson" />
  </div>
</template>
