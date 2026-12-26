<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import AiNote from '../common/AiNote.vue'
import AiWriting from '../common/AiWriting.vue'
import CountUp from '../common/CountUp.vue'
import CourseArt from '../common/CourseArt.vue'
import DomainIcon from '../common/DomainIcon.vue'
import FitRing from '../common/FitRing.vue'
import LevelDots from '../common/LevelDots.vue'
import { useAiText } from '../../composables/useAiText.js'
import { useCart } from '../../composables/useCart.js'
import { useDiagnosis } from '../../composables/useDiagnosis.js'
import { useFit } from '../../composables/useFit.js'
import { courses, levels } from '../../data/courses.js'
import { getDomain } from '../../data/domains.js'
import { useProfileStore } from '../../stores/profile.js'
import { careerPayload } from '../../utils/aiPayload.js'
import { inOrder, levelIn, suggestModules, userLevels, weeksFor } from '../../utils/fit.js'
import { focusOn } from '../../utils/focus.js'
import { keepUnits, money } from '../../utils/format.js'
import { calculateTotals, nextTier, tierOf } from '../../utils/pricing.js'

const props = defineProps({
  career: { type: Object, required: true },
  /* 測驗的作答，AI 說明原因時要用 */
  answers: { type: Object, required: true }
})
const emit = defineEmits(['back', 'restart', 'close'])

const profile = useProfileStore()
const { addToCart, isInCart, isOwned } = useCart()
const { user, fit, prereqs } = useFit()
const { openLevelTest } = useDiagnosis()

const domain = computed(() => getDomain(props.career.key))
const level = computed(() => levelIn(profile.prefs, props.career.key) ?? 0)
const hours = computed(() => profile.prefs?.hours || profile.weeklyGoal)

/* ── 組合：系統給起點，使用者決定要留哪些、加哪些 ── */
const suggested = ref([])
const selected = ref(new Set())
function suggest() {
  suggested.value = suggestModules(user.value, { domain: props.career.key, count: 3 }).map((c) => c.id)
  selected.value = new Set(suggested.value)
}
watch([() => props.career.key, level], suggest, { immediate: true })

/* 分數和路徑由規則決定；AI 把答案連起來說明原因，並寫下每一步的學習目標。沒開 AI 或沒寫成時就用規則的文字 */
const ai = useAiText('career', () => careerPayload({ answers: props.answers, key: props.career.key, level: level.value, hours: hours.value, courses: suggested.value }), { auto: true })
const words = computed(() => ai.text ?? props.career.personality)
const goalOf = (course) => ai.text?.steps.find((s) => s.id === course.id)?.goal ?? `學完能${course.outcomes[0]}`

const pool = computed(() => courses.filter((c) => c.category === domain.value.name && !isOwned(c.id)).map((c) => ({ ...c, fit: fit(c), on: selected.value.has(c.id) })))
const mine = computed(() => inOrder(pool.value.filter((c) => c.on || suggested.value.includes(c.id))))
const others = computed(() => levels.map((l) => ({
  ...l,
  list: pool.value.filter((c) => c.level === l.name && !mine.value.some((m) => m.id === c.id)).sort((a, b) => (b.fit?.percent || 0) - (a.fit?.percent || 0))
})).filter((l) => l.list.length))
const otherCount = computed(() => others.value.reduce((s, l) => s + l.list.length, 0))
const showOthers = ref(false)

function toggle(id) {
  const next = new Set(selected.value)
  if (!next.delete(id)) next.add(id)
  selected.value = next
}
/* 還沒具備、也沒有一起選的先修 */
const missingOf = (course) => prereqs(course).filter((p) => p.status === 'missing' && !selected.value.has(p.course.id)).map((p) => p.course)

/* ── 路徑：照學習順序排好，算出每一步要幾週 ── */
const stepIcons = { 基礎: 'plant-duotone', 進階: 'stack-duotone', 實戰: 'wrench-duotone' }
const plan = computed(() => mine.value.filter((c) => c.on))
const totalHours = computed(() => plan.value.reduce((s, c) => s + c.hours, 0))
const totalWeeks = computed(() => weeksFor(totalHours.value, hours.value))

/* ── 價格 ── */
const totals = computed(() => calculateTotals(plan.value.map((c) => c.priceValue)))
const tier = computed(() => tierOf(plan.value.length))
const next = computed(() => nextTier(plan.value.length))
const waiting = computed(() => plan.value.filter((c) => !isInCart(c.id)))

/* 按鈕會換成「已加入購物車・去結帳」，焦點接到去結帳 */
const buy = ref(null)
async function addAll() {
  waiting.value.forEach((c) => addToCart(c.id))
  await nextTick()
  focusOn(buy.value?.querySelector('a'))
}

const grown = ref(false)
onMounted(() => setTimeout(() => { grown.value = true }, 400))
</script>

<template>
  <div class="grid grid-cols-1 gap-10" :style="{ '--d': domain.color }">
    <!-- 天賦與適合的方向 -->
    <section class="overflow-hidden rounded-[32px] bg-white shadow-sm">
      <div class="relative overflow-hidden px-6 pb-7 pt-6 md:px-10 md:pb-10 md:pt-9" :style="{ background: domain.theme.light }">
        <div class="relative z-[1] md:max-w-[600px]">
          <p class="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[14px] font-semibold leading-none" :style="{ color: domain.theme.ink }"><AppIcon name="sparkle-fill" />天賦基因已解鎖</p>
          <h2 class="mt-4 text-[29px] leading-[1.3] text-ink md:text-[42px]">{{ career.personality.title }}</h2>
          <p class="mt-1 text-[15px] text-body" lang="en">{{ career.personality.titleEn }}</p>
          <p class="mt-3 font-display text-[17px] leading-[1.5] text-ink"><span v-if="career.tag" class="mr-3 inline-block">{{ career.tag }}</span><span class="inline-block">{{ career.title }}・適配度 {{ career.match }}%</span></p>
          <ul v-if="career.reasons.length" class="mt-4 grid gap-1.5 text-[15px] leading-[1.6] text-ink">
            <li v-for="reason in career.reasons" :key="reason" class="flex items-start gap-2"><span class="mt-[3px] grid size-[18px] shrink-0 place-items-center rounded-full bg-(--d) text-[11px] text-white"><AppIcon name="check" /></span>{{ reason }}</li>
          </ul>
        </div>
        <DomainIcon :domain="career.key" class="absolute -bottom-8 -right-6 size-[330px] max-md:-right-14 max-md:-top-8 max-md:size-[150px]" />
      </div>

      <div class="grid gap-x-12 gap-y-8 px-6 py-7 md:px-10 md:py-10 lg:grid-cols-2">
        <div class="text-[16px] leading-[1.8] text-body">
          <h3 class="text-[20px] leading-[1.4] text-ink">性向深度分析</h3>
          <AiWriting v-if="ai.status === 'writing'" class="mt-3" :message="['AI 正在把你的 8 個答案', '連起來看']" :lines="4" />
          <p v-else class="mt-2.5">{{ keepUnits(words.analysis) }}</p>
          <h3 class="mt-7 text-[20px] leading-[1.4] text-ink">建議發展方向</h3>
          <AiWriting v-if="ai.status === 'writing'" class="mt-4" :lines="4" />
          <p v-else class="mt-2.5">{{ keepUnits(words.direction) }}</p>
          <AiNote :ai="ai" basis="依你的 8 個答案與這一頁的計分" class="mt-4" />
        </div>
        <div>
          <h3 class="text-[20px] leading-[1.4] text-ink">能力指標</h3>
          <ul class="mt-4 grid gap-3">
            <li v-for="(score, i) in career.scores" :key="score.label" class="flex items-center gap-4 rounded-[20px] bg-page px-4 py-3.5">
              <AppIcon :name="score.icon" class="text-[32px] text-(--d)" />
              <div class="min-w-0 flex-1">
                <p class="flex items-baseline justify-between text-[15px] text-ink">{{ score.label }}<b class="font-display text-[20px] font-normal"><CountUp :value="score.value" /></b></p>
                <!-- 十個點，亮幾個就是幾成 -->
                <div class="mt-1.5 grid grid-cols-10 gap-1.5" aria-hidden="true"><span v-for="n in 10" :key="n" class="aspect-square max-h-3.5 w-full max-w-3.5 rounded-full transition-colors duration-300" :style="{ background: grown && score.value >= n * 10 - 5 ? 'var(--d)' : 'var(--color-track)', transitionDelay: i * 120 + n * 60 + 'ms' }"></span></div>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- 學習路徑：跟著下面的組合一起變 -->
    <section>
      <h3 class="text-[26px] leading-[1.35] text-ink">學習路徑規劃</h3>
      <p v-if="plan.length" class="mt-1 text-[16px] text-body">每週 {{ hours }} 小時，預計 {{ totalWeeks }} 週完成<span v-if="ai.text" class="text-mute max-md:block"><span class="max-md:hidden">・</span>每一步的目標由 AI 撰寫</span></p>
      <div class="mt-4 rounded-[28px] bg-white p-5 shadow-sm md:p-8">
        <p v-if="!plan.length" class="py-6 text-center text-[15px] text-mute">還沒有選課。在下面勾選，這裡就會排出順序與時間。</p>
        <TransitionGroup v-else name="list" tag="ol" class="path relative">
          <li v-for="(c, i) in plan" :key="c.id" class="stop">
            <span class="node" :class="!i && 'first'"><AppIcon :name="stepIcons[c.level]" /></span>
            <div class="min-w-0">
              <p class="text-[14px] text-mute">第 {{ i + 1 }} 步・約 {{ weeksFor(c.hours, hours) }} 週</p>
              <p class="mt-0.5 font-display text-[18px] leading-[1.4] text-ink">{{ c.title }}</p>
              <p class="mt-1 text-[14px] leading-[1.6] text-body">{{ keepUnits(goalOf(c)) }}</p>
            </div>
          </li>
          <li key="work" class="stop">
            <span class="node end"><AppIcon name="trophy-fill" /></span>
            <div class="min-w-0">
              <p class="text-[14px] text-mute">終點</p>
              <p class="mt-0.5 font-display text-[18px] leading-[1.4] text-ink">累積 {{ plan.length }} 件作品</p>
              <p class="mt-1 text-[14px] leading-[1.6] text-body">{{ plan.map((c) => c.work).join('、') }}</p>
            </div>
          </li>
        </TransitionGroup>
      </div>
    </section>

    <!-- 課程組合包：每一門都能取消或加選 -->
    <section>
      <div class="flex flex-wrap items-center gap-3">
        <h3 class="text-[26px] leading-[1.35] text-ink">推薦課程組合包</h3>
        <span v-if="tier" class="rounded-full bg-sun px-3.5 py-2 font-display text-[14px] leading-none text-ink">省 {{ tier.rate * 100 }}%</span>
      </div>

      <div class="mt-4 overflow-hidden rounded-[28px] bg-white shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 px-5 py-5 text-white md:px-8" :style="{ background: domain.theme.deep }">
          <div>
            <h4 class="font-display text-[20px]">{{ career.title }}組合包</h4>
            <p class="mt-0.5 text-[15px]">已經會的就取消，想多學的往下加選</p>
          </div>
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
            <button type="button" class="min-h-11 text-[15px] font-semibold underline underline-offset-4 hover:no-underline" @click="openLevelTest(career.key)">不確定程度？測測看</button>
            <div role="radiogroup" aria-label="你現在的程度" class="flex rounded-full bg-white/18 p-1">
              <button v-for="l in userLevels" :key="l.value" type="button" role="radio" :aria-checked="level === l.value" :title="l.desc" class="min-h-10 rounded-full px-4 font-display text-[15px] transition-all" :class="level === l.value ? 'bg-white text-ink' : 'text-white hover:bg-white/15'" @click="profile.updatePrefs({ levels: { [career.key]: l.value } })">{{ l.label }}</button>
            </div>
          </div>
        </div>

        <p v-if="!mine.length" class="px-6 py-10 text-center text-[15px] text-mute">這個程度適合你的課都已經擁有了，可以往下加選其他模組。</p>
        <TransitionGroup name="list" tag="ul" class="relative grid gap-1 p-2.5 md:p-4">
          <li v-for="c in mine" :key="c.id" class="rounded-[22px] p-2.5 transition-colors" :class="c.on ? 'bg-page' : 'hover:bg-page'">
            <div class="flex items-center gap-3 md:gap-5">
              <button type="button" role="checkbox" :aria-checked="c.on" :aria-label="c.title" class="relative ml-1 grid size-8 shrink-0 place-items-center rounded-full text-[16px] text-white transition-all duration-300 ease-(--ease-spring) after:absolute after:-inset-2 after:content-['']" :class="c.on ? 'scale-110 bg-(--d)' : 'ring-[3px] ring-inset ring-line-strong hover:ring-(--d)'" @click="toggle(c.id)"><AppIcon v-if="c.on" name="check" /></button>
              <CourseArt :course="c" kind="thumb" class="h-[68px] w-[108px] shrink-0 rounded-[16px] transition-opacity max-sm:h-14 max-sm:w-[72px]" :class="!c.on && 'opacity-60'" />
              <div class="min-w-0 flex-1">
                <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="font-display text-[17px] leading-[1.4] text-ink underline-offset-4 hover:underline">{{ c.title }}</router-link>
                <p class="mt-0.5 text-[14px] leading-[1.55] text-mute">{{ c.level }}・{{ c.hours }} 小時<span class="max-sm:hidden">・{{ c.instructor }}</span><span class="sm:hidden">・<b class="font-semibold text-ink">{{ c.price }}</b></span></p>
              </div>
              <FitRing v-if="c.fit" :percent="c.fit.percent" :size="46" class="max-sm:!hidden" />
              <p class="w-[88px] shrink-0 pr-2 text-right font-display text-[17px] max-sm:hidden" :class="c.on ? 'text-ink' : 'text-mute'">{{ c.price }}</p>
            </div>
            <p v-if="c.on && missingOf(c).length" class="mt-2 flex flex-wrap items-center gap-x-3 rounded-[14px] bg-warn-soft px-4 py-1.5 text-[14px] leading-[1.6] text-ink">
              建議先學「{{ missingOf(c).map((m) => m.title).join('」「') }}」
              <button type="button" class="min-h-9 font-semibold text-warn underline underline-offset-4" @click="missingOf(c).forEach((m) => toggle(m.id))">一起選</button>
            </p>
          </li>
        </TransitionGroup>

        <!-- 加選 -->
        <div v-if="otherCount" class="border-t border-line">
          <button type="button" :aria-expanded="showOthers" class="flex min-h-14 w-full items-center justify-center gap-2 px-6 font-display text-[16px] text-brand-deep transition-colors hover:bg-page" @click="showOthers = !showOthers">{{ showOthers ? '收合' : `加選其他 ${otherCount} 門模組` }}<AppIcon name="caret-down" class="text-[15px] transition-transform duration-300" :class="showOthers && 'rotate-180'" /></button>
          <div v-if="showOthers" class="grid gap-6 bg-page px-4 py-6 md:grid-cols-3 md:px-6">
            <div v-for="l in others" :key="l.name">
              <p class="mb-3 flex items-center gap-2 font-display text-[16px] text-ink"><LevelDots :level="l.name" class="text-(--d)" />{{ l.name }}</p>
              <ul class="grid gap-2">
                <li v-for="c in l.list" :key="c.id">
                  <button type="button" class="group flex w-full items-center gap-3 rounded-[18px] bg-white p-2 pr-3 text-left shadow-sm transition-shadow hover:shadow-md" @click="toggle(c.id)">
                    <CourseArt :course="c" kind="thumb" class="h-12 w-[68px] shrink-0 rounded-[12px]" />
                    <span class="min-w-0 flex-1"><span class="block text-[15px] font-semibold leading-[1.4] text-ink">{{ c.title }}</span><span class="mt-0.5 block text-[13px] text-mute">{{ c.hours }} 小時・{{ c.price }}<template v-if="c.fit">・適配 {{ c.fit.percent }}%</template></span></span>
                    <AppIcon name="plus" class="text-[17px] text-(--d) transition-transform duration-300 group-hover:rotate-90" />
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <!-- 金額 -->
        <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-5 border-t border-line px-5 py-6 md:px-8">
          <div>
            <p class="flex flex-wrap items-baseline gap-x-3"><span class="font-display text-[38px] leading-none text-ink">{{ money(totals.total) }}</span><span v-if="tier" class="text-[16px] text-mute line-through">{{ money(totals.subtotal) }}</span></p>
            <p class="mt-2.5 text-[15px] text-body">{{ plan.length }} 門共 {{ totalHours }} 小時<template v-if="next">，再選 {{ next.count - plan.length }} 門全部打 {{ next.label }}</template></p>
          </div>
          <div ref="buy" role="status" class="flex flex-wrap items-center gap-4 max-sm:w-full">
            <span v-if="plan.length && !waiting.length" class="flex min-h-11 items-center gap-2 text-[16px] font-semibold text-ok"><AppIcon name="check-circle-fill" class="text-[22px]" />已加入購物車</span>
            <button v-else type="button" :disabled="!plan.length" class="btn btn-lg max-sm:w-full" :class="plan.length && 'btn-primary'" @click="addAll"><AppIcon name="bag" />{{ plan.length ? '整組加入購物車' : '先勾選至少一門' }}</button>
            <router-link v-if="plan.length && !waiting.length" :to="{ name: 'checkout' }" class="btn btn-primary btn-lg max-sm:w-full">去結帳<AppIcon name="arrow-right" /></router-link>
          </div>
        </div>
      </div>
    </section>

    <div class="flex flex-wrap items-center justify-center gap-3 pb-6 max-sm:*:w-full">
      <router-link :to="{ name: 'search', query: { domain: domain.name } }" class="btn btn-light"><AppIcon name="map-trifold-duotone" class="text-[22px]" />看完整的模組地圖</router-link>
      <button type="button" class="btn btn-light" @click="emit('back')"><AppIcon name="arrow-left" />返回方向選擇</button>
      <button type="button" class="btn btn-light" @click="emit('restart')"><AppIcon name="arrow-counter-clockwise" />重新測驗</button>
      <button type="button" class="btn btn-light" @click="emit('close')"><AppIcon name="house-simple" />回到首頁</button>
    </div>
  </div>
</template>

<style scoped>
/* 一步一個點，點和點之間連起來；排不下就換行，手機改成直的 */
.path { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); row-gap: 32px; }
.stop { position: relative; padding-right: 22px; }
.stop::before { position: absolute; top: 23px; right: 0; left: 0; height: 6px; background: var(--d); content: ''; }
.stop:last-child::before { right: auto; width: 24px; }
.node { position: relative; display: grid; width: 52px; height: 52px; place-items: center; margin-bottom: 14px; border-radius: 99px; background: var(--d); box-shadow: 0 0 0 5px #fff; font-size: 24px; color: #fff; }
.node.end { background: var(--color-sun); color: var(--color-ink); }

@media (max-width: 767px) {
  .path { grid-template-columns: 1fr; row-gap: 0; }
  .stop { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 16px; padding: 0 0 26px; }
  .stop:last-child { padding-bottom: 0; }
  .stop::before { top: 0; right: auto; bottom: 0; left: 19px; width: 6px; height: auto; }
  .stop:last-child::before { bottom: auto; left: 19px; width: 6px; height: 24px; }
  .node { width: 44px; height: 44px; margin: 0; font-size: 21px; }
}
</style>
