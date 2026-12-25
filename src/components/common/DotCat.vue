<script setup>
import { onBeforeUnmount, ref } from 'vue'

/**
 * 「學易點」名字的由來：說「你好，我吃一點」的筷子貓。
 * 按一下，牠會把筷子上的那一「點」吃掉，說一句話，再夾起下一點。
 */
/* quiet：地方太小，只吃不說話 */
defineProps({ quiet: { type: Boolean, default: false } })
const url = (name) => `${import.meta.env.BASE_URL}art/k-${name}.webp`
const lines = ['你好，我吃一點。', '今天，學一點就好。', '一點一點，就會變容易。']
const said = ref('')
const eating = ref(false)
let next = 0
let timers = []
function feed() {
  timers.forEach(clearTimeout)
  eating.value = false
  said.value = lines[next++ % lines.length]
  requestAnimationFrame(() => { eating.value = true })
  timers = [setTimeout(() => { eating.value = false }, 1200), setTimeout(() => { said.value = '' }, 2800)]
}
onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <div>
    <button type="button" aria-label="餵貓吃一點" class="cat relative isolate block w-full cursor-pointer rounded-[32px]" :class="eating && 'eating'" @click="feed">
      <span class="body block origin-bottom">
        <img :src="url('dot')" alt="" width="640" height="640" loading="lazy" draggable="false" class="block h-auto w-full" />
        <img :src="url('dot-blink')" alt="" width="640" height="640" loading="lazy" draggable="false" class="blink absolute inset-0 h-auto w-full" />
      </span>
      <img :src="url('dot-ball')" alt="" width="94" height="94" loading="lazy" draggable="false" class="bite" />
    </button>
    <div role="status" class="talk pointer-events-none absolute">
      <Transition name="say" mode="out-in"><p v-if="said && !quiet" :key="said" class="say relative whitespace-nowrap rounded-[18px] bg-white px-4 py-3 font-display text-[15px] leading-none text-ink shadow-lg">{{ said }}</p></Transition>
    </div>
  </div>
</template>

<style scoped>
/* 點和貓是分開的圖，點在筷子後面：--x、--y 是點在筷子尖端的位置，--mx 是到嘴巴的距離，都以圖寬計 */
.cat { --x: 6.1%; --y: 44.1%; --mx: 33.3cqw; container-type: inline-size; transition: transform 0.6s var(--ease-spring); }
.cat:active { transform: scale(0.97, 0.94); transition-duration: 0.12s; }
.bite { position: absolute; z-index: -1; left: var(--x); top: var(--y); width: 12.5%; translate: -50% -50%; }
/* 拋進嘴裡，過一下再夾起新的一點 */
.eating .bite { animation: eat-x 1.2s linear both, eat-y 1.2s both; }
@keyframes eat-x { 0% { transform: none; } 30% { transform: translateX(var(--mx)) scale(0.8); } 31%, 74% { transform: scale(0); } 88% { transform: scale(1.15); } 100% { transform: none; } }
@keyframes eat-y { 0% { margin-top: 0; animation-timing-function: cubic-bezier(0.2, 0.7, 0.5, 1); } 15% { margin-top: -13cqw; animation-timing-function: cubic-bezier(0.5, 0, 0.8, 0.4); } 30% { margin-top: 0; } }

.blink { opacity: 0; animation: blink 5.4s linear infinite; }
@keyframes blink { 0%, 95.5% { opacity: 0; } 96%, 98.6% { opacity: 1; } 99%, 100% { opacity: 0; } }
.eating .blink { animation: savour 1.2s linear both; }
@keyframes savour { 0%, 29% { opacity: 0; } 30%, 72% { opacity: 1; } 73%, 100% { opacity: 0; } }
/* 嚼一嚼 */
.eating .body { animation: chew 1.2s both; }
@keyframes chew { 0%, 30%, 100% { transform: none; } 36%, 48%, 60% { transform: scaleY(0.985); } 42%, 54%, 66% { transform: scaleY(1.01); } }

/* 話從頭的左上方說出來；放的位置由用的地方改 --right、--top */
.talk { right: var(--right, 58%); top: var(--top, 0); }
.say::after { content: ''; position: absolute; right: 26px; bottom: -6px; width: 14px; height: 14px; border-radius: 3px; background: #fff; transform: rotate(45deg); }
.say-enter-active { transition: opacity 0.18s ease, transform 0.36s var(--ease-spring); transform-origin: 100% 100%; }
.say-leave-active { transition: opacity 0.14s ease; }
.say-enter-from { opacity: 0; transform: scale(0.7); }
.say-leave-to { opacity: 0; }
</style>
