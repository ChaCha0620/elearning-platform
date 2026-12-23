<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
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
  speed: { type: Number, default: 1 }
})

const emit = defineEmits(['watched', 'next', 'position', 'update:speed'])

/* 實際播放過 90% 才算看完；直接把進度條拉到底不算 */
const WATCHED_RATIO = 0.9
const speeds = [1, 1.25, 1.5, 2]

const root = ref(null)
const video = ref(null)
const isPlaying = ref(false)
const isEnded = ref(false)
const isMuted = ref(false)
const hasError = ref(false)
const currentTime = ref(0)
const duration = ref(0)
let reported = false

const percent = computed(() => (duration.value ? (currentTime.value / duration.value) * 100 : 0))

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
  if (!reported && duration.value && playedSeconds() >= duration.value * WATCHED_RATIO) {
    reported = true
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
  isPlaying.value = true
  isEnded.value = false
}

function seekTo(seconds) {
  video.value.currentTime = Math.min(Math.max(seconds, 0), duration.value)
  currentTime.value = video.value.currentTime
  if (seconds < duration.value) isEnded.value = false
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
  video.value.playbackRate = props.speed
  if (props.startAt > 0 && props.startAt < duration.value) seekTo(props.startAt)
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else root.value.requestFullscreen?.()
}

/* 所有 <source> 都載不到時，error 事件只會出現在最後一個 source 上 */
function onSourceError(index) {
  if (index === props.sources.length - 1) hasError.value = true
}

/* 鍵盤快捷鍵；正在輸入文字或操作按鈕時不攔截 */
function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, select, button, a, [role=dialog]')) return
  const action = {
    ' ': togglePlay, k: togglePlay, f: toggleFullscreen, m: toggleMute,
    ArrowLeft: () => seekTo(currentTime.value - 5), ArrowRight: () => seekTo(currentTime.value + 5)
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

defineExpose({ seekTo, getTime: () => currentTime.value })
</script>

<template>
  <div ref="root" class="relative w-full overflow-hidden rounded bg-black">
    <div class="relative aspect-video h-full w-full">
      <video ref="video" class="absolute inset-0 h-full w-full object-contain" playsinline preload="metadata"
        @click="togglePlay" @loadedmetadata="onLoaded" @timeupdate="onProgress" @play="onPlay"
        @pause="isPlaying = false" @ended="onEnded">
        <source v-for="(src, i) in sources" :key="src" :src="src" @error="onSourceError(i)" />
      </video>

      <!-- Lesson label (top-left) -->
      <div
        class="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-lg border border-white/[0.08] bg-black/55 px-3 py-[6px]">
        <span class="size-[6px] rounded-full bg-[#EF4444] opacity-90" />
        <span class="text-[11px] font-medium text-white/80">{{ lessonLabel }}</span>
      </div>

      <div v-if="isSample"
        class="pointer-events-none absolute right-4 top-4 rounded-[6px] border border-white/[0.08] bg-black/55 px-[9px] py-[6px] text-[11px] font-bold text-white/70">
        示範影片
      </div>

      <!-- Error -->
      <div v-if="hasError" class="absolute inset-0 grid place-items-center bg-black/80 text-[14px] text-white/80">
        影片載入失敗，請重新整理再試一次
      </div>

      <!-- Ended -->
      <div v-else-if="isEnded" class="absolute inset-0 z-10 flex items-center justify-center gap-3 bg-black/60">
        <button @click="seekTo(0); togglePlay()"
          class="rounded-[10px] border border-white/30 px-5 py-[10px] text-[13px] font-semibold text-white transition-colors hover:bg-white/10">
          <i class="fa-solid fa-rotate-left mr-1 text-[11px]"></i> 重看一次
        </button>
        <button v-if="hasNext" @click="emit('next')"
          class="rounded-[10px] bg-[#3B82F6] px-5 py-[10px] text-[13px] font-bold text-white transition-colors hover:bg-[#3672B5]">
          下一章節 <i class="fa-solid fa-chevron-right ml-1 text-[11px]"></i>
        </button>
      </div>

      <!-- Play button overlay (center) -->
      <button v-else-if="!isPlaying" @click="togglePlay" aria-label="播放影片"
        class="absolute left-1/2 top-1/2 z-10 grid size-[68px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/45 transition-all duration-200 hover:scale-110 hover:bg-black/60 active:scale-95">
        <i class="fa-solid fa-play ml-1 text-[18px] text-white"></i>
      </button>

      <!-- Instructor badge (bottom-left) -->
      <div v-if="!isPlaying"
        class="pointer-events-none absolute bottom-[80px] left-4 hidden items-center md:flex gap-[9px] rounded-[10px] border border-white/[0.08] bg-black/50 px-3 py-[6px]">
        <div class="grid size-[30px] place-items-center rounded-full"
          style="background: linear-gradient(135deg, #3B82F6, #1B3A5C);">
          <span class="text-[12px] font-bold text-white">{{ instructor.charAt(0) }}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-[12px] font-semibold text-white">{{ instructor }}</span>
          <span class="text-[11px] text-white/50">{{ instructorTitle }}</span>
        </div>
      </div>

      <!-- Bottom gradient + controls -->
      <div
        class="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-[10px] bg-gradient-to-t from-black/[0.88] via-black/40 via-60% to-transparent px-4 pb-4 pt-10">
        <!-- Progress bar -->
        <input type="range" min="0" :max="duration || 0" step="0.1" :value="currentTime" aria-label="影片進度"
          class="h-1 w-full cursor-pointer appearance-none rounded-[3px] accent-[#3B82F6]"
          :style="{ background: `linear-gradient(to right, #3B82F6 ${percent}%, rgba(255,255,255,0.25) ${percent}%)` }"
          @input="seekTo(Number($event.target.value))" />

        <!-- Control bar -->
        <div class="flex items-center">
          <button @click="togglePlay" class="ctrl" :aria-label="isPlaying ? '暫停' : '播放'">
            <i class="fa-solid text-[11px]" :class="isPlaying ? 'fa-pause' : 'fa-play'"></i>
          </button>
          <button @click="seekTo(currentTime - 10)" class="ctrl" aria-label="倒退 10 秒">
            <i class="fa-solid fa-backward text-[12px]"></i>
          </button>
          <button @click="seekTo(currentTime + 10)" class="ctrl" aria-label="快轉 10 秒">
            <i class="fa-solid fa-forward text-[12px]"></i>
          </button>
          <button @click="toggleMute" class="ctrl" :aria-label="isMuted ? '取消靜音' : '靜音'">
            <i class="fa-solid text-[12px]" :class="isMuted ? 'fa-volume-xmark' : 'fa-volume-high'"></i>
          </button>
          <span class="ml-2 font-mono text-[12px] text-white/70">
            {{ formatDuration(currentTime) }} / {{ formatDuration(duration) }}
          </span>

          <button @click="cycleSpeed" class="ctrl ml-auto min-w-8 px-1 text-[11px] font-bold" aria-label="播放速度">
            {{ speed }}×
          </button>
          <button @click="toggleFullscreen" class="ctrl" aria-label="全螢幕" title="快捷鍵：空白鍵播放、← → 跳 5 秒、M 靜音、F 全螢幕">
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
  height: 32px;
  min-width: 32px;
  place-items: center;
  border-radius: 6px;
  color: #fff;
  transition: background-color 150ms;
}

.ctrl:hover {
  background-color: rgb(255 255 255 / 0.1);
}
</style>
