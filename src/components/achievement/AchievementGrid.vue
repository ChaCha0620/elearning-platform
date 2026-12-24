<script setup>
import { computed } from 'vue'
import { useLearningStore } from '../../stores/learning.js'
import AchievementBadgeCard from './AchievementBadgeCard.vue'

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
  <div class="flex flex-col gap-9">
    <section v-if="unlocked.length" aria-labelledby="unlocked-title">
      <div class="mb-4 flex items-center gap-3">
        <h2 id="unlocked-title" class="flex items-center gap-1.5 text-[14px] font-bold text-[#111]"><i class="fa-solid fa-trophy text-[#F5C842]"></i>已解鎖</h2>
        <span class="rounded-full bg-[#1B3A5C] px-2 py-0.5 text-[11px] font-bold text-white">{{ unlocked.length }}</span>
        <span class="h-px flex-1 bg-[#E4E6EA]"></span>
      </div>
      <div class="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
        <AchievementBadgeCard v-for="badge in unlocked" :key="badge.name" :badge="badge" :coupon="couponOf(badge.name)" />
      </div>
    </section>

    <section aria-labelledby="locked-title">
      <div class="mb-4 flex items-center gap-3">
        <h2 id="locked-title" class="flex items-center gap-1.5 text-[14px] font-bold text-[#555]"><i class="fa-solid fa-lock text-[12px] text-[#8A929C]"></i>待達成</h2>
        <span class="rounded-full bg-[#E5E7EB] px-2 py-0.5 text-[11px] font-bold text-[#555]">{{ locked.length }}</span>
        <span class="h-px flex-1 bg-[#E4E6EA]"></span>
      </div>
      <div class="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
        <AchievementBadgeCard v-for="badge in locked" :key="badge.name" :badge="badge" :next="nextStep(badge)" />
        <router-link :to="{ name: 'search' }" class="flex min-h-[220px] flex-col items-center justify-center gap-[10px] rounded-2xl border border-dashed border-[#C9CED6] bg-white p-6 text-center transition-colors duration-200 hover:border-[#3672B5] hover:bg-[#EEF2F7]/50">
          <span class="grid size-12 place-items-center rounded-full bg-[#EEF2F7]"><i class="fa-solid fa-plus text-[16px] text-[#1B3A5C]"></i></span>
          <span class="text-[13px] font-semibold leading-5 text-[#1B3A5C]">{{ locked.length ? '探索更多成就' : '全部解鎖了' }}</span>
          <span class="text-[12px] leading-[18px] text-[#666]">{{ locked.length ? `還有 ${locked.length} 個成就等你解鎖` : '繼續挑一門想學的課吧' }}</span>
        </router-link>
      </div>
    </section>
  </div>
</template>
