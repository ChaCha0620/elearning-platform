<script setup>
import { ref } from 'vue'

/** 測驗的答題詳情：每一題對不對、正確答案與解析，預設收起 */
defineProps({ details: { type: Array, required: true } })
const open = ref(false)
</script>

<template>
  <div>
    <button type="button" :aria-expanded="open" class="flex min-h-9 items-center gap-1.5 text-[13px] font-semibold text-[#1A5C3A] transition-colors hover:text-[#155D33]" @click="open = !open">
      <i class="fa-solid fa-chevron-down text-[11px] transition-transform duration-200" :class="open && 'rotate-180'"></i>
      {{ open ? '收起答題詳情' : '查看答題詳情' }}
    </button>
    <ol v-if="open" class="mt-3 space-y-3">
      <li v-for="(d, i) in details" :key="i" class="flex items-start gap-2 rounded-xl border px-4 py-3" :class="d.isCorrect ? 'border-[#BBF7D0] bg-[#F0FDF4]' : 'border-[#FECACA] bg-[#FEF2F2]'">
        <span class="mt-0.5 text-[13px]" role="img" :aria-label="d.isCorrect ? '答對' : '答錯'">{{ d.isCorrect ? '✅' : '❌' }}</span>
        <div class="min-w-0 flex-1 break-words text-[13px] leading-5 text-[#444]">
          <p class="font-semibold text-[#222]">{{ i + 1 }}. {{ d.question }}</p>
          <p v-if="!d.isCorrect" class="mt-1.5">你的答案：{{ d.yours }}</p>
          <p :class="d.isCorrect && 'mt-1.5'">正確答案：<b class="font-semibold text-[#1A5C3A]">{{ d.answer }}</b></p>
          <p class="mt-1.5">💡 {{ d.explanation }}</p>
        </div>
      </li>
    </ol>
  </div>
</template>
