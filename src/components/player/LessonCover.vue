<script setup>
import { computed } from 'vue'
import { getDomain } from '../../data/domains.js'
import { coverInfo, coverUrl } from '../../utils/courseArt.js'

/** 開播前的封面：背景是課程照片，字放在沒有人的那一邊；有範例程式的章節把照片柔焦，再疊上程式片段。點任何地方都會開始播放 */
const props = defineProps({
  unit: { type: String, default: '' },
  title: { type: String, required: true },
  course: { type: Object, required: true },
  code: { type: String, default: '' }
})
defineEmits(['play'])
const theme = computed(() => getDomain(props.course.category).theme)
const focus = computed(() => coverInfo(props.course.id).focus)
/* 主體在左邊時，字改放右邊；有程式視窗時固定放左邊 */
const right = computed(() => !props.code && focus.value < 50)

const MAX_LINES = 6
/* 依序是註解、字串、關鍵字、函式名稱 */
const TOKEN = /(\/\/.*)|('[^']*'|"[^"]*"|`[^`]*`)|\b(const|let|function|return|if|else|import|from|export|default|async|await|new)\b|([A-Za-z_$][\w$]*)(?=\()/g
const colors = ['text-sky', 'text-bad-line', 'text-[#E3B4FF]', 'text-[#8FD8FF]']

function tokens(line) {
  const out = []
  let last = 0
  for (const m of line.matchAll(TOKEN)) {
    if (m.index > last) out.push({ text: line.slice(last, m.index) })
    out.push({ text: m[0], color: colors[m.slice(1).findIndex(Boolean)] })
    last = m.index + m[0].length
  }
  if (last < line.length) out.push({ text: line.slice(last) })
  return out
}
const lines = computed(() => (props.code ? [`// ${props.title}`, ...props.code.trim().split('\n').slice(0, MAX_LINES)].map(tokens) : []))
</script>

<template>
  <button type="button" aria-label="播放影片" class="group absolute inset-0 z-10 overflow-hidden text-left text-white" :style="{ background: theme.deep }" @click="$emit('play')">
    <img :src="coverUrl(course.id, 'photo')" alt="" class="absolute inset-0 size-full object-cover transition-transform duration-700 ease-(--ease-out)" :class="code ? 'sm:scale-110 sm:opacity-50 sm:blur-[10px] max-sm:group-hover:scale-[1.03]' : 'group-hover:scale-[1.03]'" :style="{ objectPosition: `${focus}% 50%` }" />
    <span aria-hidden="true" class="scrim absolute inset-0" :style="{ '--deep': theme.deep, '--dir': right ? '270deg' : '90deg' }"></span>

    <span class="absolute top-[12%] block w-[43%] max-sm:top-[8%] max-sm:w-[62%]" :class="right ? 'sm:right-[4%] max-sm:left-[6%]' : 'left-[6%]'">
      <span class="block text-[15px] max-sm:text-[13px]" :style="{ color: theme.light }">{{ unit }}</span>
      <span class="mt-2 line-clamp-3 font-display max-sm:hidden text-[clamp(18px,2.5vw,34px)] leading-[1.4]">{{ title }}</span>
    </span>

    <span v-if="code" aria-hidden="true" class="absolute right-[5%] top-1/2 block w-[47%] -translate-y-1/2 overflow-hidden rounded-[18px] bg-[#0E1B30]/92 shadow-xl transition-transform duration-500 ease-(--ease-out) group-hover:-translate-y-[53%] max-sm:hidden">
      <span class="flex gap-1.5 px-5 pt-4"><i v-for="c in ['#FF7A5C', '#F7B733', '#5FE0A5']" :key="c" class="size-3 rounded-full" :style="{ background: c }"></i></span>
      <span class="block overflow-hidden px-5 pb-5 pt-3 font-mono text-[14px] leading-[1.75] text-white/85"><span v-for="(line, i) in lines" :key="i" class="block min-h-[24px] truncate whitespace-pre"><span v-for="(t, j) in line" :key="j" :class="t.color">{{ t.text }}</span></span></span>
    </span>
    <span class="absolute bottom-[21%] grid size-[76px] place-items-center rounded-full bg-white text-[26px] text-brand shadow-xl transition-transform duration-300 ease-(--ease-spring) group-hover:scale-110 group-active:scale-95 max-sm:bottom-[24%] max-sm:left-[6%] max-sm:size-[62px] max-sm:text-[20px]" :class="right ? 'sm:left-[53%]' : 'left-[6%]'"><AppIcon name="play-fill" class="ml-1" /></span>
  </button>
</template>

<style scoped>
.scrim { background: linear-gradient(var(--dir), var(--deep), color-mix(in srgb, var(--deep) 78%, transparent) 40%, transparent 72%); }
@media (max-width: 639px) {
  .scrim { background: linear-gradient(color-mix(in srgb, var(--deep) 82%, transparent), transparent 45%, color-mix(in srgb, var(--deep) 55%, transparent)); }
}
</style>
