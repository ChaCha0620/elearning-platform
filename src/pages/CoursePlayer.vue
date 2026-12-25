<script setup>
import { computed, defineAsyncComponent, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BackLink from '../components/common/BackLink.vue'
import CatArt from '../components/common/CatArt.vue'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import ModalHost from '../components/common/ModalHost.vue'
import AssignmentDialog from '../components/course/AssignmentDialog.vue'
import CourseHeader from '../components/course/CourseHeader.vue'
import CourseNotFound from '../components/course/CourseNotFound.vue'
import LessonSteps from '../components/player/LessonSteps.vue'
import LessonPlaylist from '../components/player/LessonPlaylist.vue'
import PlayerTabs from '../components/player/PlayerTabs.vue'
import TrialNext from '../components/player/TrialNext.vue'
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
import { scrollWay } from '../utils/motion.js'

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

/* 網址指定的章節看得到就播那一章，否則從目前進度開始（全部完成則從頭複習） */
function resolveLessonNo() {
  const asked = lessons.value.find((l) => l.no === Number(route.query.lesson))
  if (asked && asked.status !== 'locked') return asked.no
  return nextLesson.value?.no ?? 1
}

const lessonNo = ref(1)
const autoplay = ref(false)
const startAt = ref(0)
const currentTime = ref(0)
const ratio = ref(0) // 播放到整支影片的幾分之幾
const result = ref(null)
const tried = ref(false) // 試看完第一章
const outcome = ref(null)
const player = ref(null)
const tabs = ref(null)

/* 只在換課程、換章節或擁有狀態改變時重算；看完影片使進度改變時，畫面要停在原本這一章 */
watch(() => [route.params.id, route.query.lesson, route.query.t, owned.value], () => {
  if (route.name !== 'coursePlayer' || !course.value) return
  lessonNo.value = resolveLessonNo()
  /* 還沒買就點到後面章節的連結時，說明為什麼看到的是第一章 */
  const wanted = lessons.value.find((l) => l.no === Number(route.query.lesson))
  if (wanted && wanted.no !== lessonNo.value) explainLock()
  const asked = Number(route.query.t)
  startAt.value = asked > 0 ? asked : learning.positions[`${course.value.id}-${lessonNo.value}`] || 0
  currentTime.value = startAt.value
  ratio.value = 0
  result.value = null
  tried.value = false
}, { immediate: true })

const lesson = computed(() => lessons.value.find((l) => l.no === lessonNo.value))
const following = computed(() => lessons.value.find((l) => l.no === lessonNo.value + 1))
const previous = computed(() => lessons.value.find((l) => l.no === lessonNo.value - 1))
const unit = computed(() => modules.value.find((m) => m.lessons.some((l) => l.no === lessonNo.value)))
/* 從筆記跳來指定的時間點時不蓋封面，直接看到那一格 */
const cover = computed(() => (route.query.t ? null : { unit: `單元 ${unit.value.index} · ${unit.value.title}`, title: lesson.value.title, course: course.value, code: getHandout(course.value.id, lessonNo.value)?.code }))
const video = computed(() => getLessonVideo(course.value.id, lessonNo.value))
const lessonNotes = computed(() => (owned.value ? notes.forCourse(course.value.id).filter((n) => n.lessonNo === lessonNo.value) : []))

function onPosition(time, duration) {
  currentTime.value = time
  ratio.value = duration ? time / duration : 0
  if (!owned.value) return
  /* 每秒存一次就夠了；快結束時記為 0，下次從頭看 */
  const seconds = duration - time < 2 ? 0 : time
  const key = `${course.value.id}-${lessonNo.value}`
  if (Math.floor(seconds) !== (learning.positions[key] || 0)) learning.savePosition(course.value.id, lessonNo.value, seconds)
}

/* 看完一章：進度、能力分數、接著能做的事一次交代清楚 */
function onWatched() {
  if (!owned.value) { tried.value = true; return }
  const scores = () => user.value.dimensionsOf(getDomain(course.value.category).key)
  const from = progress.value
  const before = scores()
  if (!learning.completeLesson(course.value.id, lessonNo.value)) return
  result.value = {
    from, to: progress.value, finished: enrolled.value.status === 'completed',
    gains: scores().map((d, i) => ({ label: d.label, from: before[i].current, to: d.current })).filter((d) => d.to > d.from)
  }
}
/* 影片播完，或自己標記完成：把下面的結果帶進畫面；播放中不捲動 */
const showOutcome = () => nextTick(() => outcome.value.scrollIntoView({ block: 'nearest', behavior: scrollWay() }))
function markDone() {
  onWatched()
  showOutcome()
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
const explainLock = () => toast('加入課程後就能看全部章節', { type: 'info' })

/* 已經會的章節可以直接標記完成；領了證書就不能再改回來 */
const certified = computed(() => Boolean(learning.certificate(course.value.id)))
function undo() {
  learning.undoLesson(course.value.id, lessonNo.value)
  result.value = null
  toast('已改回未完成')
}

/* 同一章直接跳時間；別章先換章節再從該時間開始 */
function jumpTo(note) {
  if (note.lessonNo === lessonNo.value) {
    player.value.seekTo(note.seconds)
    window.scrollTo({ top: 0, behavior: scrollWay() })
    return
  }
  router.push({ query: { lesson: note.lessonNo, t: note.seconds } })
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-page pt-24">
    <CourseHeader v-if="enrolled" :course-id="course.id" :progress="progress" />
    <Header v-else />
    <CourseNotFound v-if="!course" class="flex-1" />

    <main v-else-if="lesson" class="mx-auto w-full max-w-[1408px] flex-1 sm:px-4 md:px-6">
      <div class="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 max-sm:px-4">
        <BackLink :key="course.id" :to="{ name: 'courseDetail', params: { id: course.id } }" class="btn-ghost" />
        <nav aria-label="所在位置" class="flex min-w-0 items-center gap-1.5 text-[14px] text-body max-sm:hidden">
          <router-link v-if="owned" :to="{ name: 'myCourses' }" class="-my-2 shrink-0 py-2 hover:underline">已購課程</router-link>
          <router-link v-else :to="{ name: 'search', query: { domain: course.category } }" class="-my-2 shrink-0 py-2 hover:underline">{{ course.categoryLabel }}</router-link>
          <AppIcon name="caret-right" class="text-[11px] text-mute" />
          <span aria-current="page" class="truncate font-semibold text-ink">{{ course.title }}</span>
        </nav>
      </div>

      <div v-if="!owned" class="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-warn-soft px-5 py-4 text-ink sm:rounded-[20px] md:px-6">
        <p class="min-w-0 flex-1 basis-[280px] text-[15px] leading-[1.6]"><b class="font-display font-normal">免費試看第一章。</b>加入課程後，全部 {{ course.lessonCount }} 章都能看，不用照順序，還有筆記、作業與證書。</p>
        <router-link v-if="isInCart(course.id)" :to="{ name: 'checkout' }" class="btn btn-green btn-sm">前往結帳<AppIcon name="arrow-right" /></router-link>
        <button v-else type="button" class="btn btn-sm" :class="tried ? 'btn-ghost' : 'btn-primary'" @click="toggle(course)"><AppIcon name="bag" />{{ course.price }} 加入購物車</button>
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] lg:gap-5">
        <div class="min-w-0">
          <VideoPlayer :key="`${course.id}-${lessonNo}-${route.query.t || ''}`" ref="player" v-model:speed="profile.playbackSpeed"
            :sources="video.sources" :is-sample="video.isSample" :lesson-label="`${lesson.label} · ${lesson.title}`" :instructor="course.instructor"
            :instructor-title="getInstructor(course.instructor).focus" :autoplay="autoplay" :start-at="startAt" :notes="lessonNotes" :can-note="owned" :cover="cover" :unfinished="owned && lesson.status !== 'done'"
            :has-next="Boolean(following && following.status !== 'locked')" @watched="onWatched" @ended="(tried || result) && showOutcome()" @position="onPosition" @next="openLesson(following.no)" @note="tabs.writeNote($event)" />

          <div ref="outcome" class="scroll-mb-5"><Transition name="page">
            <TrialNext v-if="tried" class="mt-4" :course="course" :quiz="unit.quiz" @quiz="opened = 'quiz'" />
            <div v-else-if="result" role="status" class="mt-4 flex items-center gap-x-5 gap-y-3 bg-ok-soft px-5 py-4 text-[15px] text-ink max-sm:flex-wrap sm:rounded-[24px] md:px-7">
              <CatArt :pose="result.finished ? 'happy' : 'pop'" class="-my-3 w-[104px] shrink-0 max-sm:hidden" />
              <div class="min-w-0 flex-1 max-sm:basis-full">
                <p class="flex flex-wrap items-baseline gap-x-4 gap-y-1"><b class="font-display text-[20px] font-normal text-ok">{{ result.finished ? '恭喜完成整門課程！' : '已完成本章節' }}</b><span>課程進度 {{ result.from }}% → <b class="font-display font-normal">{{ result.to }}%</b></span></p>
                <router-link v-if="result.gains.length" :to="{ name: 'skillMetrics' }" class="mt-1 inline-flex items-center gap-1.5 text-body underline-offset-4 hover:underline"><AppIcon name="lightning-fill" class="text-sun" />{{ result.gains.map((g) => `${g.label} ${g.from} → ${g.to} 分`).join('、') }}</router-link>
                <p v-if="task" class="mt-1 flex flex-wrap items-center gap-x-3 text-body">這個單元也上完了，趁記得的時候{{ task.text }}<button type="button" class="dot-link" @click="opened = task.type">{{ task.action }}</button></p>
              </div>
              <router-link v-if="result.finished" class="btn btn-green shrink-0 max-sm:w-full" :to="finalStep(course.id)?.to || { name: 'certificate', params: { id: course.id } }">{{ finalStep(course.id)?.label || '查看證書' }}</router-link>
              <button v-else-if="following" type="button" class="btn btn-green shrink-0 max-sm:w-full" @click="openLesson(following.no)">下一章<AppIcon name="caret-right" /></button>
            </div>
          </Transition></div>

          <section aria-label="目前章節" class="mt-4 bg-white p-5 shadow-sm sm:rounded-[24px] md:p-7">
            <div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
              <div class="min-w-0 flex-1 basis-[300px]">
                <p class="text-[14px] text-mute">第 {{ lesson.label }} 章</p>
                <h1 class="mt-0.5 text-[22px] leading-[1.4] text-ink md:text-[26px]">{{ lesson.title }}</h1>
                <p class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-body">
                  <span class="inline-flex items-center gap-1.5"><AppIcon name="clock" class="text-mute" />{{ lesson.duration }}</span>
                  <router-link :to="{ name: 'instructor', params: { id: getInstructor(course.instructor).id } }" class="-my-1.5 inline-flex min-h-9 items-center gap-1.5 hover:underline"><AppIcon name="user-circle" class="text-mute" />{{ course.instructor }}</router-link>
                  <span v-if="lesson.status === 'done'" class="inline-flex items-center gap-1.5 font-semibold text-ok"><AppIcon name="check" />已完成</span>
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" class="btn btn-ghost btn-sm" :disabled="!previous || previous.status === 'locked'" @click="openLesson(previous.no)"><AppIcon name="caret-left" />上一章</button>
                <button v-if="following" type="button" class="btn btn-ghost btn-sm" @click="following.status === 'locked' ? explainLock() : openLesson(following.no)">下一章<AppIcon :name="following.status === 'locked' ? 'lock-simple-fill' : 'caret-right'" /></button>
                <button v-if="owned && lesson.status !== 'done'" type="button" class="btn btn-ghost btn-sm" @click="markDone"><AppIcon name="check-circle-duotone" />標記為完成</button>
                <button v-else-if="owned && !certified" type="button" class="btn btn-ghost btn-sm" @click="undo"><AppIcon name="arrow-counter-clockwise" />改回未完成</button>
                <button v-if="owned" type="button" class="btn btn-ghost btn-sm" @click="tabs.report(currentTime)"><AppIcon name="flag" />回報問題</button>
              </div>
            </div>
            <LessonSteps class="mt-6" :seconds="lesson.seconds" :ratio="ratio" @seek="player.seekRatio($event)" />
            <p v-if="video.isSample" class="mt-4 text-[13px] text-mute">目前播放 20 秒的示範影片{{ owned && lesson.status !== 'done' ? '，看完就算完成這一章' : '' }}</p>
          </section>
        </div>

        <LessonPlaylist :key="course.id" class="max-sm:mx-4 lg:col-start-2 lg:row-span-2 lg:row-start-1" :course-title="course.title" :progress-percent="owned ? progress : null" :sections="modules" :active-no="lessonNo" @select="openLesson" @locked="explainLock" />

        <PlayerTabs :key="course.id" ref="tabs" class="min-w-0 max-sm:rounded-none!" :course="course" :modules="modules" :lesson="lesson" :owned="owned" :current-time="currentTime" @jump="jumpTo" />
      </div>
    </main>
    <Footer />
    <ModalHost>
      <AssignmentDialog v-if="opened === 'work'" :course-id="course.id" :module="unit" @close="opened = ''" />
      <UnitQuizDialog v-else-if="opened === 'quiz'" :course-id="course.id" :unit="unit" @close="opened = ''" @open="openLesson" />
    </ModalHost>
  </div>
</template>
