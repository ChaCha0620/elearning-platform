<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import LevelTag from '../common/LevelTag.vue'
import { useCart } from '../../composables/useCart.js'
import { useDiagnosis } from '../../composables/useDiagnosis.js'
import { useFit } from '../../composables/useFit.js'
import { useToast } from '../../composables/useToast.js'
import { courses, levels } from '../../data/courses.js'
import { getDomain } from '../../data/domains.js'
import { useProfileStore } from '../../stores/profile.js'
import { inOrder, levelIn, suggestModules, userLevels, weeksFor } from '../../utils/fit.js'
import { money } from '../../utils/format.js'
import { calculateTotals, nextTier, tierOf } from '../../utils/pricing.js'

const props = defineProps({ career: { type: Object, required: true } })
const emit = defineEmits(['back', 'restart', 'close'])

const router = useRouter()
const profile = useProfileStore()
const { addToCart, isInCart, isOwned } = useCart()
const { user, fit, prereqs } = useFit()
const { openLevelTest } = useDiagnosis()
const { toast } = useToast()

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
const stepIcons = { 基礎: 'fa-solid fa-seedling', 進階: 'fa-solid fa-layer-group', 實戰: 'fa-solid fa-screwdriver-wrench' }
const plan = computed(() => mine.value.filter((c) => c.on))
const totalHours = computed(() => plan.value.reduce((s, c) => s + c.hours, 0))
const totalWeeks = computed(() => weeksFor(totalHours.value, hours.value))

/* ── 價格 ── */
const totals = computed(() => calculateTotals(plan.value.map((c) => c.priceValue)))
const tier = computed(() => tierOf(plan.value.length))
const next = computed(() => nextTier(plan.value.length))
const waiting = computed(() => plan.value.filter((c) => !isInCart(c.id)))

function addAll() {
  waiting.value.forEach((c) => addToCart(c.id))
  toast('整組課程已加入購物車', { action: '去結帳', onAction: () => router.push({ name: 'checkout' }) })
}

const grown = ref(false)
onMounted(() => setTimeout(() => { grown.value = true }, 400))
</script>

<template>
  <div>
    <!-- 天賦與適合的方向 -->
    <section class="anim-1 rounded-2xl border border-[#E4E6EA] bg-white p-6 md:p-8">
      <div class="flex items-start gap-4 md:gap-6">
        <div class="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#1B3A5C] to-[#3672B5] md:size-16"><i :class="career.icon" class="text-[24px] text-white"></i></div>
        <div class="min-w-0">
          <span class="inline-flex items-center rounded-full bg-[#EDF2F7] px-3 py-1 text-[12px] font-bold tracking-[1px] text-[#1B3A5C]">{{ career.personality.badge }}</span>
          <h2 class="mt-2 text-[24px] font-black leading-[32px] tracking-[-0.5px] text-[#111] md:text-[28px] md:leading-[36px]">{{ career.personality.title }}</h2>
          <p class="mt-1 text-[14px] text-[#6E6E6E]" lang="en">{{ career.personality.titleEn }}</p>
          <p class="mt-2 text-[13px] font-semibold text-[#1B3A5C]">{{ career.tag ? `${career.tag} · ` : '' }}{{ career.title }} · 適配度 {{ career.match }}%</p>
        </div>
      </div>

      <div class="mt-6 border-t border-[#F0F2F5] pt-6">
        <h3 class="text-[15px] font-bold text-[#111]"><i class="fa-solid fa-brain mr-2 text-[#3672B5]"></i>性向深度分析</h3>
        <ul v-if="career.reasons.length" class="mt-3 flex flex-wrap gap-2">
          <li v-for="reason in career.reasons" :key="reason" class="rounded-full bg-[#EDF2F7] px-3 py-1 text-[12px] font-medium text-[#1B3A5C]">{{ reason }}</li>
        </ul>
        <p class="mt-3 text-[14px] leading-[24px] text-[#555]">{{ career.personality.analysis }}</p>
      </div>

      <div class="mt-6 border-t border-[#F0F2F5] pt-6">
        <h3 class="text-[15px] font-bold text-[#111]"><i class="fa-solid fa-route mr-2 text-[#3672B5]"></i>建議發展方向</h3>
        <p class="mt-3 rounded-xl bg-[#F8F9FA] px-5 py-4 text-[14px] font-medium leading-[24px] text-[#444]">{{ career.personality.direction }}</p>
      </div>

      <div class="mt-6 border-t border-[#F0F2F5] pt-6">
        <h3 class="mb-4 text-[15px] font-bold text-[#111]"><i class="fa-solid fa-chart-bar mr-2 text-[#3672B5]"></i>能力指標</h3>
        <div class="grid gap-3 sm:grid-cols-2 sm:gap-4">
          <div v-for="(score, i) in career.scores" :key="score.label" class="flex items-center gap-3 rounded-xl bg-[#F8F9FA] px-4 py-3">
            <div class="grid size-9 shrink-0 place-items-center rounded-lg bg-[#EDF2F7]"><i :class="score.icon" class="text-[14px] text-[#1B3A5C]"></i></div>
            <div class="flex-1">
              <div class="flex items-center justify-between">
                <span class="text-[12px] font-medium text-[#666]">{{ score.label }}</span>
                <span class="text-[14px] font-black text-[#1B3A5C]">{{ score.value }}</span>
              </div>
              <div class="mt-1.5 h-[4px] w-full rounded-full bg-[#E4E6EA]">
                <div class="h-full rounded-full bg-gradient-to-r from-[#1B3A5C] to-[#3672B5] transition-all duration-1000 ease-out" :style="{ width: grown ? score.value + '%' : '0%', transitionDelay: i * 150 + 'ms' }"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 學習路徑：跟著下面的組合一起變 -->
    <section class="anim-2 mt-8">
      <div class="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1">
        <i class="fa-solid fa-map text-[16px] text-[#1B3A5C]"></i>
        <h3 class="text-[17px] font-extrabold tracking-[-0.3px] text-[#111]">學習路徑規劃</h3>
        <span v-if="plan.length" class="text-[13px] text-[#666]">· 每週 {{ hours }} 小時，預計 {{ totalWeeks }} 週完成</span>
      </div>
      <div class="relative rounded-2xl border border-[#E4E6EA] bg-white p-5 md:p-6">
        <p v-if="!plan.length" class="py-6 text-center text-[14px] text-[#666]">還沒有選課。在下面勾選，這裡就會排出順序與時間。</p>
        <ol v-else>
          <li v-for="(c, i) in plan" :key="c.id" class="relative flex items-start gap-4 pb-6 md:gap-5">
            <span class="absolute bottom-0 left-4 top-[34px] w-0.5 bg-gradient-to-b from-[#1B3A5C]/50 to-[#E4E6EA]"></span>
            <span class="relative z-10 grid size-[34px] shrink-0 place-items-center rounded-full border-2" :class="i === 0 ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white' : 'border-[#D5DBE3] bg-white text-[#1B3A5C]'"><i :class="stepIcons[c.level]" class="text-[13px]"></i></span>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-[11px] font-bold tracking-[1px] text-[#6E6E6E]">STEP {{ i + 1 }}</span>
                <span class="rounded-full bg-[#EDF2F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B3A5C]">約 {{ weeksFor(c.hours, hours) }} 週</span>
              </div>
              <p class="mt-1 text-[15px] font-bold text-[#111]">{{ c.title }}</p>
              <p class="mt-1 text-[13px] leading-[20px] text-[#666]">學完能{{ c.outcomes[0] }}</p>
            </div>
          </li>
          <li class="relative flex items-start gap-4 md:gap-5">
            <span class="relative z-10 grid size-[34px] shrink-0 place-items-center rounded-full border-2 border-[#D5DBE3] bg-white text-[#B45309]"><i class="fa-solid fa-trophy text-[13px]"></i></span>
            <div class="min-w-0 flex-1">
              <p class="mt-1.5 text-[15px] font-bold text-[#111]">累積 {{ plan.length }} 件作品</p>
              <p class="mt-1 text-[13px] leading-[20px] text-[#666]">{{ plan.map((c) => c.work).join('、') }}</p>
            </div>
          </li>
        </ol>
      </div>
    </section>

    <!-- 課程組合包：每一門都能取消或加選 -->
    <section class="anim-3 mt-8">
      <div class="mb-4 flex flex-wrap items-center gap-3">
        <i class="fa-solid fa-graduation-cap text-[16px] text-[#1B3A5C]"></i>
        <h3 class="text-[17px] font-extrabold tracking-[-0.3px] text-[#111]">推薦課程組合包</h3>
        <span v-if="tier" class="rounded-full bg-[#C2410C] px-3 py-1 text-[12px] font-bold text-white">省 {{ tier.rate * 100 }}%</span>
      </div>

      <div class="overflow-hidden rounded-2xl border border-[#E4E6EA] bg-white">
        <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 bg-gradient-to-r from-[#1B3A5C] to-[#3672B5] px-5 py-4 md:px-6">
          <div>
            <h4 class="text-[16px] font-bold text-white">{{ career.title }}組合包</h4>
            <p class="mt-0.5 text-[13px] text-white/90">已經會的就取消，想多學的往下加選</p>
          </div>
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
            <button type="button" class="min-h-9 text-[13px] font-semibold text-white underline underline-offset-4 hover:no-underline" @click="openLevelTest(career.key)">不確定程度？測測看</button>
            <div role="radiogroup" aria-label="你現在的程度" class="flex rounded-lg bg-white/15 p-1">
              <button v-for="l in userLevels" :key="l.value" type="button" role="radio" :aria-checked="level === l.value" :title="l.desc" @click="profile.updatePrefs({ levels: { [career.key]: l.value } })"
                class="min-h-9 rounded-md px-3.5 text-[13px] font-semibold transition-all" :class="level === l.value ? 'bg-white text-[#1B3A5C] shadow-sm' : 'text-white hover:bg-white/10'">{{ l.label }}</button>
            </div>
          </div>
        </div>

        <p v-if="!mine.length" class="px-6 py-8 text-center text-[14px] text-[#666]">這個程度適合你的課都已經擁有了，可以往下加選其他模組。</p>
        <ul class="divide-y divide-[#F0F2F5]">
          <li v-for="c in mine" :key="c.id" class="px-4 py-4 transition-colors duration-150 hover:bg-[#FAFBFC] md:px-6">
            <div class="flex items-center gap-3 md:gap-4">
              <button type="button" role="checkbox" :aria-checked="c.on" :aria-label="c.title" @click="toggle(c.id)"
                class="relative grid size-6 shrink-0 place-items-center rounded-md border-2 text-[12px] transition-colors after:absolute after:-inset-2.5 after:content-['']"
                :class="c.on ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white' : 'border-[#AEB6C1] bg-white text-transparent hover:border-[#1B3A5C]'"><i class="fa-solid fa-check"></i></button>
              <img :src="c.image" alt="" width="60" height="60" class="size-[60px] shrink-0 rounded-lg bg-[#F0F2F5] object-cover transition-opacity max-sm:hidden" :class="!c.on && 'opacity-50'" />
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <LevelTag :level="c.level" />
                  <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="text-[14px] font-bold text-[#111] hover:text-[#2D5F97] hover:underline">{{ c.title }}</router-link>
                </div>
                <p class="mt-1 text-[12px] leading-[18px] text-[#666]">{{ c.hours }} 小時 · {{ c.instructor }}<template v-if="c.fit"> · <b class="font-semibold" :style="{ color: c.fit.verdict.color }">適配度 {{ c.fit.percent }}%</b></template></p>
              </div>
              <p class="shrink-0 text-right text-[14px] font-bold" :class="c.on ? 'text-[#1B3A5C]' : 'text-[#6E6E6E]'">{{ c.price }}</p>
            </div>
            <p v-if="c.on && missingOf(c).length" class="mt-2 flex flex-wrap items-center gap-x-3 text-[12px] text-[#7A5008] sm:pl-[100px]">
              ! 建議先學「{{ missingOf(c).map((m) => m.title).join('」「') }}」
              <button type="button" class="min-h-8 font-bold underline underline-offset-2" @click="missingOf(c).forEach((m) => toggle(m.id))">一起選</button>
            </p>
          </li>
        </ul>

        <!-- 加選 -->
        <div v-if="otherCount" class="border-t border-[#E4E6EA]">
          <button type="button" :aria-expanded="showOthers" class="flex min-h-12 w-full items-center justify-center gap-2 px-6 text-[13px] font-semibold text-[#3672B5] transition-colors hover:bg-[#F8FAFC]" @click="showOthers = !showOthers">
            {{ showOthers ? '收合' : `加選其他 ${otherCount} 門模組` }} <i class="fa-solid text-[11px]" :class="showOthers ? 'fa-chevron-up' : 'fa-chevron-down'"></i>
          </button>
          <div v-if="showOthers" class="grid gap-5 border-t border-[#F0F2F5] bg-[#FAFBFC] px-4 py-5 md:grid-cols-3 md:px-6">
            <div v-for="l in others" :key="l.name">
              <p class="mb-2 border-b-2 pb-1 text-[12px] font-bold" :style="{ color: l.color, borderColor: l.color + '55' }">{{ l.name }}</p>
              <ul class="space-y-2">
                <li v-for="c in l.list" :key="c.id">
                  <button type="button" class="flex w-full items-start gap-2 rounded-lg border border-[#E4E6EA] bg-white p-2.5 text-left transition-colors hover:border-[#1B3A5C]" @click="toggle(c.id)">
                    <i class="fa-solid fa-plus mt-1 text-[11px] text-[#3672B5]"></i>
                    <span class="min-w-0"><span class="block text-[13px] font-semibold leading-[18px] text-[#222]">{{ c.title }}</span><span class="mt-0.5 block text-[11px] text-[#666]">{{ c.hours }} 小時 · {{ c.price }}<template v-if="c.fit"> · 適配度 {{ c.fit.percent }}%</template></span></span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <!-- 金額 -->
        <div class="border-t border-[#E4E6EA] bg-[#F8F9FA] px-5 py-5 md:px-6">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div v-if="tier" class="flex items-center gap-3">
                <span class="text-[14px] text-[#6E6E6E] line-through">{{ money(totals.subtotal) }}</span>
                <span class="rounded-full bg-[#FFF1E8] px-2.5 py-0.5 text-[12px] font-bold text-[#B23C00]">-{{ tier.rate * 100 }}%</span>
              </div>
              <p class="mt-1 text-[24px] font-black text-[#1B3A5C]">{{ money(totals.total) }}</p>
              <p class="mt-1 text-[12px] text-[#666]">{{ plan.length }} 門共 {{ totalHours }} 小時<template v-if="next">，再選 {{ next.count - plan.length }} 門全部打 {{ next.label }}</template></p>
            </div>
            <div class="flex flex-wrap items-center gap-3 max-sm:w-full">
              <span v-if="plan.length && !waiting.length" class="flex min-h-12 items-center gap-2 rounded-xl bg-[#D4EFE1] px-5 text-[14px] font-bold text-[#1A5C3A]"><i class="fa-solid fa-check"></i> 已加入購物車</span>
              <button v-else type="button" :disabled="!plan.length" @click="addAll"
                class="flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-[14px] font-bold transition-all duration-300 max-sm:w-full"
                :class="plan.length ? 'bg-[#1B3A5C] text-white hover:-translate-y-0.5 hover:bg-[#14304d] hover:shadow-lg active:scale-95' : 'cursor-not-allowed bg-[#E4E6EA] text-[#6E6E6E]'">
                <i class="fa-solid fa-cart-plus"></i> {{ plan.length ? '整組加入購物車' : '先勾選至少一門' }}
              </button>
              <router-link v-if="plan.length && !waiting.length" :to="{ name: 'checkout' }" class="flex min-h-12 items-center rounded-xl bg-[#1B3A5C] px-6 text-[14px] font-bold text-white transition-all hover:bg-[#14304d]">去結帳 →</router-link>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="anim-4 mt-8 flex flex-wrap items-center justify-center gap-3 pb-4">
      <router-link :to="{ name: 'search', query: { domain: domain.name } }" class="result-btn bg-[#3672B5] font-semibold text-white hover:bg-[#2d5f97]">看完整的模組地圖 <i class="fa-solid fa-map-location-dot text-[13px]"></i></router-link>
      <button type="button" class="result-btn border border-[#D9DDE4] bg-white text-[#555] hover:shadow-sm" @click="emit('back')"><i class="fa-solid fa-chevron-left text-[12px]"></i> 返回方向選擇</button>
      <button type="button" class="result-btn border border-[#D9DDE4] bg-white text-[#555] hover:shadow-sm" @click="emit('restart')"><i class="fa-solid fa-arrow-rotate-left text-[12px]"></i> 重新測驗</button>
      <button type="button" class="result-btn bg-[#1B3A5C] font-semibold text-white hover:bg-[#14304d] hover:shadow-md" @click="emit('close')">回到首頁 <i class="fa-solid fa-chevron-right text-[12px]"></i></button>
    </div>
  </div>
</template>

<style scoped>
@reference "tailwindcss";
.result-btn { @apply inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-[14px] font-medium transition-all duration-200 max-sm:w-full; }
@keyframes fadeSlideUp { from { opacity: 0; transform: translateY(30px); } }
.anim-1 { animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.1s both; }
.anim-2 { animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.25s both; }
.anim-3 { animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.4s both; }
.anim-4 { animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.55s both; }
</style>
