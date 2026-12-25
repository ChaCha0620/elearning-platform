<script setup>
import { computed } from 'vue'
import { getDomain } from '../../data/domains.js'
import { coverUrl } from '../../utils/courseArt.js'

/** 開播前的封面：有範例程式的章節顯示程式片段，其他章節用課程的主視覺；點任何地方都會開始播放 */
const props = defineProps({
  unit: { type: String, default: '' },
  title: { type: String, required: true },
  course: { type: Object, required: true },
  code: { type: String, default: '' }
})
defineEmits(['play'])
const theme = computed(() => getDomain(props.course.category).theme)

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
    <span aria-hidden="true" class="absolute -right-[8%] top-1/2 aspect-square w-[58%] -translate-y-1/2 rounded-full bg-white/8 transition-transform duration-700 ease-(--ease-out) group-hover:scale-110"></span>

    <span class="absolute left-[6%] top-[12%] block w-[46%] max-sm:top-[8%] max-sm:w-[62%]">
      <span class="block text-[15px] max-sm:text-[13px]" :style="{ color: theme.light }">{{ unit }}</span>
      <span class="mt-2 line-clamp-3 font-display max-sm:hidden text-[clamp(18px,2.5vw,34px)] leading-[1.4]">{{ title }}</span>
    </span>

    <!-- 程式視窗，或課程的 3D 主視覺 -->
    <span v-if="code" aria-hidden="true" class="absolute right-[5%] top-1/2 block w-[47%] -translate-y-1/2 overflow-hidden rounded-[18px] bg-black/35 shadow-xl transition-transform duration-500 ease-(--ease-out) group-hover:-translate-y-[53%] max-sm:hidden">
      <span class="flex gap-1.5 px-5 pt-4"><i v-for="c in ['#FF7A5C', '#F7B733', '#5FE0A5']" :key="c" class="size-3 rounded-full" :style="{ background: c }"></i></span>
      <span class="block overflow-hidden px-5 pb-5 pt-3 font-mono text-[14px] leading-[1.75] text-white/85"><span v-for="(line, i) in lines" :key="i" class="block min-h-[24px] truncate whitespace-pre"><span v-for="(t, j) in line" :key="j" :class="t.color">{{ t.text }}</span></span></span>
    </span>
    <img :src="coverUrl(course.id, true)" alt="" :class="code && 'sm:hidden'" class="absolute right-[2%] top-1/2 w-[56%] -translate-y-1/2 transition-transform duration-500 ease-(--ease-out) group-hover:-translate-y-[53%] max-sm:right-[4%] max-sm:top-[52%] max-sm:w-[74%]" />

    <span class="absolute bottom-[21%] left-[6%] grid size-[76px] place-items-center rounded-full bg-white text-[26px] text-brand shadow-xl transition-transform duration-300 ease-(--ease-spring) group-hover:scale-110 group-active:scale-95 max-sm:bottom-[37%] max-sm:size-[62px] max-sm:text-[20px]"><AppIcon name="play-fill" class="ml-1" /></span>
  </button>
</template>
