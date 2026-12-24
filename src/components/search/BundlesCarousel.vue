<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useCart } from '../../composables/useCart.js'
import { useToast } from '../../composables/useToast.js'
import { bundles } from '../../data/bundles.js'
import { getCourse } from '../../data/courses.js'
import { getDomain } from '../../data/domains.js'
import { money } from '../../utils/format.js'
import { calculateTotals, tierOf } from '../../utils/pricing.js'

const props = defineProps({ interval: { type: Number, default: 7000 } })
const { addToCart, isInCart, isOwned } = useCart()
const { toast } = useToast()

const current = ref(0)
const direction = ref('next')
const bundle = computed(() => bundles[current.value])
/* 被拿掉的課程，切換搭配後仍記得 */
const removed = reactive(new Set())

const list = computed(() => bundle.value.courseIds.map((id) => ({ ...getCourse(id), owned: isOwned(id), inCart: isInCart(id), on: !removed.has(id) && !isOwned(id) })))
const picked = computed(() => list.value.filter((c) => c.on))
const waiting = computed(() => picked.value.filter((c) => !c.inCart))
const totals = computed(() => calculateTotals(picked.value.map((c) => c.priceValue)))
const tier = computed(() => tierOf(picked.value.length))

function toggle(c) {
  stop()
  if (removed.has(c.id)) removed.delete(c.id)
  else removed.add(c.id)
}

function add() {
  const count = waiting.value.length
  waiting.value.forEach((c) => addToCart(c.id))
  toast(`已加入 ${count} 門，還可以在購物車增減`)
}

/* 自動輪播；使用者動過、滑鼠停在上面或焦點在裡面時就停下來 */
let timer = null
let paused = false
function go(step) {
  direction.value = step > 0 ? 'next' : 'prev'
  current.value = (current.value + step + bundles.length) % bundles.length
}
function jump(i) {
  stop()
  if (i !== current.value) go(i - current.value)
}
function stop() {
  clearInterval(timer)
  timer = null
}
onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  timer = setInterval(() => { if (!paused) go(1) }, props.interval)
})
onBeforeUnmount(stop)
</script>

<template>
  <section aria-roledescription="carousel" aria-label="常見搭配" class="relative w-full" @mouseenter="paused = true" @mouseleave="paused = false" @focusin="paused = true" @focusout="paused = false">
    <div class="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h2 class="text-lg font-bold text-[#111]">常見搭配</h2>
      <p class="text-xs text-[#666]">還沒想好就從這裡開始，不需要的直接拿掉</p>
    </div>

    <div class="relative overflow-hidden rounded-2xl">
      <Transition :name="direction === 'next' ? 'hero-next' : 'hero-prev'" mode="out-in">
        <div :key="bundle.id" class="relative flex min-h-[380px] items-center overflow-hidden" :style="{ background: `linear-gradient(135deg, color-mix(in srgb, ${bundle.color} 48%, #0D2238) 0%, color-mix(in srgb, ${bundle.color} 78%, #0D2238) 100%)` }">
          <div class="pointer-events-none absolute inset-0 overflow-hidden">
            <div class="absolute -right-16 -top-16 size-[320px] rounded-full bg-white/[0.08]"></div>
            <div class="absolute -bottom-20 -left-10 size-[240px] rounded-full bg-white/[0.06]"></div>
            <div class="absolute right-[30%] top-[10%] size-[100px] rounded-full bg-white/[0.05]"></div>
          </div>

          <div class="relative z-10 flex w-full flex-col gap-7 px-6 pb-14 pt-8 md:flex-row md:items-center md:gap-10 md:px-16 md:py-12">
            <div class="flex flex-1 flex-col gap-4">
              <div class="flex items-center gap-3">
                <span class="grid size-11 place-items-center rounded-xl bg-white/20"><i :class="bundle.icon" class="text-lg text-white"></i></span>
                <div>
                  <span class="text-[11px] font-bold tracking-[1.5px] text-white/80">{{ getDomain(bundle.domain).label }}</span>
                  <p class="text-sm font-semibold text-white">{{ bundle.subtitle }}</p>
                </div>
              </div>
              <h3 class="text-[28px] font-black leading-[1.2] tracking-[-0.5px] text-white md:text-[32px]">{{ bundle.name }}</h3>
              <p class="max-w-[420px] text-[14px] leading-relaxed text-white/90">{{ bundle.description }}</p>
              <div class="flex flex-wrap items-center gap-2">
                <span class="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[12px] font-semibold text-white"><i class="fa-solid fa-tag text-[11px]"></i>{{ bundle.tagline }}</span>
              </div>
              <div class="flex min-h-9 flex-wrap items-center gap-3 pt-1">
                <span v-if="totals.bundleDiscount" class="text-[15px] text-white/80 line-through">{{ money(totals.subtotal) }}</span>
                <span class="text-[30px] font-black leading-none tracking-tight text-white">{{ money(totals.total) }}</span>
                <span v-if="tier" class="rounded-md bg-white/20 px-2.5 py-1 text-[12px] font-bold text-white">選 {{ picked.length }} 門・{{ tier.label }}</span>
              </div>
              <div class="flex flex-wrap items-center gap-3 pt-1">
                <button v-if="waiting.length" type="button" @click="add" class="min-h-11 rounded-lg bg-white px-6 text-[14px] font-bold text-[#14304d] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0">
                  <i class="fa-solid fa-cart-plus mr-1.5 text-[12px]"></i>加入這 {{ waiting.length }} 門
                </button>
                <span v-else class="inline-flex min-h-11 items-center rounded-lg bg-white/20 px-6 text-[14px] font-bold text-white"><i class="fa-solid mr-1.5 text-[12px]" :class="picked.length ? 'fa-check' : 'fa-hand-pointer'"></i>{{ picked.length ? '已在購物車' : '先勾選至少一門' }}</span>
                <router-link :to="{ name: 'search', query: { domain: getDomain(bundle.domain).name } }" class="inline-flex min-h-11 items-center rounded-lg border-2 border-white/40 px-5 text-[14px] font-semibold text-white transition-all duration-200 hover:border-white/70 hover:bg-white/10">換其他課 →</router-link>
              </div>
            </div>

            <ul class="flex flex-col gap-2.5 md:w-[340px] md:shrink-0">
              <li v-for="(c, i) in list" :key="c.id" class="course-mini flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors" :class="[c.on || c.owned ? 'bg-white shadow-md' : 'bg-white/20', i % 2 && 'md:ml-3']">
                <button type="button" role="checkbox" :aria-checked="c.on || c.owned" :aria-label="c.title" :disabled="c.owned" @click="toggle(c)"
                  class="grid size-9 shrink-0 place-items-center rounded-lg text-[13px] font-black transition-colors"
                  :class="c.on || c.owned ? 'bg-[#1B3A5C] text-white' : 'border-2 border-white/70 text-transparent hover:bg-white/10'"><i class="fa-solid fa-check"></i></button>
                <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="min-w-0 flex-1 hover:underline" :class="c.on || c.owned ? 'text-[#222]' : 'text-white'">
                  <span class="block text-[13px] font-semibold leading-[18px]">{{ c.title }}</span>
                  <span class="mt-0.5 block text-[11px]" :class="c.on || c.owned ? 'text-[#666]' : 'text-white/90'">{{ c.level }} · {{ c.hours }} 小時 · {{ c.owned ? '已擁有' : c.price }}</span>
                </router-link>
              </li>
            </ul>
          </div>
        </div>
      </Transition>

      <button type="button" aria-label="上一組" @click="stop(); go(-1)" class="absolute left-3 top-1/2 z-20 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-black/25 text-white transition-colors hover:bg-black/45 md:grid"><i class="fa-solid fa-chevron-left text-sm"></i></button>
      <button type="button" aria-label="下一組" @click="stop(); go(1)" class="absolute right-3 top-1/2 z-20 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-black/25 text-white transition-colors hover:bg-black/45 md:grid"><i class="fa-solid fa-chevron-right text-sm"></i></button>
      <div class="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 items-center">
        <button v-for="(b, i) in bundles" :key="b.id" type="button" :aria-label="`${b.name}・${b.subtitle}`" :aria-current="i === current ? 'true' : undefined" class="grid h-8 min-w-6 place-items-center" @click="jump(i)">
          <span class="h-[5px] rounded-full transition-all duration-300" :class="i === current ? 'w-7 bg-white' : 'w-[5px] bg-white/60'"></span>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero-next-enter-active, .hero-next-leave-active, .hero-prev-enter-active, .hero-prev-leave-active { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
.hero-next-enter-from, .hero-prev-leave-to { opacity: 0; transform: translateX(60px); }
.hero-next-leave-to, .hero-prev-enter-from { opacity: 0; transform: translateX(-60px); }
.course-mini { animation: fadeSlideUp 0.5s ease both; }
.course-mini:nth-child(2) { animation-delay: 0.06s; }
.course-mini:nth-child(3) { animation-delay: 0.12s; }
.course-mini:nth-child(4) { animation-delay: 0.18s; }
@keyframes fadeSlideUp { from { opacity: 0; transform: translateY(12px); } }
</style>
