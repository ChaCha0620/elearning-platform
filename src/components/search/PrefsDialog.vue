<script setup>
import { computed, reactive } from 'vue'
import DomainIcon from '../common/DomainIcon.vue'
import ModalCard from '../common/ModalCard.vue'
import { useDiagnosis } from '../../composables/useDiagnosis.js'
import { usePrefsDialog } from '../../composables/usePrefsDialog.js'
import { useToast } from '../../composables/useToast.js'
import { domains } from '../../data/domains.js'
import { pathSkills } from '../../data/skills.js'
import { useProfileStore } from '../../stores/profile.js'
import { levelIn, userLevels } from '../../utils/fit.js'

const profile = useProfileStore()
const { toast } = useToast()
const { prefsRequest, closePrefs, clearPrefs } = usePrefsDialog()
const { openLevelTest } = useDiagnosis()

const saved = profile.prefs
const form = reactive({
  domains: saved?.domains?.length ? [...saved.domains] : prefsRequest.value.domain ? [prefsRequest.value.domain] : [],
  /* 每個領域分開記；還沒選領域時記在 level */
  level: saved?.level ?? null,
  levels: Object.fromEntries((saved?.domains || []).map((d) => [d, levelIn(saved, d)])),
  skills: [...(saved?.skills || [])],
  interests: [...(saved?.interests || [])],
  hours: saved?.hours ?? null
})

/* 排過課表的人，每週時數不一定剛好是這幾個 */
const hourOptions = [...new Set([3, 5, 8, 12, saved?.hours].filter(Boolean))].sort((a, b) => a - b)
const chosenDomains = computed(() => domains.filter((d) => form.domains.includes(d.key)))
const ready = computed(() => form.domains.length > 0 || form.level != null)

const levelOf = (key) => form.levels[key] ?? form.level
/* 只選了一個領域（或還沒選）時，用三張卡片選就好 */
const single = computed(() => (chosenDomains.value.length > 1 ? null : { key: chosenDomains.value[0]?.key }))
function setLevel(key, value) {
  if (key) form.levels[key] = value
  else form.level = value
}
const test = (key) => openLevelTest(key, (level) => { form.levels[key] = level })

function toggle(list, value) {
  form[list] = form[list].includes(value) ? form[list].filter((v) => v !== value) : [...form[list], value]
  /* 取消領域時，那個領域的能力也一起取消 */
  if (list === 'domains') form.skills = form.skills.filter((id) => form.domains.includes(id.split('.')[0]))
}

function apply() {
  const levels = Object.fromEntries(form.domains.filter((d) => levelOf(d) != null).map((d) => [d, levelOf(d)]))
  profile.updatePrefs({ ...form, level: form.domains.length ? null : form.level, levels, hints: profile.prefs?.hints || [], source: 'manual' })
  closePrefs()
  toast('已依新的條件重新計算適配度')
}
</script>

<template>
  <ModalCard labelledby="prefs-title" fixed width="max-w-[720px]" :layer="65" @close="closePrefs">
    <header class="shrink-0 px-5 pb-4 pr-16 pt-5 md:px-8 md:pt-7">
      <h2 id="prefs-title" class="text-[24px] leading-[1.35] text-ink">你的選課條件</h2>
      <p class="mt-1 text-[15px] leading-[1.6] text-mute">全站課程的適配度都照這些條件計算，隨時可以改</p>
    </header>

    <div class="grid flex-1 content-start gap-8 overflow-y-auto border-t border-line bg-page px-5 py-6 md:px-8">
      <fieldset>
        <legend class="group-title">興趣：想學哪個領域？<span>可複選</span></legend>
        <div class="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <button v-for="d in domains" :key="d.key" type="button" :aria-pressed="form.domains.includes(d.key)" @click="toggle('domains', d.key)"
            class="relative flex min-h-[72px] items-center gap-1 rounded-[20px] pl-4 text-left font-display text-[16px] leading-[1.3] transition-[box-shadow,background-color] duration-200" :style="{ '--c': d.color, '--tint': d.theme.light }"
            :class="form.domains.includes(d.key) ? 'bg-(--tint) text-ink ring-[3px] ring-inset ring-(--c)' : 'bg-white text-ink shadow-sm hover:shadow-md'">
            <span class="relative z-[1] min-w-0 flex-1">{{ d.label }}</span><DomainIcon :domain="d.key" class="size-[72px] shrink-0 max-sm:-mr-2" />
            <span v-if="form.domains.includes(d.key)" class="absolute -left-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-(--c) text-[13px] text-white ring-3 ring-page"><AppIcon name="check" /></span>
          </button>
        </div>
      </fieldset>

      <fieldset>
        <legend class="group-title">程度：你目前在哪裡？<span v-if="!single">每個領域分開選</span></legend>
        <template v-if="single">
          <div class="mt-3 grid gap-2.5 sm:grid-cols-3">
            <button v-for="(l, i) in userLevels" :key="l.value" type="button" :aria-pressed="levelOf(single.key) === l.value" class="card" :class="levelOf(single.key) === l.value && 'on'" @click="setLevel(single.key, l.value)">
              <span class="flex gap-1.5" aria-hidden="true"><span v-for="n in 3" :key="n" class="size-2.5 rounded-full" :class="n <= i + 1 ? 'bg-brand' : 'bg-track'"></span></span>
              <span class="mt-2.5 block font-display text-[17px] text-ink">{{ l.label }}</span>
              <span class="mt-0.5 block text-[14px] leading-[1.5] text-mute">{{ l.desc }}</span>
            </button>
          </div>
          <button v-if="single.key" type="button" class="dot-link mt-1" @click="test(single.key)">不確定？花 3 分鐘測測看</button>
        </template>
        <ul v-else class="mt-3 grid gap-1 rounded-[20px] bg-white p-2 shadow-sm">
          <li v-for="d in chosenDomains" :key="d.key" class="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2">
            <span class="font-display text-[16px] text-ink">{{ d.label }}</span>
            <button type="button" class="mr-auto min-h-11 text-[15px] font-semibold text-brand-deep underline-offset-4 hover:underline" :aria-label="`${d.label}程度測驗`" @click="test(d.key)">測測看</button>
            <div role="radiogroup" :aria-label="`${d.label}的程度`" class="flex rounded-full bg-page p-1">
              <button v-for="l in userLevels" :key="l.value" type="button" role="radio" :aria-checked="levelOf(d.key) === l.value" :title="l.desc" @click="setLevel(d.key, l.value)"
                class="min-h-10 rounded-full px-4 text-[15px] font-semibold transition-all" :class="levelOf(d.key) === l.value ? 'bg-brand text-white' : 'text-body hover:text-ink'">{{ l.label }}</button>
            </div>
          </li>
        </ul>
      </fieldset>

      <fieldset v-if="chosenDomains.length">
        <legend class="group-title">缺口：最想加強哪些能力？<span>可複選，不選就看整個領域</span></legend>
        <div v-for="d in chosenDomains" :key="d.key" class="mt-3">
          <p v-if="chosenDomains.length > 1" class="mb-2 text-[14px] text-body">{{ d.label }}</p>
          <div class="flex flex-wrap gap-2">
            <button v-for="s in pathSkills[d.key].dimensions" :key="s.key" type="button" class="chip" :style="{ '--chip': d.color }" :aria-pressed="form.skills.includes(`${d.key}.${s.key}`)" @click="toggle('skills', `${d.key}.${s.key}`)">{{ s.label }}</button>
          </div>
        </div>
      </fieldset>

      <fieldset v-if="form.interests.length">
        <legend class="group-title">想用的技術</legend>
        <div class="mt-3 flex flex-wrap gap-2">
          <button v-for="t in form.interests" :key="t.label" type="button" :aria-label="`移除 ${t.label}`" class="chip" @click="form.interests = form.interests.filter((x) => x !== t)">{{ t.label }}<AppIcon name="x" class="text-[13px]" /></button>
        </div>
      </fieldset>

      <fieldset>
        <legend class="group-title">時間：每週能上課幾小時？</legend>
        <div class="mt-3 flex flex-wrap gap-2">
          <button v-for="h in hourOptions" :key="h" type="button" class="chip" :aria-pressed="form.hours === h" @click="form.hours = form.hours === h ? null : h">{{ h }} 小時</button>
        </div>
      </fieldset>
    </div>

    <footer class="flex shrink-0 flex-wrap items-center gap-3 border-t border-line px-5 pb-3 pt-4 md:px-8">
      <button v-if="saved" type="button" class="min-h-11 text-[15px] font-semibold text-body underline-offset-4 hover:text-bad hover:underline" @click="clearPrefs">清除條件</button>
      <span class="ml-auto flex gap-3">
        <button type="button" class="btn btn-ghost" @click="closePrefs">取消</button>
        <button type="button" class="btn btn-primary" :disabled="!ready" @click="apply">套用條件</button>
      </span>
    </footer>
  </ModalCard>
</template>

<style scoped>
.group-title { font-family: var(--font-display); font-size: 18px; line-height: 1.4; color: var(--color-ink); }
.group-title span { margin-left: 8px; font-family: var(--font-sans); font-size: 14px; color: var(--color-mute); }
.card { border-radius: 20px; background: #fff; padding: 16px 18px; text-align: left; box-shadow: var(--shadow-sm); transition: box-shadow 0.2s, background-color 0.2s; }
.card:hover { box-shadow: var(--shadow-md); }
.card.on { background: var(--color-brand-soft); box-shadow: inset 0 0 0 3px var(--color-brand); }
</style>
