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
  <Transition enter-active-class="transition duration-300 ease-out" enter-from-class="opacity-0"
    enter-to-class="opacity-100" leave-active-class="transition duration-200 ease-in" leave-from-class="opacity-100"
    leave-to-class="opacity-0">
    <div v-if="show" class="z-50 w-[min(380px,calc(100vw-32px))]" @keydown.esc="emit('end')">
      <div role="status" class="relative rounded-xl bg-[#0F172A] px-5 py-4 text-white shadow-2xl">
        <div v-if="arrow === 'up'"
          class="absolute -top-4 left-1/2 -translate-x-1/2 border-[8px] border-transparent border-b-[#0F172A]"></div>
        <div v-if="arrow === 'down'"
          class="absolute -bottom-4 left-1/2 -translate-x-1/2 border-[8px] border-transparent border-t-[#0F172A]"></div>
        <div class="mb-1 flex items-center gap-2">
          <span class="flex size-5 items-center justify-center rounded-full bg-[#3672B5] text-[11px] font-bold">{{ step }}</span>
          <span class="text-[13px] font-semibold text-white/70">Step {{ step }} / 4</span>
        </div>
        <p class="text-[14px] leading-relaxed"><slot /></p>
        <div class="mt-3 flex items-center justify-end gap-2">
          <button v-if="step < 4" @click="emit('end')"
            class="min-h-9 rounded-lg px-3 text-[12px] text-white/80 transition-colors hover:bg-white/10 hover:text-white">跳過引導</button>
          <button v-if="hasNext" @click="emit('next')"
            class="min-h-9 rounded-lg bg-[#3672B5] px-4 text-[12px] font-semibold transition-colors hover:bg-[#2d5f97]">下一步引導</button>
          <button v-if="step === 4" @click="emit('end')"
            class="min-h-9 rounded-lg bg-[#0B7A55] px-4 text-[12px] font-semibold transition-colors hover:bg-[#096646]">知道了！開始探索</button>
        </div>
      </div>
    </div>
  </Transition>
</template>
