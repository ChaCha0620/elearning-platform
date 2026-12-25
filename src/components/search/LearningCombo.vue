<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import ModulePlan from './ModulePlan.vue'
import { useBottomBar } from '../../composables/useBottomBar.js'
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

/* 這裡的結帳鈕看得到時，底部的購物列就不用出現 */
const { checkoutInView } = useBottomBar()
const checkoutRow = ref(null)
const observer = new IntersectionObserver(([entry]) => { checkoutInView.value = entry.isIntersecting }, { rootMargin: '-96px 0px -40px' })
watch(checkoutRow, (row) => {
  observer.disconnect()
  checkoutInView.value = false
  if (row) observer.observe(row)
}, { flush: 'post' })
onBeforeUnmount(() => {
  observer.disconnect()
  checkoutInView.value = false
})

const domainText = computed(() => [...new Set(combo.value.map((c) => getDomain(c.category).label))].join('、'))
</script>

<template>
  <section aria-labelledby="combo-title" class="panel">
    <div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div class="min-w-0 flex-1 basis-[320px]">
        <h2 id="combo-title" class="text-[24px] text-ink">我的學習組合</h2>
        <p class="mt-1 text-[15px] leading-[1.6] text-body">
          <template v-if="combo.length">{{ domainText }}・{{ combo.length }} 門共 {{ totalHours }} 小時，每週 {{ hours }} 小時約 {{ weeksFor(totalHours, hours) }} 週</template>
          <template v-else>從一門開始就好。在下面的模組地圖勾選，或先用建議的起點再增減</template>
        </p>
      </div>
      <div>
        <p id="level-label" class="mb-2 text-[14px] text-body">你在「{{ domain.label }}」的程度</p>
        <div role="radiogroup" aria-labelledby="level-label" class="flex rounded-2xl bg-sunken p-1">
          <button v-for="l in userLevels" :key="l.value" type="button" role="radio" :aria-checked="level === l.value" :title="l.desc" @click="setLevel(l.value)"
            class="min-h-10 rounded-xl px-4 font-display text-[15px] transition-all duration-200" :class="level === l.value ? 'bg-white text-ink shadow-sm' : 'text-body hover:text-ink'">{{ l.label }}</button>
        </div>
      </div>
    </div>

    <!-- 已經選了：排好順序、提醒先修、即時算折扣 -->
    <template v-if="combo.length">
      <div class="mt-6 rounded-[22px] p-3 md:p-5" :style="{ background: domain.theme.soft }"><ModulePlan :courses="combo" :hours="hours" :color="domain.color" @remove="removeFromCart($event.id)" /></div>

      <div v-if="missing.length" class="mt-4 rounded-[20px] bg-warn-soft p-5">
        <p class="flex items-center gap-2 font-display text-[16px] text-warn"><AppIcon name="warning-circle-fill" class="text-[20px]" />這個組合還缺先修</p>
        <ul class="mt-3 grid gap-3">
          <li v-for="m in missing" :key="m.need.id" class="flex flex-wrap items-center gap-x-3 gap-y-2 text-[15px] text-ink">
            <span class="min-w-0 flex-1 basis-[240px]">上「{{ m.by.title }}」前，建議先學「<router-link :to="{ name: 'courseDetail', params: { id: m.need.id } }" class="font-semibold underline underline-offset-4">{{ m.need.title }}</router-link>」</span>
            <span class="flex gap-2">
              <button type="button" class="btn btn-sm" @click="addToCart(m.need.id)">一起加入</button>
              <button type="button" class="btn btn-light btn-sm" @click="profile.toggleKnown(m.need.id)">我會了</button>
            </span>
          </li>
        </ul>
      </div>

      <div ref="checkoutRow" class="mt-6 flex flex-wrap items-end justify-between gap-4 border-t-2 border-dotted border-line-strong pt-6">
        <div>
          <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span class="font-display text-[38px] leading-none text-ink">{{ money(totals.total) }}</span>
            <span v-if="totals.bundleDiscount" class="text-[16px] text-mute line-through">{{ money(totals.subtotal) }}</span>
            <span v-if="tier" class="rounded-full bg-sun px-3 py-1.5 font-display text-[14px] leading-none text-ink">組合優惠 {{ tier.label }}</span>
          </div>
          <p class="mt-2.5 text-[14px] text-body">{{ next ? `再選 ${next.count - cartCount} 門，全部打 ${next.label}；跨領域也算` : '已經是最高的組合優惠' }}</p>
        </div>
        <router-link :to="{ name: 'checkout' }" class="btn btn-primary btn-lg max-sm:w-full">前往結帳<AppIcon name="arrow-right" /></router-link>
      </div>
    </template>

    <!-- 還沒選：依程度給一組起點 -->
    <div v-else class="mt-6 rounded-[22px] p-4 md:p-6" :style="{ background: domain.theme.soft }">
      <template v-if="suggested.length">
        <p class="mb-4 font-display text-[16px] text-ink">依你的條件，建議從這 {{ suggested.length }} 門開始</p>
        <ModulePlan :courses="suggested" :hours="hours" :removable="false" :color="domain.color" />
        <div class="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" class="btn btn-primary" @click="addSuggested"><AppIcon name="plus" />加入這 {{ suggested.length }} 門</button>
          <button type="button" class="btn btn-light" @click="openPrefs({ domain: domain.key })">再說清楚一點</button>
        </div>
      </template>
      <p v-else-if="level != null" class="text-[15px] text-body">這個領域適合你的課都已經擁有了，可以直接從地圖挑其他程度的模組。</p>
      <p v-else class="text-[15px] leading-[1.7] text-body">先選你的程度，會標出每門課的適配度，並建議一組起點。也可以跳過，直接從地圖挑。</p>
    </div>
  </section>
</template>
