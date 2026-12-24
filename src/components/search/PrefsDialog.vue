<script setup>
import { computed, reactive, ref } from 'vue'
import { useDiagnosis } from '../../composables/useDiagnosis.js'
import { useDialog } from '../../composables/useDialog.js'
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
const root = ref(null)
useDialog(root, closePrefs)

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

const chip = (on) => ['min-h-10 rounded-full border px-4 py-2 text-[13px] font-medium transition-colors', on ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white' : 'border-[#D9DDE4] bg-white text-[#444] hover:border-[#1B3A5C]']
</script>

<template>
  <div class="fixed inset-0 z-[65] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" @mousedown.self="closePrefs">
    <div ref="root" role="dialog" aria-modal="true" aria-labelledby="prefs-title" class="relative flex max-h-[90vh] w-full max-w-[640px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl outline-none">
      <div class="border-b border-[#E5E7EB] px-5 py-4 pr-14 md:px-7 md:py-5">
        <h2 id="prefs-title" class="text-[17px] font-bold text-[#111]">你的選課條件</h2>
        <p class="mt-0.5 text-[13px] text-[#666]">全站課程的適配度都照這些條件計算，隨時可以改</p>
        <button aria-label="關閉" class="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full text-[#6E6E6E] transition-colors hover:bg-[#F3F4F6] hover:text-[#333]" @click="closePrefs">
          <i class="fa-solid fa-xmark text-[18px]"></i>
        </button>
      </div>

      <div class="flex-1 space-y-7 overflow-y-auto px-5 py-6 md:px-7">
        <fieldset>
          <legend class="text-[14px] font-bold text-[#111]">興趣：想學哪個領域？<span class="ml-1 text-[12px] font-normal text-[#666]">可複選</span></legend>
          <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <button v-for="d in domains" :key="d.key" type="button" :aria-pressed="form.domains.includes(d.key)" @click="toggle('domains', d.key)"
              class="flex min-h-12 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13px] font-semibold transition-colors"
              :class="form.domains.includes(d.key) ? 'border-[#1B3A5C] bg-[#EEF2F7] text-[#1B3A5C]' : 'border-[#E4E6EA] text-[#333] hover:border-[#C5CAD3]'">
              <span class="grid size-7 shrink-0 place-items-center rounded-lg text-[12px] text-white" :style="{ background: d.color }"><i :class="d.icon"></i></span>{{ d.label }}
            </button>
          </div>
        </fieldset>

        <fieldset>
          <legend class="text-[14px] font-bold text-[#111]">程度：你目前在哪裡？<span v-if="!single" class="ml-1 text-[12px] font-normal text-[#666]">每個領域分開選</span></legend>
          <template v-if="single">
            <div class="mt-3 grid gap-2 sm:grid-cols-3">
              <button v-for="l in userLevels" :key="l.value" type="button" :aria-pressed="levelOf(single.key) === l.value" @click="setLevel(single.key, l.value)"
                class="rounded-xl border px-4 py-3 text-left transition-colors" :class="levelOf(single.key) === l.value ? 'border-[#1B3A5C] bg-[#EEF2F7]' : 'border-[#E4E6EA] hover:border-[#C5CAD3]'">
                <span class="block text-[13px] font-bold text-[#111]">{{ l.label }}</span>
                <span class="mt-0.5 block text-[12px] text-[#666]">{{ l.desc }}</span>
              </button>
            </div>
            <button v-if="single.key" type="button" class="mt-1 min-h-9 text-[13px] font-semibold text-[#3672B5] hover:underline" @click="test(single.key)">不確定？花 3 分鐘測測看</button>
          </template>
          <ul v-else class="mt-2 divide-y divide-[#F0F2F5]">
            <li v-for="d in chosenDomains" :key="d.key" class="flex items-center gap-3 py-2">
              <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 text-[13px] font-semibold">
                <span class="text-[#333]">{{ d.label }}</span>
                <button type="button" class="min-h-8 text-[#3672B5] hover:underline" :aria-label="`${d.label}程度測驗`" @click="test(d.key)">測測看</button>
              </div>
              <div role="radiogroup" :aria-label="`${d.label}的程度`" class="flex rounded-lg bg-[#F0F2F5] p-1">
                <button v-for="l in userLevels" :key="l.value" type="button" role="radio" :aria-checked="levelOf(d.key) === l.value" :title="l.desc" @click="setLevel(d.key, l.value)"
                  class="min-h-8 rounded-md px-3 text-[13px] font-medium transition-all" :class="levelOf(d.key) === l.value ? 'bg-white text-[#1B3A5C] shadow-sm' : 'text-[#555] hover:text-[#111]'">{{ l.label }}</button>
              </div>
            </li>
          </ul>
        </fieldset>

        <fieldset v-if="chosenDomains.length">
          <legend class="text-[14px] font-bold text-[#111]">缺口：最想加強哪些能力？<span class="ml-1 text-[12px] font-normal text-[#666]">可複選，不選就看整個領域</span></legend>
          <div v-for="d in chosenDomains" :key="d.key" class="mt-3">
            <p v-if="chosenDomains.length > 1" class="mb-2 text-[12px] font-semibold text-[#666]">{{ d.label }}</p>
            <div class="flex flex-wrap gap-2">
              <button v-for="s in pathSkills[d.key].dimensions" :key="s.key" type="button" :aria-pressed="form.skills.includes(`${d.key}.${s.key}`)"
                :class="chip(form.skills.includes(`${d.key}.${s.key}`))" @click="toggle('skills', `${d.key}.${s.key}`)">{{ s.label }}</button>
            </div>
          </div>
        </fieldset>

        <fieldset v-if="form.interests.length">
          <legend class="text-[14px] font-bold text-[#111]">想用的技術</legend>
          <div class="mt-3 flex flex-wrap gap-2">
            <button v-for="t in form.interests" :key="t.label" type="button" :aria-label="`移除 ${t.label}`" :class="chip(true)" @click="form.interests = form.interests.filter((x) => x !== t)">
              {{ t.label }}<i class="fa-solid fa-xmark ml-2 text-[11px]"></i>
            </button>
          </div>
        </fieldset>

        <fieldset>
          <legend class="text-[14px] font-bold text-[#111]">時間：每週能上課幾小時？</legend>
          <div class="mt-3 flex flex-wrap gap-2">
            <button v-for="h in hourOptions" :key="h" type="button" :aria-pressed="form.hours === h" :class="chip(form.hours === h)" @click="form.hours = form.hours === h ? null : h">{{ h }} 小時</button>
          </div>
        </fieldset>
      </div>

      <div class="flex flex-wrap items-center gap-3 border-t border-[#E5E7EB] px-5 py-4 md:px-7">
        <button v-if="saved" type="button" class="min-h-10 text-[13px] font-medium text-[#666] underline-offset-2 hover:text-[#C0392B] hover:underline" @click="clearPrefs">清除條件</button>
        <span class="ml-auto flex gap-3">
          <button type="button" class="btn btn-ghost" @click="closePrefs">取消</button>
          <button type="button" class="btn" :disabled="!ready" @click="apply">套用條件</button>
        </span>
      </div>
    </div>
  </div>
</template>
