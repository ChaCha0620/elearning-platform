<script setup>
import { computed } from 'vue'

/** 六種題型各有自己的版面：grid 卡片、pill 膠囊、list 條列、multi 複選、direction 方向卡、scale 同意程度 */
const props = defineProps({
  question: { type: Object, required: true },
  answer: { type: [String, Array], default: undefined }
})
const emit = defineEmits(['select'])

const multi = computed(() => props.question.type === 'multi')
const count = computed(() => (Array.isArray(props.answer) ? props.answer.length : 0))
const full = computed(() => multi.value && count.value >= props.question.maxSelect)
const isOn = (value) => (Array.isArray(props.answer) ? props.answer.includes(value) : props.answer === value)

const layouts = {
  grid: 'grid grid-cols-2 gap-3 sm:grid-cols-4',
  pill: 'flex flex-wrap gap-3',
  list: 'flex flex-col gap-3',
  multi: 'flex flex-wrap gap-2',
  direction: 'grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3',
  scale: 'grid gap-3 sm:grid-cols-2 sm:gap-4'
}
const card = 'rounded-xl border-2 text-left transition-all duration-200'
const cardState = (on) => (on ? 'border-[#1B3A5C] bg-[#EEF2F7] shadow-sm' : 'border-[#E4E6EA] bg-white hover:border-[#B4BBC6] hover:shadow-sm')
const pillState = (on) => (on ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white shadow-sm scale-[1.03]' : 'border-[#E4E6EA] bg-white text-[#333] hover:border-[#B4BBC6]')
</script>

<template>
  <div>
    <div class="mb-2 flex items-center gap-2">
      <span class="rounded-full bg-[#EEF2F7] px-3 py-1 text-[12px] font-semibold text-[#1B3A5C]">{{ question.stageLabel }}</span>
      <i class="fa-solid fa-circle text-[4px] text-[#CCC]"></i>
      <span class="rounded-full bg-[#F0F1F3] px-3 py-1 text-[12px] font-medium text-[#666]">{{ question.tag }}</span>
    </div>
    <h2 id="quiz-title" tabindex="-1" class="mt-4 text-balance text-[22px] font-black leading-[32px] tracking-[-0.5px] text-[#111] outline-none md:text-[26px] md:leading-[36px]">{{ question.title }}</h2>
    <p class="mt-2 text-[14px] leading-[22px] text-[#666]">{{ question.subtitle }}</p>

    <!-- 複選：用圓點看出還能選幾個 -->
    <div v-if="multi" class="mt-8 flex items-center justify-between rounded-xl bg-[#F0F1F3] px-4 py-3">
      <div class="flex items-center gap-2" aria-hidden="true">
        <span v-for="i in question.maxSelect" :key="i" class="size-2 rounded-full transition-all duration-300" :class="i <= count ? 'scale-110 bg-[#1B3A5C]' : 'bg-[#C9CDD4]'"></span>
      </div>
      <span role="status" class="text-[12px] font-medium" :class="full ? 'text-[#1B3A5C]' : 'text-[#666]'">已選 {{ count }} / {{ question.maxSelect }}{{ full ? ' ✓ 已達上限' : '' }}</span>
    </div>

    <div :class="[layouts[question.type], multi ? 'mt-4' : 'mt-8']" :role="multi ? 'group' : 'radiogroup'" aria-labelledby="quiz-title">
      <button v-for="(opt, j) in question.options" :key="opt.value" type="button" :role="multi ? 'checkbox' : 'radio'" :aria-checked="isOn(opt.value)"
        :disabled="full && !isOn(opt.value)" @click="emit('select', opt.value)"
        class="disabled:opacity-50"
        :class="{
          [`${card} ${cardState(isOn(opt.value))} flex flex-col items-start gap-1 px-4 py-5 sm:px-5`]: question.type === 'grid',
          [`${pillState(isOn(opt.value))} rounded-full border-2 px-6 py-3 text-[14px] font-medium transition-all duration-200`]: question.type === 'pill',
          [`${card} ${cardState(isOn(opt.value))} flex items-center gap-4 px-4 py-4 sm:px-5 sm:py-5`]: question.type === 'list',
          [`${pillState(isOn(opt.value))} rounded-full border-2 px-5 py-[10px] text-[13px] font-medium transition-all duration-200`]: question.type === 'multi',
          [`${card} ${cardState(isOn(opt.value))} flex flex-col items-start gap-2 px-4 pb-5 pt-5 sm:px-5 sm:pt-6`]: question.type === 'direction',
          [`${card} ${cardState(isOn(opt.value))} flex flex-col items-start gap-3 px-6 pb-5 pt-6`]: question.type === 'scale'
        }">
        <template v-if="question.type === 'grid'">
          <span class="text-[15px] font-bold text-[#111]">{{ opt.label }}</span>
          <span class="text-[12px] text-[#6E6E6E]" lang="en">{{ opt.en }}</span>
        </template>

        <template v-else-if="question.type === 'pill' || multi">
          <span v-if="isOn(opt.value)" aria-hidden="true">✓ </span>{{ opt.label }}
        </template>

        <template v-else-if="question.type === 'list'">
          <span class="grid size-[34px] shrink-0 place-items-center rounded-lg text-[14px] font-bold transition-all duration-200" aria-hidden="true"
            :class="isOn(opt.value) ? 'bg-[#1B3A5C] text-white' : 'bg-[#F0F1F3] text-[#666]'">{{ String.fromCharCode(65 + j) }}</span>
          <span class="flex min-w-0 flex-col gap-[2px]">
            <span class="text-[15px] font-semibold text-[#111]">{{ opt.label }}</span>
            <span class="text-[13px] leading-[19px] text-[#666]">{{ opt.desc }}</span>
          </span>
          <span class="ml-auto grid size-[20px] shrink-0 place-items-center rounded-full border-2 transition-all duration-200" :class="isOn(opt.value) ? 'border-[#1B3A5C] bg-[#1B3A5C]' : 'border-[#C9CDD4]'">
            <i v-if="isOn(opt.value)" class="fa-solid fa-check text-[10px] text-white"></i>
          </span>
        </template>

        <template v-else-if="question.type === 'direction'">
          <span class="text-[28px] leading-none" aria-hidden="true">{{ opt.icon }}</span>
          <span class="mt-2 text-[15px] font-bold text-[#111]">{{ opt.label }}</span>
          <span class="text-[12px] leading-[18px] text-[#666]">{{ opt.desc }}</span>
        </template>

        <template v-else>
          <span class="flex gap-1" aria-hidden="true"><span v-for="d in 4" :key="d" class="text-[14px]" :class="d <= opt.dots ? 'text-[#1B3A5C]' : 'text-[#D3D7DD]'">◆</span></span>
          <span>
            <span class="block text-[15px] font-bold text-[#111]">{{ opt.label }}</span>
            <span class="block text-[12px] text-[#6E6E6E]" lang="en">{{ opt.en }}</span>
          </span>
        </template>
      </button>
    </div>
  </div>
</template>
