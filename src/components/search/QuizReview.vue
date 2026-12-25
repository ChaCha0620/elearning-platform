<script setup>
import { ref } from 'vue'

/** 測驗的答題詳情：每一題對不對、正確答案與解析，預設收起 */
defineProps({ details: { type: Array, required: true } })
const open = ref(false)
</script>

<template>
  <div>
    <button type="button" :aria-expanded="open" class="flex min-h-11 items-center gap-2 text-[15px] font-semibold text-brand-deep underline-offset-4 hover:underline" @click="open = !open">
      {{ open ? '收起答題詳情' : '查看答題詳情' }}<AppIcon name="caret-down" class="text-[14px] transition-transform duration-300" :class="open && 'rotate-180'" />
    </button>
    <ol v-if="open" class="mt-2 grid gap-3">
      <li v-for="(d, i) in details" :key="i" class="flex items-start gap-3.5 rounded-[20px] bg-white p-4 shadow-sm">
        <span class="grid size-8 shrink-0 place-items-center rounded-full text-[16px] text-white" :class="d.isCorrect ? 'bg-ok' : 'bg-bad'" role="img" :aria-label="d.isCorrect ? '答對' : '答錯'"><AppIcon :name="d.isCorrect ? 'check' : 'x'" /></span>
        <div class="min-w-0 flex-1 break-words text-[15px] leading-[1.6] text-body">
          <p class="font-semibold text-ink">{{ i + 1 }}. {{ d.question }}</p>
          <p v-if="!d.isCorrect" class="mt-1.5">你的答案：{{ d.yours }}</p>
          <p :class="d.isCorrect && 'mt-1.5'">正確答案：<b class="font-semibold text-ok">{{ d.answer }}</b></p>
          <p class="mt-2 flex items-start gap-2 rounded-[14px] bg-page px-3 py-2 text-[14px]"><AppIcon name="lightbulb-duotone" class="mt-px text-[19px] text-warn" />{{ d.explanation }}</p>
        </div>
      </li>
    </ol>
  </div>
</template>
