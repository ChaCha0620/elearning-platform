<script setup>
import { computed } from 'vue'
import AddButton from './AddButton.vue'
import LineBadge from '../common/LineBadge.vue'
import PhraseText from '../common/PhraseText.js'
import { useCart } from '../../composables/useCart.js'
import { domains, getDomain, getPathStats, getStation, lineCourses, pathPrice, STAGES } from '../../data/learningPaths.js'
import { useLearningStore } from '../../stores/learning.js'

const props = defineProps({
  /** 課程領域，例：'前端開發 (Front-end)' */
  domain: { type: String, required: true }
})
const emit = defineEmits(['toggle', 'prereq'])
const { addToCart, isInCart, isOwned } = useCart()
const learning = useLearningStore()

const line = computed(() => getDomain(props.domain))
const stats = computed(() => getPathStats(props.domain))
const stops = computed(() => lineCourses(props.domain))
const stageNote = { 基礎: '沒有經驗也能開始', 進階: '把基礎用在更複雜的地方', 實戰: '做出可以放進作品集的專案' }
const stages = computed(() => STAGES.map((name) => ({ name, courses: stops.value.filter((c) => c.level === name) })).filter((s) => s.courses.length))
const states = { completed: 'done', 'in-progress': 'now' }
const stateOf = (id) => states[learning.enrolledCourse(id)?.status]

const remaining = computed(() => stops.value.filter((c) => !isOwned(c.id) && !isInCart(c.id)))
function addPath() {
  remaining.value.forEach((c) => addToCart(c.id, { price: pathPrice(c) }))
}
</script>

<template>
  <div :style="{ '--line': line.color }">
    <nav aria-label="切換路線" class="flex flex-wrap items-center gap-2">
      <router-link v-for="d in domains" :key="d.domain" :to="{ name: 'search', query: { domain: d.domain } }" :aria-label="d.label" :title="d.label"
        :aria-current="d.domain === domain ? 'page' : undefined" class="rounded-full p-1" :class="d.domain === domain ? 'ring-3 ring-ink' : 'opacity-80 hover:opacity-100'"><LineBadge :line="d" :size="36" /></router-link>
      <router-link :to="{ name: 'search' }" class="link ml-2">全部路線</router-link>
    </nav>

    <header class="mt-8 grid items-end gap-x-14 gap-y-8 lg:grid-cols-[1fr_360px]">
      <div>
        <h1 class="display">{{ line.label }}</h1>
        <p class="mt-4 max-w-[34em] text-lead">{{ line.intro }}</p>
        <p class="mt-3 text-ink-2">{{ stats.count }} 門課・約 {{ stats.hours }} 小時・{{ stats.instructors }} 位講師</p>
      </div>
      <section aria-label="整條路線一起買" class="panel">
        <p class="text-ink-2">整條路線一起買</p>
        <p class="mt-1 flex flex-wrap items-baseline gap-x-3"><b class="font-title text-h1">{{ stats.bundlePrice }}</b><span class="text-ok">省 {{ stats.bundleSave }}</span></p>
        <button v-if="remaining.length" type="button" class="btn mt-4 w-full" @click="addPath">{{ remaining.length < stats.count ? `把其餘 ${remaining.length} 門加入購物車` : '整條加入購物車' }}</button>
        <p v-else class="mt-3 font-bold text-ok">這條路線的課都已擁有或在購物車中</p>
      </section>
    </header>

    <!-- 從第一站到最後一站 -->
    <section v-for="(s, si) in stages" :key="s.name" :class="si ? 'pt-2' : 'mt-14'">
      <div class="stage" :class="{ first: !si }"><h2 class="text-h2">{{ s.name }}</h2><p class="text-ink-2">{{ s.courses.length }} 門，{{ stageNote[s.name] }}</p></div>
      <ol>
        <li v-for="c in s.courses" :key="c.id" class="stop" :class="{ last: c === stops.at(-1) }">
          <span class="dot" :class="stateOf(c.id)" aria-hidden="true"><i v-if="stateOf(c.id) === 'done'" class="fa-solid fa-check"></i></span>
          <div class="min-w-0 flex-1">
            <h3 class="text-lead"><router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="hover:underline"><span class="code">{{ getStation(c.id).code }}</span><PhraseText :text="c.title" /></router-link></h3>
            <p class="max-w-[46em] text-ink-2">{{ c.description }}</p>
            <p class="mt-1 text-note text-ink-3">{{ c.hours }} 小時・{{ c.instructor }}<template v-if="c.rating">・<i class="fa-solid fa-star"></i> {{ c.rating }}</template></p>
          </div>
          <div class="act"><b class="font-title text-lead">{{ c.price }}</b><AddButton :course="c" @toggle="emit('toggle', $event)" @prereq="emit('prereq', $event)" /></div>
        </li>
      </ol>
    </section>
  </div>
</template>

<style scoped>
.stage, .stop { position: relative; padding-left: 52px; }
.stage { padding-block: 20px 12px; }
.stage::before, .stop::before { content: ''; position: absolute; left: 10px; top: 0; bottom: 0; width: 8px; background: var(--line); }
.stage.first::before { top: 28px; border-radius: 4px 4px 0 0; }
section + section .stage::before { top: -8px; }
.stop.last::before { bottom: auto; height: 34px; }
.stop { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 12px 32px; padding-block: 20px; }
.stop + .stop > div { box-shadow: none; }
.dot { position: absolute; left: 0; top: 20px; display: grid; place-items: center; width: 28px; height: 28px; border: 7px solid var(--line); border-radius: 50%; background: #fff; font-size: 13px; color: #fff; }
.dot.done { background: var(--line); }
.dot.now { background: var(--color-sun); }
.code { margin-right: 10px; color: var(--line); font-variant-numeric: tabular-nums; }
.act { display: flex; flex-shrink: 0; align-items: center; justify-content: space-between; gap: 20px; }
.stop > .min-w-0 { flex-basis: 300px; }
@media (max-width: 639px) {
  .act { width: 100%; }
}
</style>
