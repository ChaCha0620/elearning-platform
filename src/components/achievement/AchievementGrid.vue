<script setup>
import { computed } from 'vue'
import { useLearningStore } from '../../stores/learning.js'
import AchievementBadgeCard from './AchievementBadgeCard.vue'
import CatArt from '../common/CatArt.vue'

const props = defineProps({
  badges: { type: Array, default: () => [] },
  coupons: { type: Array, default: () => [] }
})
const learning = useLearningStore()

const unlocked = computed(() => props.badges.filter((b) => b.status === 'unlocked').sort((a, b) => (b.unlockedAt || '').localeCompare(a.unlockedAt || '')))
/* 最接近解鎖的排前面 */
const locked = computed(() => props.badges.filter((b) => b.status === 'locked').sort((a, b) => b.progress - a.progress))
const couponOf = (name) => props.coupons.find((c) => c.name === name) || null

/* 想解鎖的話，接下來去哪裡：手上有相關的課就繼續上，沒有就去看課程 */
function nextStep(badge) {
  const mine = badge.courseIds.map((id) => learning.enrolledCourse(id)).filter((c) => c && (c.status !== 'completed' || badge.goal))
    .sort((a, b) => b.progress - a.progress)[0]
  if (mine) return { label: mine.progress ? '繼續學習' : '開始學習', to: { name: 'courseDetail', params: { id: mine.id } } }
  if (badge.courseIds.length === 1) return { label: '看這門課', to: { name: 'courseDetail', params: { id: badge.courseIds[0] } } }
  if (badge.byLearning && learning.enrolledIds.length) return { label: '去上課', to: { name: 'myCourses' } }
  return { label: '去選課', to: { name: 'search', query: badge.search || {} } }
}
</script>

<template>
  <div class="grid grid-cols-1 gap-10">
    <section v-if="unlocked.length" aria-labelledby="unlocked-title">
      <h2 id="unlocked-title" class="text-[24px] text-ink">已解鎖 <span class="text-warn">{{ unlocked.length }}</span></h2>
      <div class="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 xl:grid-cols-4">
        <AchievementBadgeCard v-for="badge in unlocked" :key="badge.name" :badge="badge" :coupon="couponOf(badge.name)" />
      </div>
    </section>

    <section aria-labelledby="locked-title">
      <h2 id="locked-title" class="text-[24px] text-ink">待達成 <span class="text-mute">{{ locked.length }}</span></h2>
      <div class="mt-4 grid gap-3 md:grid-cols-2 md:gap-5">
        <AchievementBadgeCard v-for="badge in locked" :key="badge.name" :badge="badge" :next="nextStep(badge)" />
        <router-link :to="{ name: 'search' }" class="group flex min-h-[148px] items-center gap-4 rounded-[24px] border-[3px] border-dotted border-line-strong p-4 transition-colors duration-200 hover:border-brand hover:bg-white md:p-5">
          <CatArt pose="search" class="size-[104px] shrink-0 transition-transform duration-300 ease-(--ease-spring) group-hover:scale-110 max-sm:size-[84px]" />
          <span>
            <span class="block font-display text-[18px] text-ink">{{ locked.length ? '探索更多成就' : '全部解鎖了' }}</span>
            <span class="mt-0.5 block text-[14px] leading-[1.55] text-body">{{ locked.length ? `還有 ${locked.length} 個成就等你解鎖` : '繼續挑一門想學的課吧' }}</span>
          </span>
        </router-link>
      </div>
    </section>
  </div>
</template>
