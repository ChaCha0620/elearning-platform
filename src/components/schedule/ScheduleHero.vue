<script setup>
defineProps({
  weekLabel: { type: String, required: true },
  description: { type: String, required: true },
  /** [{ label, value, unit, note, percent, icon, tone }]；有 percent 的會多一條進度，其餘放圖示 */
  stats: { type: Array, required: true },
  hasSchedule: { type: Boolean, default: false },
  /** 按鈕文字；空字串就不顯示 */
  action: { type: String, default: '' }
})
defineEmits(['plan'])
</script>

<template>
  <section class="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
    <div class="min-w-0">
      <p class="flex items-center gap-2 font-display text-[15px] text-brand-deep"><span class="size-2 rounded-full bg-brand"></span>{{ weekLabel }}</p>
      <h1 class="page-title mt-1">你的本週學習排程</h1>
      <p class="page-desc max-w-[460px]">{{ description }}</p>
      <button v-if="action" type="button" class="btn mt-4" :class="hasSchedule ? 'btn-sun' : 'btn-primary'" @click="$emit('plan')"><AppIcon name="clock" class="text-[19px]" />{{ action }}</button>
    </div>

    <dl class="grid w-full grid-cols-3 gap-2.5 sm:gap-3.5 xl:w-auto xl:grid-cols-[repeat(3,162px)]">
      <div v-for="s in stats" :key="s.label" class="relative rounded-[20px] bg-white p-3.5 shadow-sm sm:p-5">
        <dt class="text-[13px] font-semibold text-body sm:text-[14px]">{{ s.label }}</dt>
        <dd class="mt-2 whitespace-nowrap font-display text-[30px] leading-none text-ink sm:text-[38px]">{{ s.value }}<span v-if="s.unit" class="ml-1 text-[14px] sm:text-[16px]">{{ s.unit }}</span></dd>
        <dd class="mt-2 text-[13px] text-mute">{{ s.note }}</dd>
        <dd v-if="s.percent != null" class="mt-2.5 h-2 overflow-hidden rounded-full bg-track max-sm:h-1.5" aria-hidden="true"><span class="block h-full rounded-full transition-[width] duration-1000 ease-(--ease-out)" :class="s.percent >= 100 ? 'bg-ok' : 'bg-brand'" :style="{ width: Math.min(100, s.percent) + '%' }"></span></dd>
        <AppIcon v-else :name="s.icon" class="absolute bottom-4 right-4 text-[28px] max-sm:hidden" :class="s.tone" />
      </div>
    </dl>
  </section>
</template>
