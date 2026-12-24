<script setup>
import { computed } from 'vue'
import ModulePlan from './ModulePlan.vue'
import { useCart } from '../../composables/useCart.js'
import { useFit } from '../../composables/useFit.js'
import { usePrefsDialog } from '../../composables/usePrefsDialog.js'
import { useToast } from '../../composables/useToast.js'
import { getDomain } from '../../data/domains.js'
import { useProfileStore } from '../../stores/profile.js'
import { inOrder, levelIn, missingPrereqs, suggestModules, userLevels, weeksFor } from '../../utils/fit.js'
import { money } from '../../utils/format.js'
import { nextTier, tierOf } from '../../utils/pricing.js'

/** 我的學習組合：購物車裡的模組排成學習順序，補上缺的先修與折扣；還沒選時給一組起點 */
const props = defineProps({ domain: { type: Object, required: true } })
const { cartCourses, cartCount, totals, addToCart, removeFromCart } = useCart()
const { user } = useFit()
const { openPrefs } = usePrefsDialog()
const { toast } = useToast()
const profile = useProfileStore()

const hours = computed(() => profile.prefs?.hours || profile.weeklyGoal)
const inThisDomain = computed(() => profile.prefs?.domains?.includes(props.domain.key))
const level = computed(() => (inThisDomain.value ? levelIn(profile.prefs, props.domain.key) : null))

const suggested = computed(() => (level.value == null ? [] : suggestModules(user.value, { domain: props.domain.key, count: 3 })))

function setLevel(value) {
  const keep = inThisDomain.value ? {} : { domains: [props.domain.key], skills: [], interests: [], hints: [] }
  profile.updatePrefs({ ...keep, levels: { [props.domain.key]: value }, source: 'manual' })
}

function addSuggested() {
  suggested.value.forEach((c) => addToCart(c.id))
  toast('已加入建議的起點，接著可以自己增減')
}

const combo = computed(() => inOrder(cartCourses.value))
const totalHours = computed(() => combo.value.reduce((s, c) => s + c.hours, 0))
const missing = computed(() => {
  const chosen = new Set(combo.value.map((c) => c.id))
  const found = new Map()
  combo.value.forEach((course) => missingPrereqs(course, user.value).forEach((m) => { if (!chosen.has(m.id) && !found.has(m.id)) found.set(m.id, { need: m, by: course }) }))
  return [...found.values()]
})
const tier = computed(() => tierOf(cartCount.value))
const next = computed(() => nextTier(cartCount.value))

const domainText = computed(() => [...new Set(combo.value.map((c) => getDomain(c.category).label))].join('、'))
</script>

<template>
  <section aria-labelledby="combo-title" class="rounded-xl border border-[#E4E6EA] bg-white p-5 md:p-7">
    <div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div>
        <h2 id="combo-title" class="text-lg font-bold text-[#111]">我的學習組合</h2>
        <p class="mt-1 text-[13px] text-[#666]">
          <template v-if="combo.length">{{ domainText }}・{{ combo.length }} 門共 {{ totalHours }} 小時，每週 {{ hours }} 小時約 {{ weeksFor(totalHours, hours) }} 週</template>
          <template v-else>從一門開始就好。在下面的模組地圖勾選，或先用建議的起點再增減</template>
        </p>
      </div>
      <div>
        <p id="level-label" class="mb-1.5 text-[12px] font-semibold text-[#555]">你在{{ domain.label }}的程度</p>
        <div role="radiogroup" aria-labelledby="level-label" class="flex rounded-lg bg-[#F0F2F5] p-1">
          <button v-for="l in userLevels" :key="l.value" type="button" role="radio" :aria-checked="level === l.value" :title="l.desc" @click="setLevel(l.value)"
            class="min-h-8 rounded-md px-4 text-[13px] font-medium transition-all" :class="level === l.value ? 'bg-white text-[#1B3A5C] shadow-sm' : 'text-[#555] hover:text-[#111]'">{{ l.label }}</button>
        </div>
      </div>
    </div>

    <!-- 已經選了：排好順序、提醒先修、即時算折扣 -->
    <template v-if="combo.length">
      <ModulePlan class="mt-5" :courses="combo" :hours="hours" :color="domain.ink || domain.color" @remove="removeFromCart($event.id)" />

      <div v-if="missing.length" class="mt-4 rounded-xl border border-[#F5D87A] bg-[#FFF9EC] p-4">
        <p class="text-[13px] font-bold text-[#7A5008]">這個組合還缺先修</p>
        <ul class="mt-2 space-y-2">
          <li v-for="m in missing" :key="m.need.id" class="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-[#333]">
            <span class="min-w-0 flex-1 basis-[240px]">上「{{ m.by.title }}」前，建議先學「<router-link :to="{ name: 'courseDetail', params: { id: m.need.id } }" class="font-semibold underline underline-offset-2">{{ m.need.title }}</router-link>」</span>
            <span class="flex gap-2">
              <button type="button" class="min-h-9 rounded-lg bg-[#1B3A5C] px-3 text-[12px] font-semibold text-white hover:bg-[#17314d]" @click="addToCart(m.need.id)">一起加入</button>
              <button type="button" class="min-h-9 rounded-lg border border-[#D9C48A] bg-white px-3 text-[12px] font-semibold text-[#7A5008] hover:bg-[#FFFDF6]" @click="profile.toggleKnown(m.need.id)">我會了</button>
            </span>
          </li>
        </ul>
      </div>

      <div class="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-[#F0F2F5] pt-5">
        <div>
          <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span class="text-[34px] font-black leading-none tracking-[-1px] text-[#111]">{{ money(totals.total) }}</span>
            <span v-if="totals.bundleDiscount" class="text-[14px] text-[#6E6E6E] line-through">{{ money(totals.subtotal) }}</span>
            <span v-if="tier" class="rounded bg-[#FFF1E8] px-2 py-1 text-[12px] font-bold leading-none text-[#B23C00]">組合優惠 {{ tier.label }}</span>
          </div>
          <p class="mt-2 text-[12px] text-[#666]">{{ next ? `再選 ${next.count - cartCount} 門，全部打 ${next.label}；跨領域也算` : '已經是最高的組合優惠' }}</p>
        </div>
        <router-link :to="{ name: 'checkout' }" class="inline-flex min-h-12 items-center justify-center rounded-lg bg-[#1B3A5C] px-8 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#17314d] hover:shadow-lg max-sm:w-full">前往結帳 →</router-link>
      </div>
    </template>

    <!-- 還沒選：依程度給一組起點 -->
    <div v-else class="mt-5 rounded-xl border border-dashed border-[#C5CAD3] bg-[#FAFBFC] p-4 md:p-5">
      <template v-if="suggested.length">
        <p class="mb-4 text-[13px] font-semibold text-[#333]">依你的條件，建議從這 {{ suggested.length }} 門開始</p>
        <ModulePlan :courses="suggested" :hours="hours" :removable="false" :color="domain.ink || domain.color" />
        <div class="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" class="min-h-11 rounded-lg bg-[#1B3A5C] px-6 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#17314d] hover:shadow-lg" @click="addSuggested">加入這 {{ suggested.length }} 門</button>
          <button type="button" class="min-h-11 rounded-lg border border-[#D9DDE4] bg-white px-5 text-sm font-semibold text-[#444] hover:bg-[#F3F4F6]" @click="openPrefs({ domain: domain.key })">再說清楚一點</button>
        </div>
      </template>
      <p v-else-if="level != null" class="text-[13px] text-[#555]">這個領域適合你的課都已經擁有了，可以直接從地圖挑其他程度的模組。</p>
      <p v-else class="text-[13px] leading-[21px] text-[#555]">先選右上角的程度，會標出每門課的適配度，並建議一組起點。也可以跳過，直接從地圖挑。</p>
    </div>
  </section>
</template>
