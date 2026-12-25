<script setup>
/* 診斷導覽的提示泡泡；位置由外層的 class 決定，箭頭方向用 arrow 指定 */
defineProps({
  show: { type: Boolean, default: false },
  step: { type: Number, required: true },
  arrow: { type: String, default: '' },
  hasNext: { type: Boolean, default: false }
})
const emit = defineEmits(['next', 'end'])
</script>

<template>
  <Transition enter-active-class="transition duration-400 ease-(--ease-out)" enter-from-class="opacity-0" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0">
    <div v-if="show" class="z-50 w-[min(420px,calc(100vw-32px))]" role="status">
      <div class="bounce relative rounded-[22px] bg-ink p-5 text-white shadow-xl">
        <span aria-hidden="true" class="absolute left-1/2 size-4 -translate-x-1/2 rotate-45 rounded-[4px] bg-ink" :class="arrow === 'up' ? '-top-1.5' : '-bottom-1.5'"></span>
        <div class="flex items-center gap-1.5" aria-hidden="true"><span v-for="n in 4" :key="n" class="h-2 rounded-full transition-all duration-300" :class="n === step ? 'w-6 bg-sun' : n < step ? 'w-2 bg-sun' : 'w-2 bg-white/25'"></span></div>
        <p class="mt-3 text-[16px] leading-[1.7]"><slot /></p>
        <div class="mt-3 flex items-center justify-between">
          <button v-if="step < 4" type="button" class="-ml-2 min-h-10 rounded-lg px-2 text-[14px] text-white/75 hover:text-white" @click="emit('end')">跳過導覽</button>
          <button v-if="hasNext" type="button" class="btn btn-light btn-sm" @click="emit('next')">下一步<AppIcon name="arrow-right" /></button>
          <button v-else-if="step === 4" type="button" class="btn btn-sun btn-sm ml-auto" @click="emit('end')">開始探索<AppIcon name="arrow-right" /></button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.bounce { animation: tip 0.6s var(--ease-spring); }
@keyframes tip { from { transform: translateY(16px) scale(0.94); } }
</style>
