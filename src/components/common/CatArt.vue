<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * 迷因貓：每種情況一隻，名單在 data/cats.js，圖在 public/art/k-*.webp。
 * 大小與位置由用的地方決定；動作做在裡面的圖上，兩邊的動畫才不會互相蓋掉。
 */
defineProps({
  pose: { type: String, required: true },
  /* 背後放射的光芒，揭曉結果時用 */
  burst: { type: Boolean, default: false },
  /* 趴在邊緣上探頭的那一張（k-<名稱>-peek） */
  peek: { type: Boolean, default: false },
  /* 頭旁邊的小對話框 */
  say: { type: String, default: '' },
  /* 先不要動，滑鼠移上去才動 */
  still: { type: Boolean, default: false },
  /* 啵啵貓的嘴巴；沒有指定就自己一開一合 */
  open: { type: Boolean, default: undefined }
})
const url = (name) => `${import.meta.env.BASE_URL}art/k-${name}.webp`
/* 有第二格的：張嘴、拍手 */
const second = { pop: 'pop-open', clap: 'clap-close' }

/* 捲到看得見才開始動，不然還沒看到就演完了 */
const root = ref(null)
const seen = ref(false)
let watcher
onMounted(() => {
  watcher = new IntersectionObserver(([entry]) => { seen.value = entry.isIntersecting }, { threshold: 0.3 })
  watcher.observe(root.value)
})
onBeforeUnmount(() => watcher?.disconnect())
</script>

<template>
  <span ref="root" class="block" :class="[`cat-${pose}`, still && 'still', !seen && 'off', open !== undefined && 'held', open && 'opened']">
    <span class="stage">
      <span v-if="burst" class="burst" aria-hidden="true"></span>
      <span class="move">
        <!-- 轉圈的是八格連續圖 -->
        <span v-if="pose === 'oiia'" class="reel" :style="{ backgroundImage: `url(${url('oiia')})` }"></span>
        <template v-else>
          <img :src="url(peek ? `${pose}-peek` : pose)" alt="" width="640" height="640" loading="lazy" decoding="async" draggable="false" class="one" />
          <img v-if="second[pose]" :src="url(second[pose])" alt="" width="640" height="640" loading="lazy" decoding="async" draggable="false" class="two" />
        </template>
      </span>
      <span v-if="say" class="say">{{ say }}</span>
    </span>
  </span>
</template>

<style scoped>
.stage { position: relative; isolation: isolate; display: block; }
.move { position: relative; display: block; transform-origin: 50% 96%; }
.move img { display: block; width: 100%; height: auto; }

/* 平常只是呼吸；動作大的都只做幾次就停，不會一直吵 */
.move { animation: breathe 4.2s ease-in-out infinite; }
@keyframes breathe { 50% { transform: scaleY(1.014); } }

/* 蛤？頭歪一邊，停住 */
.cat-huh .move { animation: tilt 5s var(--ease-spring) 4; }
@keyframes tilt { 0%, 24%, 82%, 100% { transform: none; } 32%, 74% { transform: rotate(-8deg); } }

/* 啵、啵：嘴巴一開一合 */
.two { position: absolute; inset: 0; opacity: 0; }
.cat-pop .two { animation: pop-mouth 3.2s steps(1) 5; }
.cat-pop .move { animation: pop-face 3.2s 5; }
.held .two, .held .move { animation: none; }
.opened .two { opacity: 1; }
.opened .move { transform: scale(1.05, 0.97); }
@keyframes pop-mouth { 0%, 58%, 70% { opacity: 0; } 50%, 62% { opacity: 1; } }
@keyframes pop-face { 0%, 49%, 58%, 61%, 71%, 100% { transform: none; } 51%, 63% { transform: scale(1.05, 0.97); } }

.reel { display: block; aspect-ratio: 1; background-size: 800% 100%; animation: spin-reel 0.72s steps(8, jump-none) infinite; }
@keyframes spin-reel { from { background-position: 0 0; } to { background-position: 100% 0; } }
.cat-oiia .move { animation: none; }

/* 開心到跳起來 */
.cat-happy .move { animation: hop 0.62s ease-in-out 14; }
@keyframes hop { 0%, 100% { transform: rotate(-5deg); } 25%, 75% { transform: translateY(-6%); } 50% { transform: rotate(5deg); } }

/* 拍五下，手舉著停一會兒 */
.cat-clap .two { animation: hands-in 3s steps(1) 0.6s 4; }
.cat-clap .one { animation: hands-out 3s steps(1) 0.6s 4; }
@keyframes hands-in { 0%, 10%, 20%, 30%, 40%, 50% { opacity: 0; } 5%, 15%, 25%, 35%, 45% { opacity: 1; } }
@keyframes hands-out { 0%, 10%, 20%, 30%, 40%, 50% { opacity: 1; } 5%, 15%, 25%, 35%, 45% { opacity: 0; } }

.cat-which .move { animation: sway 3.4s ease-in-out 5; }
@keyframes sway { 0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }

/* 只有兩格的舞步 */
.cat-void .move { animation: flip 1.5s steps(1) 8; }
@keyframes flip { 0% { transform: none; } 50% { transform: scaleX(-1); } }

.cat-type .move { animation: hammer 2.6s 5; }
@keyframes hammer { 0%, 6%, 12%, 18%, 24%, 30%, 36%, 42%, 48%, 100% { transform: none; } 3%, 9%, 15%, 21%, 27%, 33%, 39%, 45% { transform: translateY(1.2%); } }

.cat-jam .move { animation: nod 0.9s ease-in-out 12; }
@keyframes nod { 50% { transform: rotate(4deg) translateY(1.5%); } }

.cat-cough .move { animation: cough 3s 3; }
@keyframes cough { 0%, 6%, 14%, 20%, 100% { transform: none; } 3%, 17% { transform: translateX(-3%) rotate(-5deg); } 10% { transform: translateX(2%); } }

.cat-cry .move, .cat-banana .move { animation: sob 2.6s 4; }
@keyframes sob { 0%, 8%, 16%, 24%, 100% { transform: none; } 4%, 12%, 20% { transform: translateY(1.6%) scaleY(0.985); } }

.cat-gasp .move, .cat-wow .move { animation: startle 4.5s 3; }
@keyframes startle { 0%, 12%, 100% { transform: none; } 3% { transform: scale(0.94, 1.07); } 7% { transform: scale(1.03, 0.98); } }

.cat-please .move { animation: plead 5s ease-in-out 3; }
@keyframes plead { 50% { transform: rotate(-4deg); } }

.still:not(:hover) :is(.move, .one, .two, .reel) { animation: none; }
.off :is(.move, .one, .two, .reel, .burst) { animation-play-state: paused; }

.say { position: absolute; right: 2%; top: 4%; padding: 9px 15px; border-radius: 18px 18px 18px 4px; background: var(--color-sun); color: var(--color-ink); font-family: var(--font-display); font-size: 19px; line-height: 1.2; rotate: 7deg; transform-origin: 0 100%; animation: speak 0.5s var(--ease-spring) 0.35s backwards; }
@keyframes speak { from { opacity: 0; transform: scale(0.4); } }

/* 光芒：中心在頭的高度，往下不超過腳，才不會蓋到底下的字 */
.burst { position: absolute; z-index: -1; left: -14%; top: -26%; width: 128%; aspect-ratio: 1; border-radius: 50%; opacity: 0.7; background: repeating-conic-gradient(var(--ray, var(--color-sun)) 0 9deg, transparent 0 18deg); mask: radial-gradient(closest-side, #000 38%, transparent); animation: turn 26s linear infinite; }
@keyframes turn { to { rotate: 1turn; } }
</style>
