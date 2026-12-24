<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import LessonCover from './LessonCover.vue'
import { formatDuration } from '../../data/curriculum.js'

/* 換章節時由外層用 :key 重新掛載，觀看紀錄才會從頭計算 */
const props = defineProps({
  sources: { type: Array, required: true },
  isSample: { type: Boolean, default: false },
  lessonLabel: { type: String, default: '' },
  instructor: { type: String, default: '' },
  instructorTitle: { type: String, default: '' },
  autoplay: { type: Boolean, default: false },
  hasNext: { type: Boolean, default: false },
  /** 從第幾秒開始播 */
  startAt: { type: Number, default: 0 },
  speed: { type: Number, default: 1 },
  /** 這一章的筆記；在進度條上標出位置 */
  notes: { type: Array, default: () => [] },
  canNote: { type: Boolean, default: false },
  /** 這一章還沒完成：拉到最後時要說明為什麼不算看完 */
  unfinished: { type: Boolean, default: false },
  /** 開播前的封面：{ unit, title, code } */
  cover: { type: Object, default: null }
})

const emit = defineEmits(['watched', 'next', 'position', 'note', 'update:speed'])

/* 實際播放過 90% 才算看完；直接把進度條拉到底不算 */
const WATCHED_RATIO = 0.9
const speeds = [1, 1.25, 1.5, 2]

const root = ref(null)
const video = ref(null)
const started = ref(false)
const isPlaying = ref(false)
const isEnded = ref(false)
const isMuted = ref(false)
const hasError = ref(false)
const currentTime = ref(0)
const duration = ref(0)
const resolution = ref('')
const reported = ref(false)

const percent = computed(() => (duration.value ? (currentTime.value / duration.value) * 100 : 0))
const markers = computed(() => props.notes.filter((n) => n.seconds <= duration.value).map((n) => ({ ...n, left: (n.seconds / duration.value) * 100 })))

function playedSeconds() {
  const ranges = video.value.played
  let total = 0
  for (let i = 0; i < ranges.length; i++) total += ranges.end(i) - ranges.start(i)
  return total
}

function onProgress() {
  if (!video.value) return
  currentTime.value = video.value.currentTime
  emit('position', currentTime.value, duration.value)
  if (!reported.value && duration.value && playedSeconds() >= duration.value * WATCHED_RATIO) {
    reported.value = true
    emit('watched')
  }
}

function onEnded() {
  onProgress()
  isEnded.value = true
}

async function togglePlay() {
  const el = video.value
  if (!el.paused) return el.pause()
  try {
    await el.play()
  } catch {
    /* 瀏覽器擋下自動播放時，維持暫停畫面讓使用者自己按 */
  }
}

function onPlay() {
  started.value = true
  isPlaying.value = true
  isEnded.value = false
}

function seekTo(seconds) {
  video.value.currentTime = Math.min(Math.max(seconds, 0), duration.value)
  currentTime.value = video.value.currentTime
  if (seconds < duration.value) isEnded.value = false
}

/* 使用者自己跳到某個時間點：收起封面，才看得到那一格畫面 */
function jumpTo(seconds) {
  started.value = true
  seekTo(seconds)
}

function toggleMute() {
  video.value.muted = !video.value.muted
  isMuted.value = video.value.muted
}

function cycleSpeed() {
  const next = speeds[(speeds.indexOf(props.speed) + 1) % speeds.length]
  video.value.playbackRate = next
  emit('update:speed', next)
}

function onLoaded() {
  duration.value = video.value.duration
  resolution.value = `${video.value.videoHeight}P`
  video.value.playbackRate = props.speed
  if (props.startAt > 0 && props.startAt < duration.value) seekTo(props.startAt)
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else root.value.requestFullscreen?.()
}

/* 停在這一刻去寫筆記 */
async function writeNote() {
  video.value.pause()
  if (document.fullscreenElement) await document.exitFullscreen()
  emit('note', currentTime.value)
}

/* 所有 <source> 都載不到時，error 事件只會出現在最後一個 source 上 */
function onSourceError(index) {
  if (index === props.sources.length - 1) hasError.value = true
}

/* 鍵盤快捷鍵；正在輸入文字或操作按鈕時不攔截 */
function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, select, button, a, [role=dialog]')) return
  const action = {
    ' ': togglePlay, k: togglePlay, f: toggleFullscreen, m: toggleMute, n: props.canNote && writeNote,
    ArrowLeft: () => jumpTo(currentTime.value - 5), ArrowRight: () => jumpTo(currentTime.value + 5)
  }[e.key]
  if (!action) return
  e.preventDefault()
  action()
}

onMounted(() => {
  document.addEventListener('keydown', onKey)
  if (props.autoplay) togglePlay()
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey)
  video.value?.pause()
})

defineExpose({ seekTo: jumpTo, getTime: () => currentTime.value })
</script>

<template>
  <div ref="root" class="relative w-full overflow-hidden rounded bg-black">
    <div class="relative aspect-video h-full w-full">
      <video ref="video" class="absolute inset-0 h-full w-full object-contain" playsinline preload="metadata"
        @click="togglePlay" @loadedmetadata="onLoaded" @timeupdate="onProgress" @play="onPlay"
        @pause="isPlaying = false" @ended="onEnded">
        <source v-for="(src, i) in sources" :key="src" :src="src" @error="onSourceError(i)" />
      </video>

      <Transition leave-active-class="transition-opacity duration-300" leave-to-class="opacity-0">
        <LessonCover v-if="cover && !started && !hasError" v-bind="cover" @play="togglePlay" />
      </Transition>

      <!-- 左上：章節 -->
      <div class="pointer-events-none absolute left-3 top-3 z-20 flex max-w-[calc(100%-130px)] items-center gap-2 rounded-lg border border-white/[0.08] bg-black/55 px-3 py-[6px] md:left-4 md:top-4">
        <span class="size-[6px] shrink-0 rounded-full bg-[#EF4444] opacity-90"></span>
        <span class="truncate text-[12px] font-medium text-white/85">{{ lessonLabel }}</span>
      </div>

      <!-- 右上：畫質 -->
      <div v-if="resolution" class="pointer-events-none absolute right-3 top-3 z-20 rounded-[6px] border border-white/[0.08] bg-black/55 px-[9px] py-[6px] text-[11px] font-bold tracking-[0.6px] text-white/75 md:right-4 md:top-4">
        <template v-if="isSample">示範影片・</template>{{ resolution }}
      </div>

      <!-- Error -->
      <div v-if="hasError" class="absolute inset-0 grid place-items-center bg-black/80 text-[14px] text-white/80">
        影片載入失敗，請重新整理再試一次
      </div>

      <!-- Ended -->
      <div v-else-if="isEnded" class="absolute inset-0 z-10 flex flex-wrap content-center items-center justify-center gap-3 bg-black/75 px-4 pb-12 pt-8 md:pb-0 md:pt-0">
        <p v-if="unfinished && !reported" role="status" class="w-full text-center text-[13px] leading-5 text-white">剛剛跳過了一部分，看過九成才算完成這一章</p>
        <button @click="seekTo(0); togglePlay()"
          class="rounded-[10px] border border-white/30 px-5 py-[10px] text-[13px] font-semibold text-white transition-colors hover:bg-white/10">
          <i class="fa-solid fa-rotate-left mr-1 text-[11px]"></i> 重看一次
        </button>
        <button v-if="hasNext" @click="emit('next')"
          class="rounded-[10px] bg-[#3B82F6] px-5 py-[10px] text-[13px] font-bold text-white transition-colors hover:bg-[#2563EB]">
          下一章節 <i class="fa-solid fa-chevron-right ml-1 text-[11px]"></i>
        </button>
      </div>

      <!-- Play button overlay (center) -->
      <button v-else-if="!isPlaying && (started || !cover)" @click="togglePlay" aria-label="播放影片"
        class="absolute left-1/2 top-1/2 z-10 grid size-[68px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/45 transition-all duration-200 hover:scale-110 hover:bg-black/60 active:scale-95">
        <i class="fa-solid fa-play ml-1 text-[18px] text-white"></i>
      </button>

      <!-- 左下：講師 -->
      <div v-if="!isPlaying" class="pointer-events-none absolute bottom-[80px] left-4 z-20 hidden items-center gap-[9px] rounded-[10px] border border-white/[0.08] bg-black/50 px-3 py-[6px] md:flex">
        <span class="grid size-[30px] place-items-center rounded-full text-[12px] font-bold text-white" style="background: linear-gradient(135deg, #3B82F6, #1B3A5C);">{{ instructor.charAt(0) }}</span>
        <span class="flex flex-col">
          <span class="text-[12px] font-semibold text-white">{{ instructor }}</span>
          <span class="text-[11px] text-white/70">{{ instructorTitle }}</span>
        </span>
      </div>

      <!-- 底部：進度條與控制列；漸層的空白處不攔截點擊，手機上才按得到中間的按鈕 -->
      <div class="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-1.5 px-3 pb-2 pt-10 *:pointer-events-auto md:gap-[10px] md:px-4 md:pb-3"
        :class="{ 'bg-gradient-to-t from-black/[0.88] via-black/40 via-60% to-transparent': !isEnded }">
        <div class="relative -my-1 flex h-6 items-center">
          <input type="range" min="0" :max="duration || 0" step="0.1" :value="currentTime" aria-label="影片進度" :aria-valuetext="formatDuration(currentTime)"
            class="h-6 w-full cursor-pointer appearance-none accent-white"
            :style="{ background: `linear-gradient(to right, #3B82F6 ${percent}%, rgba(255,255,255,0.3) ${percent}%) center / 100% 4px no-repeat` }"
            @input="jumpTo(Number($event.target.value))" />
          <!-- 筆記的位置，點一下就跳過去 -->
          <button v-for="n in markers" :key="n.id" type="button" :aria-label="`跳到筆記 ${formatDuration(n.seconds)}：${n.text}`"
            class="group/mark absolute top-1/2 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center" :style="{ left: n.left + '%' }" @click="jumpTo(n.seconds)">
            <span class="size-[9px] rounded-full border-2 border-white bg-[#3B82F6] transition-transform duration-150 group-hover/mark:scale-150"></span>
            <span class="pointer-events-none absolute bottom-6 hidden w-max max-w-[220px] rounded-md bg-black/85 px-2.5 py-1.5 text-left text-[12px] leading-[17px] text-white group-hover/mark:block group-focus-visible/mark:block"
              :class="n.left < 20 ? 'left-0' : n.left > 80 ? 'right-0' : ''"><b class="font-mono">{{ formatDuration(n.seconds) }}</b> <span class="line-clamp-2">{{ n.text }}</span></span>
          </button>
        </div>

        <!-- Control bar -->
        <div class="flex items-center">
          <button @click="togglePlay" class="ctrl" :aria-label="isPlaying ? '暫停' : '播放'">
            <i class="fa-solid text-[11px]" :class="isPlaying ? 'fa-pause' : 'fa-play'"></i>
          </button>
          <button @click="jumpTo(currentTime - 10)" class="ctrl" aria-label="倒退 10 秒">
            <i class="fa-solid fa-backward text-[12px]"></i>
          </button>
          <button @click="jumpTo(currentTime + 10)" class="ctrl" aria-label="快轉 10 秒">
            <i class="fa-solid fa-forward text-[12px]"></i>
          </button>
          <button @click="toggleMute" class="ctrl max-[359px]:hidden!" :aria-label="isMuted ? '取消靜音' : '靜音'">
            <i class="fa-solid text-[12px]" :class="isMuted ? 'fa-volume-xmark' : 'fa-volume-high'"></i>
          </button>
          <span class="ml-1 whitespace-nowrap font-mono text-[12px] text-white/80 md:ml-2">
            {{ formatDuration(currentTime) }}<span class="max-[359px]:hidden!"> / {{ formatDuration(duration) }}</span>
          </span>

          <span class="flex-1"></span>
          <button v-if="canNote" @click="writeNote" class="ctrl !flex items-center gap-1.5 px-2.5 text-[12px] font-semibold" aria-label="在這個時間點記筆記" title="記筆記（N）">
            <i class="fa-regular fa-note-sticky text-[13px]"></i><span class="max-sm:hidden">記筆記</span>
          </button>
          <button @click="cycleSpeed" class="ctrl px-1 text-[12px] font-bold" :aria-label="`播放速度 ${speed} 倍`">
            {{ speed }}×
          </button>
          <button @click="toggleFullscreen" class="ctrl" aria-label="全螢幕" title="快捷鍵：空白鍵播放、← → 跳 5 秒、M 靜音、N 筆記、F 全螢幕">
            <i class="fa-solid fa-expand text-[12px]"></i>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ctrl {
  display: grid;
  height: 36px;
  min-width: 36px;
  place-items: center;
  border-radius: 6px;
  color: #fff;
  transition: background-color 150ms;
}

.ctrl:hover {
  background-color: rgb(255 255 255 / 0.1);
}
</style>
