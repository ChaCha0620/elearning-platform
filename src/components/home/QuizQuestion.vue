<script setup>
import { computed } from 'vue'
import CatArt from '../common/CatArt.vue'

/** 六種題型各有自己的版面：grid 卡片、pill 年資（越來越大的點）、list 條列、multi 複選、direction 方向卡、scale 同意程度 */
const props = defineProps({
  question: { type: Object, required: true },
  answer: { type: [String, Array], default: undefined }
})
const emit = defineEmits(['select'])

const multi = computed(() => props.question.type === 'multi')
const chosen = computed(() => (multi.value ? (props.answer || []).map((v) => props.question.options.find((o) => o.value === v)) : []))
const full = computed(() => multi.value && chosen.value.length >= props.question.maxSelect)
const at = computed(() => props.question.options.findIndex((o) => o.value === props.answer))
const isOn = (value) => (Array.isArray(props.answer) ? props.answer.includes(value) : props.answer === value)

const layouts = {
  grid: 'grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4',
  pill: 'relative flex',
  list: 'grid gap-3 md:grid-cols-2 md:gap-4',
  multi: 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4',
  direction: 'grid gap-3 md:grid-cols-3 md:gap-4',
  scale: 'grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4'
}
/* 三個階段：背景像面試、技能動手做、性向二選一 */
const poses = ['suit', 'type', 'which']
</script>

<template>
  <div>
    <!-- 貓來問：每個階段換一隻 -->
    <div class="flex items-end max-sm:flex-col max-sm:items-start md:gap-3">
      <CatArt :pose="poses[question.stage]" class="shrink-0 max-sm:-mb-4 max-sm:ml-1 max-sm:w-[104px] sm:w-[150px] lg:w-[190px] [@media(min-width:640px)_and_(max-height:800px)]:w-[140px]" />
      <div class="bubble">
        <p class="font-display text-[14px] text-(--deep)">{{ question.stageLabel }}・{{ question.tag }}</p>
        <h2 id="quiz-title" tabindex="-1" class="mt-1 text-balance text-[21px] leading-[1.45] text-ink outline-none! md:text-[27px] lg:text-[31px]">{{ question.title }}</h2>
        <p class="mt-1.5 text-[15px] leading-[1.6] text-body lg:text-[17px]">{{ question.subtitle }}</p>
      </div>
    </div>

    <!-- 複選：選到的會放進三個圈圈 -->
    <div v-if="multi" class="mt-5 flex items-center justify-center gap-3">
      <span v-for="i in question.maxSelect" :key="i" class="grid size-[52px] place-items-center rounded-full text-[24px] transition-all duration-300 ease-(--ease-spring)" :class="chosen[i - 1] ? 'scale-105 bg-(--c) text-white' : 'border-[3px] border-dashed border-(--c)/35'" aria-hidden="true"><AppIcon v-if="chosen[i - 1]" :name="chosen[i - 1].icon" /></span>
      <span role="status" class="ml-1 text-[15px] text-ink">已選 {{ chosen.length }} / {{ question.maxSelect }}{{ full ? '，選滿了' : '' }}</span>
    </div>

    <div class="mt-5 md:mt-7" :class="layouts[question.type]" :role="multi ? 'group' : 'radiogroup'" aria-labelledby="quiz-title">
      <!-- 年資：點越大，年資越長 -->
      <span v-if="question.type === 'pill'" class="absolute left-[8.33%] right-[8.33%] top-[44px] h-2 rounded-full bg-white" aria-hidden="true"><span class="block h-full rounded-full bg-(--c) transition-[width] duration-500 ease-(--ease-out)" :style="{ width: (Math.max(0, at) / (question.options.length - 1)) * 100 + '%' }"></span></span>

      <button v-for="(opt, j) in question.options" :key="opt.value" type="button" :role="multi ? 'checkbox' : 'radio'" :aria-checked="isOn(opt.value)" :disabled="full && !isOn(opt.value)" :class="[question.type === 'pill' ? 'year' : 'opt', question.type]" @click="emit('select', opt.value, $event.detail > 0)">
        <template v-if="question.type === 'grid'">
          <AppIcon :name="opt.icon" class="mark text-[34px]" />
          <span><span class="block font-display text-[17px] leading-[1.4]">{{ opt.label }}</span><span class="note text-[13px]" lang="en">{{ opt.en }}</span></span>
        </template>

        <template v-else-if="question.type === 'pill'">
          <span class="grid h-24 place-items-center"><span class="dot" :class="at >= j && 'on'" :style="{ '--s': `calc(${26 + j * 8}px * var(--k))` }"><AppIcon v-if="at === j" name="check" /></span></span>
          <span class="text-balance text-[14px] leading-[1.35] max-sm:w-[46px] sm:text-[16px]">{{ opt.label }}</span>
        </template>

        <template v-else-if="multi"><AppIcon :name="opt.icon" class="mark text-[26px]" /><span class="font-display text-[16px]">{{ opt.label }}</span></template>

        <template v-else-if="question.type === 'list'">
          <span class="letter" aria-hidden="true"><AppIcon v-if="isOn(opt.value)" name="check" /><template v-else>{{ String.fromCharCode(65 + j) }}</template></span>
          <span class="min-w-0"><span class="block font-display text-[17px] leading-[1.45]">{{ opt.label }}</span><span class="note text-[14px] leading-[1.55]">{{ opt.desc }}</span></span>
        </template>

        <template v-else-if="question.type === 'direction'">
          <AppIcon :name="opt.icon" class="mark text-[46px] max-sm:text-[36px]" />
          <span><span class="block font-display text-[18px] leading-[1.4]">{{ opt.label }}</span><span class="note text-[14px] leading-[1.55]">{{ opt.desc }}</span></span>
        </template>

        <template v-else>
          <!-- 同意程度：四個點亮幾個 -->
          <span class="grid grid-cols-2 gap-1.5" aria-hidden="true"><span v-for="d in 4" :key="d" class="pip" :class="d <= opt.dots && 'on'"></span></span>
          <span><span class="block font-display text-[18px] leading-[1.4]">{{ opt.label }}</span><span class="note text-[13px]" lang="en">{{ opt.en }}</span></span>
        </template>
      </button>
    </div>
  </div>
</template>

<style scoped>
.bubble { position: relative; flex: 1; width: 100%; border-radius: 26px; background: #fff; padding: 20px 22px; box-shadow: var(--shadow-sm); }
.bubble::before { position: absolute; bottom: 44px; left: -9px; width: 24px; height: 24px; rotate: 45deg; border-radius: 5px; background: #fff; content: ''; }

/* 選起來是實心、往下沉一點，和按鈕一樣的手感 */
.opt { display: flex; align-items: center; gap: 14px; border-radius: 22px; background: #fff; padding: 14px 18px; text-align: left; color: var(--color-ink); box-shadow: 0 4px 0 rgb(83 32 172 / 0.12); transition: transform 0.2s var(--ease-out), box-shadow 0.2s, background-color 0.18s, color 0.18s; }
.opt .mark { color: var(--c); transition: scale 0.35s var(--ease-spring); }
.opt .note { display: block; color: var(--color-mute); }
.opt:hover:not(:disabled) { transform: translateY(-3px); box-shadow: 0 7px 0 rgb(83 32 172 / 0.16); }
.opt:disabled { cursor: not-allowed; opacity: 0.5; }
.opt[aria-checked='true'] { transform: translateY(4px); background: var(--c); color: #fff; box-shadow: 0 0 0 var(--deep); }
.opt[aria-checked='true'] .mark { scale: 1.12; color: #fff; }
.opt[aria-checked='true'] .note { color: #fff; }
.opt.multi { padding: 11px 16px; }
.opt.scale { flex-direction: column; justify-content: center; gap: 18px; padding: 26px 12px 22px; text-align: center; }
.letter { display: grid; width: 40px; height: 40px; flex-shrink: 0; place-items: center; border-radius: 99px; background: #f1eaff; font-family: var(--font-display); font-size: 17px; color: var(--deep); }
.pip { width: 22px; height: 22px; border-radius: 99px; background: #e9defd; transition: background-color 0.2s; }
.pip.on { background: var(--c); }
.opt[aria-checked='true'] .pip { background: rgb(255 255 255 / 0.28); }
.opt[aria-checked='true'] .pip.on { background: #fff; }

.year { --k: 1.1; position: relative; display: grid; flex: 1; justify-items: center; gap: 2px; padding-bottom: 8px; color: var(--color-body); }
.year[aria-checked='true'] { font-weight: 600; color: var(--deep); }
.dot { display: grid; width: var(--s); height: var(--s); place-items: center; border-radius: 99px; background: #fff; box-shadow: 0 3px 0 rgb(83 32 172 / 0.14); color: #fff; transition: scale 0.3s var(--ease-spring), background-color 0.3s; }
.year:hover .dot { scale: 1.14; }
.dot.on { background: var(--c); box-shadow: 0 3px 0 var(--deep); }
.year[aria-checked='true'] .dot { scale: 1.2; }

@media (min-width: 768px) {
  .bubble { padding: 30px 38px; }
  .opt.grid { flex-direction: column; align-items: flex-start; gap: 18px; padding: 24px 26px; }
  .opt.direction { flex-direction: column; align-items: flex-start; gap: 14px; padding: 24px 26px; }
  .opt.list { padding: 18px 22px; }
  .opt.multi { padding: 15px 20px; }
}
/* 矮一點的筆電：六個選項也要一眼看完 */
@media (min-width: 768px) and (max-height: 800px) {
  .bubble { padding: 20px 32px; }
  .bubble h2 { font-size: 26px; }
  .opt.list { padding: 13px 20px; }
  .opt.grid, .opt.direction { gap: 10px; padding: 16px 22px; }
}
@media (max-width: 639px) {
  .year { --k: 0.76; }
  .bubble::before { top: -8px; bottom: auto; left: 46px; }
  .opt.grid { gap: 10px; padding: 12px 14px; }
}
</style>
