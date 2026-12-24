<script setup>
import { computed } from 'vue'

/** 開播前的封面：有範例程式的章節顯示程式片段，其他章節顯示單元與標題；點任何地方都會開始播放 */
const props = defineProps({
  unit: { type: String, default: '' },
  title: { type: String, required: true },
  code: { type: String, default: '' }
})
defineEmits(['play'])

const MAX_LINES = 6
/* 依序是註解、字串、關鍵字、函式名稱 */
const TOKEN = /(\/\/.*)|('[^']*'|"[^"]*"|`[^`]*`)|\b(const|let|function|return|if|else|import|from|export|default|async|await|new)\b|([A-Za-z_$][\w$]*)(?=\()/g
const colors = ['text-[#9DBBFF]', 'text-[#FFB3BA]', 'text-[#E8A5FF]', 'text-[#85D7FF]']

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
  <button type="button" aria-label="播放影片" class="group absolute inset-0 z-10 grid w-full place-items-center" style="background: linear-gradient(168deg, #1B3A5C 8%, #2C5280 42%, #1A2E48 92%)" @click="$emit('play')">
    <span class="relative -mt-6 block w-max min-w-[320px] max-w-[84%] rounded-[12px] border border-white/[0.12] bg-white/[0.08] text-left max-sm:min-w-0 max-sm:border-transparent max-sm:bg-transparent lg:-mt-10">
      <span v-if="code" class="block overflow-hidden px-9 pb-12 pt-7 font-mono text-[13px] leading-[24.7px] text-white/85 max-sm:hidden" aria-hidden="true">
        <span v-for="(line, i) in lines" :key="i" class="block min-h-[24.7px] truncate whitespace-pre"><span v-for="(t, j) in line" :key="j" :class="t.color">{{ t.text }}</span></span>
      </span>
      <span v-else class="block px-9 pb-14 pt-8 max-sm:hidden" aria-hidden="true">
        <span class="block text-[13px] text-[#9DBBFF]">{{ unit }}</span>
        <span class="mt-2 block text-[20px] font-extrabold leading-[30px] text-white">{{ title }}</span>
      </span>
      <span class="absolute -bottom-[34px] left-1/2 grid size-[68px] -translate-x-1/2 place-items-center rounded-full bg-[#0D2238]/90 text-white ring-1 ring-white/15 transition-transform duration-200 group-hover:scale-110 group-active:scale-95 max-sm:static max-sm:mt-6 max-sm:translate-x-0">
        <i class="fa-solid fa-play ml-1 text-[18px]"></i>
      </span>
    </span>
  </button>
</template>
