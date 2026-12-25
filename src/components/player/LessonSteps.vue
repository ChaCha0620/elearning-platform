<script setup>
import { computed } from 'vue'
import { stepsOf } from '../../data/curriculum.js'

/** 一章的三小段：觀念、跟著做、換你試。看得到現在在哪一段，點一下就跳過去；時間不夠可以只上一段 */
const props = defineProps({
  seconds: { type: Number, required: true },
  /** 目前播放到整支影片的幾分之幾 */
  ratio: { type: Number, default: 0 }
})
const emit = defineEmits(['seek'])
const icons = ['lightbulb-duotone', 'hand-pointing-duotone', 'pencil-ruler-duotone']
const steps = computed(() => stepsOf(props.seconds).map((s, i) => {
  const from = s.from / props.seconds
  const to = s.to / props.seconds
  return { ...s, icon: icons[i], start: from, filled: Math.min(1, Math.max(0, (props.ratio - from) / (to - from))), now: props.ratio >= from && props.ratio < to }
}))
</script>

<template>
  <ol class="flex gap-2 md:gap-3" aria-label="這一章的三段">
    <li v-for="s in steps" :key="s.key" class="min-w-0" :style="{ flex: `${s.share} 1 0` }">
      <button type="button" :aria-current="s.now ? 'step' : undefined" :aria-label="`從「${s.key}」開始，約 ${s.minutes} 分鐘`" class="group w-full text-left" @click="emit('seek', s.start)">
        <span class="block h-2.5 overflow-hidden rounded-full bg-track"><span class="block h-full rounded-full bg-brand" :style="{ width: s.filled * 100 + '%' }"></span></span>
        <span class="mt-2.5 flex items-center gap-2 font-display text-[16px] transition-colors max-sm:text-[15px]" :class="s.now ? 'text-ink' : 'text-body group-hover:text-ink'"><AppIcon :name="s.icon" class="text-[22px] max-sm:hidden" :class="s.now && 'text-brand'" />{{ s.key }}</span>
        <span class="mt-0.5 block text-[13px] text-mute">約 {{ s.minutes }} 分鐘<span class="max-md:hidden">・{{ s.desc }}</span></span>
      </button>
    </li>
  </ol>
</template>
