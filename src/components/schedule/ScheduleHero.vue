<script setup>
defineProps({
  weekLabel: { type: String, required: true },
  description: { type: String, required: true },
  /** [{ label, value, unit, note, percent }]；有 percent 的會多一條進度 */
  stats: { type: Array, required: true },
  hasSchedule: { type: Boolean, default: false },
  /** 按鈕文字；空字串就不顯示 */
  action: { type: String, default: '' }
})
defineEmits(['plan'])
</script>

<template>
  <section class="flex flex-wrap items-center gap-x-12 gap-y-5">
    <div class="min-w-0">
      <p class="text-[12px] font-semibold tracking-[1.1px] text-[#1B3A5C]">✦ {{ weekLabel }}</p>
      <h1 class="mt-1 text-[26px] font-black leading-[32px] tracking-[-1.28px] text-[#111] md:text-[32px] md:leading-[38px]">你的本週學習排程</h1>
      <p class="mt-2 max-w-[460px] text-[14px] text-[#666]">{{ description }}</p>
    </div>

    <dl class="grid w-full grid-cols-3 gap-[10px] sm:w-auto sm:grid-cols-[repeat(3,124px)]">
      <div v-for="s in stats" :key="s.label" class="relative flex flex-col gap-1 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white px-3 py-3 sm:px-5 sm:py-4">
        <dt class="text-[12px] font-semibold text-[#666]">{{ s.label }}</dt>
        <dd class="whitespace-nowrap text-[24px] font-black leading-[26px] tracking-[-0.96px] text-[#111]">{{ s.value }} <span class="text-[15px]">{{ s.unit }}</span></dd>
        <dd class="text-[12px] text-[#6E6E6E]">{{ s.note }}</dd>
        <dd v-if="s.percent != null" class="absolute inset-x-0 bottom-0 h-1 bg-[#EEF2F7]" aria-hidden="true"><span class="block h-full transition-all duration-700" :class="s.percent >= 100 ? 'bg-[#1A5C3A]' : 'bg-[#3672B5]'" :style="{ width: Math.min(100, s.percent) + '%' }"></span></dd>
      </div>
    </dl>

    <button v-if="action" type="button" class="flex min-h-11 items-center gap-1.5 rounded-[10px] px-4 text-[13px] font-bold text-white transition-colors duration-150"
      :class="hasSchedule ? 'bg-[#C2500F] hover:bg-[#A8440C] active:bg-[#8F3A0A]' : 'bg-[#3672B5] hover:bg-[#2E6099] active:bg-[#1B3A5C]'" @click="$emit('plan')">
      <i class="fa-regular fa-clock text-[16px]"></i>{{ action }}
    </button>
  </section>
</template>
