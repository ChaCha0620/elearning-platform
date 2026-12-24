<script setup>
import { computed, onMounted, ref } from 'vue'

/** 分析完成：先給最高的兩個方向，其他四個也看得到分數，決定權在使用者 */
const props = defineProps({
  careers: { type: Array, required: true },
  picked: { type: String, required: true }
})
const emit = defineEmits(['pick', 'explore'])

const main = computed(() => props.careers.slice(0, 2))
const others = computed(() => props.careers.slice(2))
const current = computed(() => props.careers.find((c) => c.key === props.picked))
const showOthers = ref(others.value.some((c) => c.key === props.picked))

const grown = ref(false)
onMounted(() => setTimeout(() => { grown.value = true }, 400))
</script>

<template>
  <div>
    <div class="anim-1 flex flex-col items-center text-center">
      <div class="relative mb-5 grid size-[88px] place-items-center" aria-hidden="true">
        <div class="pulse-ring absolute inset-0 rounded-full border border-[#1B3A5C]/20"></div>
        <div class="absolute inset-3 rounded-full border border-[#1B3A5C]/25"></div>
        <div class="absolute inset-6 rounded-full border border-[#1B3A5C]/30"></div>
        <div class="grid size-[28px] place-items-center rounded-lg bg-[#1B3A5C]/90"><div class="size-2 rounded-sm bg-white"></div></div>
      </div>
      <span class="mb-4 inline-flex items-center rounded-full border border-[#E4E6EA] bg-[#EDF2F7] px-4 py-1.5 text-[12px] font-bold tracking-[1px] text-[#1B3A5C]">🎉 天賦基因已解鎖</span>
      <h2 class="text-[28px] font-black tracking-[-1px] text-[#111] md:text-[36px] md:tracking-[-1.5px]">{{ current.personality.title }}</h2>
      <p class="mt-1 text-[13px] font-medium text-[#6E6E6E]" lang="en">{{ current.personality.titleEn }}</p>
      <p class="mt-3 max-w-[480px] text-[15px] leading-[25px] text-[#555]">{{ current.personality.subtitle }}</p>
    </div>

    <div role="radiogroup" aria-label="選擇想深入的方向">
      <div class="mt-8 grid gap-5 md:grid-cols-2">
        <button v-for="(path, i) in main" :key="path.key" type="button" role="radio" :aria-checked="picked === path.key" @click="emit('pick', path.key)"
          class="anim-card flex flex-col rounded-2xl border-2 p-6 text-left transition-all duration-300 md:p-7"
          :class="picked === path.key ? 'border-[#1B3A5C] bg-[#EDF2F7] shadow-[0_8px_30px_rgba(27,58,92,0.12)]' : 'border-[#E4E6EA] bg-white hover:border-[#B4BBC6] hover:shadow-md'"
          :style="{ animationDelay: 0.2 + i * 0.15 + 's' }">
          <span class="flex w-full items-center justify-between">
            <span class="rounded border px-2.5 py-1 text-[11px] font-bold tracking-[1px] transition-colors duration-300" :class="picked === path.key ? 'border-[#1B3A5C] bg-[#EDF2F7] text-[#1B3A5C]' : 'border-[#E4E6EA] bg-[#F8F9FA] text-[#666]'">{{ path.tag }}</span>
            <span v-if="picked === path.key" class="text-[12px] font-bold text-[#1B3A5C]">✓ 選中</span>
          </span>
          <span class="mt-5 text-[20px] font-black transition-colors duration-300" :class="picked === path.key ? 'text-[#1B3A5C]' : 'text-[#111]'">{{ path.title }}</span>
          <span class="mt-1 text-[12px] font-medium text-[#6E6E6E]" lang="en">{{ path.titleEn }}</span>
          <span class="mt-4 text-[13px] font-medium leading-[21px] text-[#555]">{{ path.desc }}</span>
          <span class="mt-auto flex w-full items-center justify-between pt-6">
            <span class="text-[12px] font-medium text-[#666]">適配度</span>
            <span class="text-[20px] font-black transition-colors duration-300" :class="picked === path.key ? 'text-[#1B3A5C]' : 'text-[#111]'">{{ path.match }}%</span>
          </span>
          <span class="mt-1.5 h-[5px] w-full rounded-full bg-[#E4E6EA]">
            <span class="block h-full rounded-full transition-all duration-1000 ease-out" :class="picked === path.key ? 'bg-[#1B3A5C]' : 'bg-[#AABBC8]'" :style="{ width: grown ? path.match + '%' : '0%' }"></span>
          </span>
        </button>
      </div>

      <div class="anim-3 mt-8 flex justify-center">
        <button type="button" @click="emit('explore')"
        class="flex items-center gap-2 rounded-xl bg-[#1B3A5C] px-8 py-4 text-[15px] font-bold text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#14304d] hover:shadow-xl active:scale-95">
        探索此方向的課程 <i class="fa-solid fa-arrow-right text-[13px]"></i>
      </button>
      </div>

      <!-- 其他方向一樣可以選 -->
      <div class="anim-3 mt-5">
        <button v-if="!showOthers" type="button" class="mx-auto flex min-h-11 items-center gap-2 px-4 text-[13px] font-semibold text-[#3672B5] hover:underline" @click="showOthers = true">
          也看看其他 {{ others.length }} 個方向的適配度 <i class="fa-solid fa-chevron-down text-[11px]"></i>
        </button>
        <div v-else class="grid gap-3 sm:grid-cols-2">
          <button v-for="path in others" :key="path.key" type="button" role="radio" :aria-checked="picked === path.key" @click="emit('pick', path.key)"
            class="flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-all duration-200"
            :class="picked === path.key ? 'border-[#1B3A5C] bg-[#EDF2F7]' : 'border-[#E4E6EA] bg-white hover:border-[#B4BBC6]'">
            <i :class="path.icon" class="w-5 text-center text-[15px] text-[#1B3A5C]"></i>
            <span class="min-w-0 flex-1 text-[14px] font-bold text-[#111]">{{ path.title }}</span>
            <span class="text-[14px] font-black text-[#1B3A5C]">{{ path.match }}%</span>
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<style scoped>
@keyframes fadeSlideUp { from { opacity: 0; transform: translateY(30px); } }
@keyframes pulseRing { 50% { transform: scale(1.06); opacity: 0.7; } }
.pulse-ring { animation: pulseRing 2s ease-in-out infinite; }
.anim-1 { animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.1s both; }
.anim-3 { animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.4s both; }
.anim-card { animation: fadeSlideUp 0.5s cubic-bezier(0.4, 0, 0.2, 1) both; }
</style>
