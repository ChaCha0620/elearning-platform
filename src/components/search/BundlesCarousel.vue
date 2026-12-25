<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import CourseArt from '../common/CourseArt.vue'
import { useCart } from '../../composables/useCart.js'
import { useToast } from '../../composables/useToast.js'
import { bundles } from '../../data/bundles.js'
import { getCourse } from '../../data/courses.js'
import { getDomain } from '../../data/domains.js'
import { money } from '../../utils/format.js'
import { calm } from '../../utils/motion.js'
import { calculateTotals, tierOf } from '../../utils/pricing.js'

const props = defineProps({ interval: { type: Number, default: 7000 } })
const { addToCart, isInCart, isOwned } = useCart()
const { toast } = useToast()

const current = ref(0)
const direction = ref('next')
const bundle = computed(() => bundles[current.value])
const theme = computed(() => getDomain(bundle.value.domain).theme)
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
  if (calm()) return
  timer = setInterval(() => { if (!paused) go(1) }, props.interval)
})
onBeforeUnmount(stop)
</script>

<template>
  <section aria-roledescription="carousel" aria-label="常見搭配" class="relative" @mouseenter="paused = true" @mouseleave="paused = false" @focusin="paused = true" @focusout="paused = false">
    <div class="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1">
      <h2 class="text-[26px] text-ink md:text-[30px]">常見搭配</h2>
      <p class="text-[15px] text-body">還沒想好就從這裡開始，不需要的直接拿掉</p>
      <div class="ml-auto flex gap-2">
        <button type="button" aria-label="上一組" class="btn btn-ghost btn-sm w-11 px-0!" @click="stop(); go(-1)"><AppIcon name="caret-left" /></button>
        <button type="button" aria-label="下一組" class="btn btn-ghost btn-sm w-11 px-0!" @click="stop(); go(1)"><AppIcon name="caret-right" /></button>
      </div>
    </div>

    <div class="overflow-hidden rounded-[28px] md:rounded-[36px]">
      <Transition :name="direction === 'next' ? 'slide-next' : 'slide-prev'" mode="out-in">
        <div :key="bundle.id" class="grid gap-8 p-5 text-white md:p-9 lg:min-h-[460px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-10" :style="{ background: theme.deep }">
          <div class="flex flex-col items-start max-lg:px-1">
            <p class="inline-flex items-center gap-2 font-display text-[15px]" :style="{ color: theme.light }"><AppIcon :name="bundle.icon" class="text-[20px]" />{{ getDomain(bundle.domain).label }}・{{ bundle.subtitle }}</p>
            <h3 class="mt-3 text-[30px] font-black leading-[1.3] md:text-[38px]">{{ bundle.name }}</h3>
            <p class="mt-3 max-w-[440px] text-[16px] leading-[1.75] text-white/85">{{ bundle.description }}</p>
            <p class="mt-4 inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-2 text-[14px] font-semibold leading-none"><AppIcon name="tag" />{{ bundle.tagline }}</p>
            <p class="mt-6 flex min-h-10 flex-wrap items-baseline gap-x-3 gap-y-2">
              <span class="font-display text-[36px] leading-none">{{ money(totals.total) }}</span>
              <span v-if="totals.bundleDiscount" class="text-[16px] text-white/75 line-through">{{ money(totals.subtotal) }}</span>
              <span v-if="tier" class="rounded-full bg-sun px-3 py-1.5 font-display text-[14px] leading-none text-ink">選 {{ picked.length }} 門・{{ tier.label }}</span>
            </p>
            <div class="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
              <button v-if="waiting.length" type="button" class="btn btn-light btn-lg" @click="add"><AppIcon name="bag" />加入這 {{ waiting.length }} 門</button>
              <span v-else class="inline-flex min-h-[54px] items-center gap-2 rounded-[18px] bg-white/15 px-6 font-display text-[16px]"><AppIcon :name="picked.length ? 'check' : 'hand-pointing'" />{{ picked.length ? '已在購物車' : '先勾選至少一門' }}</span>
              <router-link :to="{ name: 'search', query: { domain: getDomain(bundle.domain).name } }" class="dot-link text-white!">換其他課</router-link>
            </div>
          </div>

          <ul class="grid grid-cols-2 gap-3">
            <li v-for="c in list" :key="c.id" class="pick relative rounded-[20px] p-1.5 transition-[background-color,opacity] duration-300" :class="c.on || c.owned ? 'bg-white text-ink' : 'bg-white/10 text-white'">
              <button type="button" role="checkbox" :aria-checked="c.on || c.owned" :aria-label="c.title" :disabled="c.owned" class="group block w-full text-left" @click="toggle(c)">
                <CourseArt :course="c" class="aspect-[8/5] w-full rounded-[15px] transition-opacity duration-300" :class="!(c.on || c.owned) && 'opacity-45'" />
                <span class="absolute right-3.5 top-3.5 grid size-8 place-items-center rounded-full text-[15px] shadow-sm transition-colors" :class="c.on || c.owned ? 'bg-ok text-white' : 'bg-white text-transparent'"><AppIcon name="check" /></span>
              </button>
              <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="block px-2 pb-2 pt-2.5 hover:underline">
                <span class="block font-display text-[15px] leading-[1.4] md:text-[16px]">{{ c.title }}</span>
                <span class="mt-0.5 block text-[13px]" :class="c.on || c.owned ? 'text-mute' : 'text-white/80'">{{ c.level }}・{{ c.owned ? '已擁有' : c.price }}</span>
              </router-link>
            </li>
          </ul>
        </div>
      </Transition>
    </div>
    <div class="mt-2 flex justify-center">
      <button v-for="(b, i) in bundles" :key="b.id" type="button" :aria-label="`${b.name}・${b.subtitle}`" :aria-current="i === current ? 'true' : undefined" class="grid h-9 min-w-6 place-items-center" @click="jump(i)">
        <span class="h-2 rounded-full transition-all duration-300" :class="i === current ? 'w-7 bg-brand' : 'w-2 bg-line-strong'"></span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.slide-next-enter-active, .slide-prev-enter-active { transition: opacity 0.35s ease, transform 0.5s var(--ease-out); }
.slide-next-leave-active, .slide-prev-leave-active { transition: opacity 0.16s ease; }
.slide-next-enter-from { opacity: 0; transform: translateX(48px); }
.slide-prev-enter-from { opacity: 0; transform: translateX(-48px); }
.slide-next-leave-to, .slide-prev-leave-to { opacity: 0; }
.pick { animation: pick 0.5s var(--ease-out) both; }
.pick:nth-child(2) { animation-delay: 0.06s; }
.pick:nth-child(3) { animation-delay: 0.12s; }
.pick:nth-child(4) { animation-delay: 0.18s; }
@keyframes pick { from { opacity: 0; transform: translateY(18px); } }
</style>
