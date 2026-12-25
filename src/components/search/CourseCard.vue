<script setup>
import { computed, ref } from 'vue'
import CourseArt from '../common/CourseArt.vue'
import BaseButton from '../common/BaseButton.vue'
import FavoriteButton from '../common/FavoriteButton.vue'
import FitRing from '../common/FitRing.vue'
import LevelDots from '../common/LevelDots.vue'
import { useAddCourse } from '../../composables/useAddCourse.js'
import { useFit } from '../../composables/useFit.js'
import { flyToBag } from '../../utils/flyToBag.js'
import { rememberCover } from '../../utils/pageTransition.js'

const props = defineProps({
  course: { type: Object, required: true },
  /* 這一頁裡最適合的一門 */
  isTop: { type: Boolean, default: false }
})

const { toggle, isInCart, isOwned } = useAddCourse()
const { fit: fitFor, prereqs } = useFit()

const link = computed(() => ({ name: 'courseDetail', params: { id: props.course.id } }))
const owned = computed(() => isOwned(props.course.id))
const added = computed(() => isInCart(props.course.id))
const fit = computed(() => fitFor(props.course))

/* 一次只放一個標籤：最推薦 → 熱門 → 新課 */
const badge = computed(() => {
  if (props.isTop && fit.value) return { text: '最推薦', icon: 'star-fill', class: 'bg-sun text-ink' }
  if (props.course.isHot) return { text: '熱門', icon: 'fire-fill', class: 'bg-coral text-ink' }
  if (props.course.isNew) return { text: '新課', icon: 'sparkle-fill', class: 'bg-brand-soft text-brand-deep' }
  return null
})

/* 有選課條件時，用一句話說明為什麼適合或不適合 */
const reason = computed(() => {
  if (!fit.value) return null
  const { criteria, percent } = fit.value
  return (percent >= 60 ? criteria.find((c) => c.key === 'gap' && c.ok) || criteria.find((c) => c.ok) : criteria.find((c) => !c.ok)) || null
})

/* 知道使用者的條件時，才說得出「還缺」哪一門 */
const prereq = computed(() => {
  const list = prereqs(props.course)
  if (!list.length) return { text: '不需要，可以直接開始' }
  const missing = list.filter((p) => p.status === 'missing')
  if (!missing.length) return { text: list.some((p) => p.status === 'cart') ? '已經一起放進購物車' : '你都具備了' }
  const names = missing[0].course.title + (missing.length > 1 ? ` 等 ${missing.length} 門` : '')
  return fit.value ? { text: `還缺 ${names}`, warn: true } : { text: names }
})

/* 封面變成課程頁的主圖；加入時飛進購物車 */
const art = ref(null)
function add() {
  /* 還缺先修時會先提醒，還沒真的加入就不用飛 */
  toggle(props.course)
  if (added.value) flyToBag(art.value.$el)
}
</script>

<template>
  <article class="card group relative flex flex-col rounded-[24px] bg-white p-2 shadow-sm transition-[transform,box-shadow] duration-300 ease-(--ease-out) hover:-translate-y-1.5 hover:shadow-lg">
    <CourseArt ref="art" :course="course" class="aspect-[8/5] w-full rounded-[18px]" />

    <div class="flex flex-1 flex-col px-3 pb-3 pt-3.5">
      <p class="mb-1.5 flex min-h-[26px] items-center justify-between gap-2 font-display text-[14px] leading-none text-brand-deep">
        <span class="inline-flex items-center gap-1.5"><LevelDots :level="course.level" />{{ course.level }}</span>
        <span v-if="badge" class="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[13px]" :class="badge.class"><AppIcon :name="badge.icon" />{{ badge.text }}</span>
      </p>
      <div class="flex items-start gap-3">
        <div class="min-w-0 flex-1">
          <h3 class="text-[18px] leading-[1.4] text-ink">
            <!-- 整張卡都可以點，按鈕另外疊在上層 -->
            <router-link :to="link" class="after:absolute after:inset-0 after:rounded-[24px] after:content-['']" @click="rememberCover(art.$el)">{{ course.title }}</router-link>
          </h3>
          <p class="mt-1.5 line-clamp-2 text-[14px] leading-[1.6] text-body">{{ course.description }}</p>
        </div>
        <FitRing v-if="fit" :percent="fit.percent" :size="52" />
      </div>

      <p v-if="reason" class="mt-3 flex items-start gap-1.5 rounded-xl px-3 py-2 text-[14px] leading-[1.45]" :class="reason.ok ? 'bg-ok-soft text-ok' : 'bg-warn-soft text-warn'"><AppIcon :name="reason.ok ? 'check' : 'exclamation-mark'" class="mt-[2px]" />{{ reason.text }}</p>

      <!-- 選課前最想知道的事，固定放在同一個位置方便比較 -->
      <dl class="mb-4 mt-3.5 grid gap-1.5 text-[14px] leading-[1.45]">
        <div class="flex gap-2.5"><dt class="shrink-0 text-mute">適合</dt><dd class="text-ink">{{ course.suits[0] }}</dd></div>
        <div class="flex gap-2.5"><dt class="shrink-0 text-mute">先修</dt><dd :class="prereq.warn ? 'font-semibold text-warn' : 'text-ink'">{{ prereq.text }}</dd></div>
        <div class="flex gap-2.5"><dt class="shrink-0 text-mute">講師</dt><dd class="text-ink">{{ course.instructor }}</dd></div>
        <div class="flex gap-2.5"><dt class="shrink-0 text-mute">時間</dt><dd class="text-ink">{{ course.hours }} 小時，每章約 {{ course.lessonMinutes }} 分鐘</dd></div>
      </dl>

      <div class="mt-auto flex items-end gap-2 border-t-2 border-dotted border-line pt-4">
        <div class="mr-auto">
          <p class="flex items-center gap-1 text-[13px] text-mute"><AppIcon name="star-fill" class="text-sun" /><span class="sr-only">評分 </span><b class="font-semibold text-ink">{{ course.rating }}</b>・{{ course.students.toLocaleString() }} 人</p>
          <p class="mt-1 whitespace-nowrap font-display text-[22px] leading-none text-ink">{{ course.price }}</p>
        </div>
        <FavoriteButton :course-id="course.id" class="relative z-[1] mb-1" />
        <router-link v-if="owned" :to="link" class="btn btn-ghost btn-sm relative z-[1]">去上課</router-link>
        <BaseButton v-else :variant="added ? 'green' : 'primary'" size="sm" :icon="added ? 'check' : 'plus'" :label="added ? '已加入' : '加入'" class="relative z-[1]"
          :aria-label="`${added ? '移除' : '加入'}「${course.title}」`" :aria-pressed="added" @click="add" />
      </div>
    </div>
  </article>
</template>
