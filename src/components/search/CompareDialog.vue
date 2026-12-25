<script setup>
import { computed } from 'vue'
import BaseButton from '../common/BaseButton.vue'
import CatArt from '../common/CatArt.vue'
import CourseArt from '../common/CourseArt.vue'
import FavoriteButton from '../common/FavoriteButton.vue'
import FitRing from '../common/FitRing.vue'
import LevelDots from '../common/LevelDots.vue'
import ModalCard from '../common/ModalCard.vue'
import { useAddCourse } from '../../composables/useAddCourse.js'
import { useCompare } from '../../composables/useCompare.js'
import { useFit } from '../../composables/useFit.js'
import { usePrefsDialog } from '../../composables/usePrefsDialog.js'
import { getCourse } from '../../data/courses.js'
import { getInstructor, paces } from '../../data/instructors.js'
import { useProfileStore } from '../../stores/profile.js'
import { weeksFor } from '../../utils/fit.js'

/** 並排比較：把判斷適不適合的條件放在同一列，選哪一門由使用者決定 */
const { compareRequest, closeCompare } = useCompare()
const profile = useProfileStore()
const { hasPrefs, rank, prereqNote } = useFit()
const { toggle, isInCart, isOwned } = useAddCourse()
const { openPrefs } = usePrefsDialog()

const { title, ids } = compareRequest.value
/* 收藏的課由最適合的排起；指定的課（同主題的三種程度）照原本的順序 */
const ranking = computed(() => rank((ids || profile.favorites).map(getCourse).filter(Boolean)))
const fits = computed(() => new Map(ranking.value.items.map((i) => [i.course.id, i.fit])))
const list = computed(() => (ids ? ids.map(getCourse) : ranking.value.items.map((i) => i.course)))

/* 放得下 full 門就平分；放不下時露出最後半門，看得出還能往右滑 */
const shown = (full, partly) => (list.value.length > full ? partly : list.value.length)
const columns = computed(() => ({ '--n': list.value.length, '--sm': shown(3, 2.5), '--md': shown(4, 3.5), '--lg': shown(4, 4.5) }))

const hours = computed(() => profile.prefs?.hours || profile.weeklyGoal)
const rows = [
  { label: '適合', text: (c) => c.suits[0] },
  { label: '建議換一門', text: (c) => c.notFor[0].who },
  { label: '先修', text: (c) => prereqNote(c).text, warn: (c) => prereqNote(c).warn },
  { label: '講師', text: (c) => `${c.instructor}，${paces.find((p) => p.name === getInstructor(c.instructor).pace).label}` },
  { label: '時間', text: (c) => `${c.hours} 小時，每週 ${hours.value} 小時約 ${weeksFor(c.hours, hours.value)} 週` },
  { label: '上課方式', text: (c) => `實作 ${c.practice}%、觀念 ${100 - c.practice}%` },
  { label: '會留下', text: (c) => c.work }
]
</script>

<template>
  <ModalCard labelledby="compare-title" fixed :width="['max-w-[560px]', 'max-w-[560px]', 'max-w-[840px]'][list.length] || 'max-w-[1120px]'" @close="closeCompare">
    <header class="shrink-0 px-5 pb-4 pr-16 pt-5 md:px-8 md:pt-7">
      <h2 id="compare-title" class="text-[24px] leading-[1.35] text-ink">{{ title }}</h2>
      <p v-if="list.length" class="mt-1 text-[15px] leading-[1.6] text-mute">{{ list.length > 1 ? '條件並排看，選哪一門由你決定' : '再收藏一門，就能並排比較' }}</p>
    </header>

    <div v-if="!list.length" class="px-6 pb-10 text-center">
      <CatArt pose="please" class="mx-auto mb-3 w-[200px]" />
      <p class="font-display text-[20px] text-ink">還沒有收藏的課程</p>
      <p class="mt-1.5 text-[15px] text-mute">在課程卡片按下愛心，就會收在這裡。</p>
      <router-link :to="{ name: 'search' }" class="btn btn-primary mt-6" @click="closeCompare">探索課程</router-link>
    </div>

    <!-- 手機一次看一門半，左右滑；桌機左邊固定是條件名稱 -->
    <div v-else tabindex="0" role="group" aria-label="課程比較表" class="scroller snap-x snap-proximity overflow-auto overscroll-contain border-t border-line">
      <table class="compare text-left text-[15px] leading-[1.6] text-ink" :style="columns">
        <thead>
          <tr>
            <td class="corner"></td>
            <th v-for="c in list" :key="c.id" scope="col" class="font-normal">
              <div class="relative">
                <CourseArt :course="c" kind="thumb" class="aspect-[8/5] rounded-[18px] md:aspect-[2/1]" />
                <FavoriteButton :course-id="c.id" class="absolute right-2 top-2" />
                <span v-if="ranking.top === c.id && list.length > 1" class="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-sun px-2.5 py-1.5 font-display text-[13px] leading-none text-ink"><AppIcon name="star-fill" />最推薦</span>
              </div>
              <p class="mt-3 flex items-center gap-1.5 font-display text-[14px] leading-none text-brand-deep"><LevelDots :level="c.level" />{{ c.level }}</p>
              <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="mt-1 block py-1 font-display text-[17px] leading-[1.4] underline-offset-4 hover:underline">{{ c.title }}</router-link>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr class="middle">
            <th scope="row">價格</th>
            <td v-for="c in list" :key="c.id">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-display text-[19px] leading-none">{{ c.price }}</span>
                <router-link v-if="isOwned(c.id)" :to="{ name: 'coursePlayer', params: { id: c.id } }" class="btn btn-ghost btn-sm">去上課</router-link>
                <BaseButton v-else :variant="isInCart(c.id) ? 'green' : 'primary'" size="sm" :icon="isInCart(c.id) ? 'check' : 'plus'" :label="isInCart(c.id) ? '已加入' : '加入'"
                  :aria-label="`${isInCart(c.id) ? '移除' : '加入'}「${c.title}」`" :aria-pressed="isInCart(c.id)" @click="toggle(c)" />
              </div>
            </td>
          </tr>
          <tr class="middle">
            <th scope="row">適配度</th>
            <td v-if="!hasPrefs" :colspan="list.length"><span class="sticky left-0 inline-flex max-w-[calc(100vw-60px)] flex-wrap items-center gap-x-3 md:left-[148px]">說說你的方向和程度，就能看到每一門適不適合你<button type="button" class="dot-link -my-1" @click="openPrefs()">設定條件</button></span></td>
            <template v-else>
              <td v-for="c in list" :key="c.id" data-label="適配度">
                <span v-if="fits.get(c.id)" class="flex items-center gap-2.5"><FitRing :percent="fits.get(c.id).percent" :size="44" /><b class="font-semibold" :style="{ color: fits.get(c.id).verdict.color }">{{ fits.get(c.id).verdict.label }}</b></span>
                <span v-else class="text-mute">{{ isOwned(c.id) ? '你已經擁有這門課' : '你標記過已經會了' }}</span>
              </td>
            </template>
          </tr>
          <tr v-for="r in rows" :key="r.label">
            <th scope="row">{{ r.label }}</th>
            <td v-for="c in list" :key="c.id" :class="r.warn?.(c) && 'font-semibold text-warn'" :data-label="r.label">{{ r.text(c) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </ModalCard>
</template>

<style scoped>
/* 每一欄一樣寬：手機約三分之二個畫面，桌機依視窗寬度決定一次看幾門 */
.scroller { container-type: inline-size; scroll-padding-left: 16px; padding-left: 16px; }
.compare { width: calc(var(--n) * 66vw); min-width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 0; }
.compare :is(td, thead th) { padding: 12px 14px 12px 0; vertical-align: top; scroll-snap-align: start; }
.compare thead th { padding: 20px 14px 4px 0; }
.compare .middle > * { vertical-align: middle; }
.compare tbody tr:first-child td { padding-top: 0; }
.compare tbody tr:not(:first-child) > * { border-top: 1px solid var(--color-line); }
.compare :is(.corner, tbody th) { display: none; }
.compare td[data-label]::before { display: block; font-size: 13px; font-weight: 400; color: var(--color-mute); content: attr(data-label); }

@media (min-width: 768px) {
  .scroller { scroll-padding-left: 148px; padding-left: 0; }
  .compare { --shown: var(--sm); width: calc((100cqw - 148px) * var(--n) / var(--shown) + 148px); }
  .compare :is(td, thead th) { padding-right: 22px; }
  .compare :is(.corner, tbody th) { position: sticky; left: 0; z-index: 1; display: table-cell; width: 148px; background: #fff; padding: 12px 16px 12px 32px; vertical-align: top; font-weight: 400; color: var(--color-mute); }
  .compare tbody tr:first-child th { padding-top: 0; }
  .compare td[data-label]::before { content: none; }
}
@container (min-width: 900px) { .compare { --shown: var(--md); } }
@container (min-width: 1060px) { .compare { --shown: var(--lg); } }
</style>
