<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import LessonCover from './LessonCover.vue'
import InstructorAvatar from '../common/InstructorAvatar.vue'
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

const emit = defineEmits(['watched', 'ended', 'next', 'position', 'note', 'update:speed'])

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
  emit('ended')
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
  if (!video.value) return // 載入到一半就離開這一頁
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

/* 跳到整支影片的幾分之幾：三小段的長度是比例，示範影片比較短也能對應 */
const seekRatio = (ratio) => jumpTo(ratio * duration.value)

defineExpose({ seekTo: jumpTo, seekRatio, getTime: () => currentTime.value })
</script>

<template>
  <div ref="root" class="relative w-full overflow-hidden bg-black sm:rounded-[24px] md:rounded-[28px]">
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
      <div v-if="started || !cover" class="pointer-events-none absolute left-3 top-3 z-20 flex max-w-[calc(100%-150px)] items-center rounded-full bg-black/55 px-3.5 py-1.5 md:left-4 md:top-4">
        <span class="truncate text-[13px] font-semibold text-white/85">{{ lessonLabel }}</span>
      </div>

      <!-- 右上：畫質 -->
      <div v-if="resolution" class="pointer-events-none absolute right-3 top-3 z-20 rounded-full bg-black/55 px-3 py-1.5 text-[13px] font-semibold text-white/85 md:right-4 md:top-4">
        <template v-if="isSample">示範影片・</template>{{ resolution }}
      </div>

      <!-- Error -->
      <div v-if="hasError" class="absolute inset-0 grid place-items-center bg-black/80 text-[15px] text-white/80">
        影片載入失敗，請重新整理再試一次
      </div>

      <!-- Ended -->
      <div v-else-if="isEnded" class="absolute inset-0 z-10 flex flex-wrap content-center items-center justify-center gap-3 bg-black/75 px-4 pb-12 pt-8 md:pb-0 md:pt-0">
        <p v-if="unfinished && !reported" role="status" class="w-full text-center text-[15px] text-white">剛剛跳過了一部分，看過九成才算完成這一章</p>
        <button @click="seekTo(0); togglePlay()"
          class="btn border-2 border-white/40 bg-transparent! text-white! shadow-none! hover:bg-white/10!">
          <AppIcon name="arrow-counter-clockwise" />重看一次
        </button>
        <button v-if="hasNext" @click="emit('next')"
          class="btn btn-primary">下一章<AppIcon name="caret-right" />
        </button>
      </div>

      <!-- Play button overlay (center) -->
      <button v-else-if="!isPlaying && (started || !cover)" @click="togglePlay" aria-label="播放影片"
        class="absolute left-1/2 top-1/2 z-10 grid size-[76px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-brand shadow-xl transition-transform duration-300 ease-(--ease-spring) hover:scale-110 active:scale-95">
        <AppIcon name="play-fill" class="ml-1 text-[26px]" />
      </button>

      <!-- 左下：講師 -->
      <div v-if="!isPlaying && (started || !cover)" class="pointer-events-none absolute bottom-[88px] left-5 z-20 hidden items-center gap-3 rounded-full bg-black/50 py-1.5 pl-1.5 pr-5 md:flex">
        <InstructorAvatar :name="instructor" class="size-10" />
        <span class="flex flex-col">
          <span class="text-[13px] font-semibold text-white">{{ instructor }}</span>
          <span class="text-[12px] text-white/70">{{ instructorTitle }}</span>
        </span>
      </div>

      <!-- 底部：進度條與控制列；漸層的空白處不攔截點擊，手機上才按得到中間的按鈕 -->
      <div class="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-1.5 px-3 pb-2 pt-10 *:pointer-events-auto md:gap-[10px] md:px-4 md:pb-3"
        :class="{ 'bg-gradient-to-t from-black/[0.88] via-black/40 via-60% to-transparent': !isEnded }">
        <div class="relative -my-1 flex h-6 items-center">
          <input type="range" min="0" :max="duration || 0" step="0.1" :value="currentTime" aria-label="影片進度" :aria-valuetext="formatDuration(currentTime)"
            class="seek h-6 w-full cursor-pointer appearance-none"
            :style="{ background: `linear-gradient(to right, #5B9BE6 ${percent}%, rgba(255,255,255,0.35) ${percent}%) center / 100% 6px no-repeat` }"
            @input="jumpTo(Number($event.target.value))" />
          <!-- 筆記的位置，點一下就跳過去 -->
          <button v-for="n in markers" :key="n.id" type="button" :aria-label="`跳到筆記 ${formatDuration(n.seconds)}：${n.text}`"
            class="group/mark absolute top-1/2 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center" :style="{ left: n.left + '%' }" @click="jumpTo(n.seconds)">
            <span class="size-3 rounded-full border-2 border-white bg-sun transition-transform duration-150 group-hover/mark:scale-150"></span>
            <span class="pointer-events-none absolute bottom-6 hidden w-max max-w-[220px] rounded-xl bg-black/90 px-3 py-2 text-left text-[13px] leading-[1.45] text-white group-hover/mark:block group-focus-visible/mark:block"
              :class="n.left < 20 ? 'left-0' : n.left > 80 ? 'right-0' : ''"><b class="font-mono">{{ formatDuration(n.seconds) }}</b> <span class="line-clamp-2">{{ n.text }}</span></span>
          </button>
        </div>

        <!-- Control bar -->
        <div class="flex items-center">
          <button @click="togglePlay" class="ctrl" :aria-label="isPlaying ? '暫停' : '播放'">
            <AppIcon :name="isPlaying ? 'pause-fill' : 'play-fill'" class="text-[19px]" />
          </button>
          <button @click="jumpTo(currentTime - 10)" class="ctrl" aria-label="倒退 10 秒">
            <AppIcon name="rewind-fill" class="text-[17px]" />
          </button>
          <button @click="jumpTo(currentTime + 10)" class="ctrl" aria-label="快轉 10 秒">
            <AppIcon name="fast-forward-fill" class="text-[17px]" />
          </button>
          <button @click="toggleMute" class="ctrl max-[359px]:hidden!" :aria-label="isMuted ? '取消靜音' : '靜音'">
            <AppIcon :name="isMuted ? 'speaker-x' : 'speaker-high'" class="text-[19px]" />
          </button>
          <span class="ml-1 whitespace-nowrap text-[14px] tabular-nums text-white/85 md:ml-2">
            {{ formatDuration(currentTime) }}<span class="max-sm:hidden!"> / {{ formatDuration(duration) }}</span>
          </span>

          <span class="flex-1"></span>
          <button v-if="canNote" @click="writeNote" class="ctrl !flex items-center gap-2 px-3 font-display text-[14px]" aria-label="在這個時間點記筆記" title="記筆記（N）">
            <AppIcon name="notebook" class="text-[19px]" /><span class="max-sm:hidden">記筆記</span>
          </button>
          <button @click="cycleSpeed" class="ctrl px-1 font-display text-[15px]" :aria-label="`播放速度 ${speed} 倍`">
            {{ speed }}×
          </button>
          <button @click="toggleFullscreen" class="ctrl" aria-label="全螢幕" title="快捷鍵：空白鍵播放、← → 跳 5 秒、M 靜音、N 筆記、F 全螢幕">
            <AppIcon name="arrows-out-simple" class="text-[17px]" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ctrl {
  display: grid;
  height: 40px;
  min-width: 38px;
  place-items: center;
  border-radius: 12px;
  color: #fff;
  transition: background-color 150ms;
}

@media (min-width: 640px) {
  .ctrl { height: 42px; min-width: 42px; }
}

.seek { border-radius: 99px; }
.seek::-webkit-slider-thumb { appearance: none; width: 16px; height: 16px; border-radius: 99px; background: #fff; box-shadow: 0 1px 4px rgb(0 0 0 / 0.4); transition: transform 0.2s; }
.seek:hover::-webkit-slider-thumb { transform: scale(1.25); }
.seek::-moz-range-thumb { width: 16px; height: 16px; border: 0; border-radius: 99px; background: #fff; }

.ctrl:hover {
  background-color: rgb(255 255 255 / 0.16);
}
</style>
