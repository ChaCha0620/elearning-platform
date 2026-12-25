<script setup>
import { computed } from 'vue'
import SkillBar from './SkillBar.vue'
import { useFit } from '../../composables/useFit.js'
import { getDomain } from '../../data/domains.js'
import { useProfileStore } from '../../stores/profile.js'
import { levelOfScore, ratingOf, selfRatings } from '../../utils/fit.js'
import { startingPoint } from '../../utils/skillAnalysis.js'

/** 能力自評：選的是「現在」的程度，改了就即時更新能力分數、這個領域的程度與選課建議 */
const props = defineProps({ path: { type: String, required: true } })
const profile = useProfileStore()
const { user } = useFit()

const dimensions = computed(() => user.value.dimensionsOf(props.path))
const focused = computed(() => profile.prefs?.skills || [])
const idOf = (d) => `${props.path}.${d.key}`
/* 上過的課已經給的分數，不會因為自評比較低就消失 */
const isBelow = (d, value) => value < ratingOf(d.earned).value

function rate(dimension, value) {
  const isThis = (d) => d.key === dimension.key
  /* 沒選過的項目先照現在的起點固定下來，才不會因為整體程度改變而跟著跳 */
  const scores = Object.fromEntries(dimensions.value.map((d) => [idOf(d), isThis(d) ? startingPoint(value, d.earned) : d.base]))
  const now = dimensions.value.map((d) => (isThis(d) ? Math.max(value, d.earned) : d.current))
  profile.rateDomain(props.path, levelOfScore(now.reduce((s, v) => s + v, 0) / now.length), scores, 'gap')
}

/* 想加強某項能力，就代表對這個領域有興趣 */
function toggleFocus(d) {
  const id = idOf(d)
  const domains = profile.prefs?.domains || []
  if (focused.value.includes(id)) profile.updatePrefs({ skills: focused.value.filter((s) => s !== id) })
  else profile.updatePrefs({ skills: [...focused.value, id], domains: domains.includes(props.path) ? domains : [...domains, props.path] })
}
</script>

<template>
  <ul class="divide-y divide-line" :style="{ '--on': getDomain(path).color }">
    <li v-for="d in dimensions" :key="d.key" class="grid items-center gap-x-10 gap-y-4 py-5 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
      <div class="min-w-0">
        <div class="flex items-center justify-between gap-3">
          <p class="font-display text-[17px] text-ink">{{ d.label }}</p>
          <button type="button" :aria-pressed="focused.includes(idOf(d))" class="flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[14px] transition-colors" :class="focused.includes(idOf(d)) ? 'bg-sun font-semibold text-ink' : 'text-body hover:bg-sunken'" @click="toggleFocus(d)">
            <AppIcon :name="focused.includes(idOf(d)) ? 'star-fill' : 'star'" class="text-[16px]" />最想加強
          </button>
        </div>
        <SkillBar class="mt-2.5" :current="d.current" :target="d.target" :label="d.label" :color="getDomain(path).color" />
        <p class="mt-2 text-[14px] text-mute">目前 {{ d.current }}・目標 {{ d.target }}<span v-if="d.gap">・還差 <b class="font-semibold text-ink">{{ d.gap }}</b></span><span v-else class="font-semibold text-ok">・已達標</span></p>
      </div>
      <div role="radiogroup" :aria-label="`${d.label}的程度`" class="grid grid-cols-4">
        <button v-for="r in selfRatings" :key="r.value" type="button" role="radio" :aria-checked="ratingOf(d.current).value === r.value" :disabled="isBelow(d, r.value)" :title="isBelow(d, r.value) ? `上過的課已經有 ${Math.round(d.earned)} 分` : undefined"
          class="stop" :class="{ on: r.value <= ratingOf(d.current).value }" @click="rate(d, r.value)"><span class="dot"><AppIcon v-if="ratingOf(d.current).value === r.value" name="check" /></span>{{ r.label }}</button>
      </div>
    </li>
  </ul>
</template>

<style scoped>
/* 和學習進度一樣的語言：到哪個程度，點就連到哪裡 */
.stop { position: relative; display: grid; justify-items: center; gap: 6px; font-size: 14px; color: var(--color-mute); transition: color 0.2s; }
.stop[aria-checked='true'] { font-weight: 600; color: var(--color-ink); }
.stop:disabled { cursor: not-allowed; }
.stop + .stop::before { position: absolute; top: 16px; right: 50%; width: 100%; height: 6px; background: var(--color-track); transition: background-color 0.3s; content: ''; }
.stop.on + .stop.on::before { background: var(--on); }
.dot { position: relative; z-index: 1; display: grid; width: 38px; height: 38px; place-items: center; }
.dot::before { grid-area: 1 / 1; width: 18px; height: 18px; border-radius: 99px; background: var(--color-line-strong); transition: scale 0.35s var(--ease-spring), background-color 0.3s; content: ''; }
.dot .icon { position: relative; grid-area: 1 / 1; font-size: 17px; color: #fff; }
.stop.on .dot::before { background: var(--on); }
.stop[aria-checked='true'] .dot::before { scale: 1.9; }
.stop:hover:not(:disabled, [aria-checked='true']) .dot::before { scale: 1.35; }
</style>
