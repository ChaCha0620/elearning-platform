<script setup>
import { computed } from 'vue'
import AchievementBadgeCard from './AchievementBadgeCard.vue'

const props = defineProps({
  badges: { type: Array, default: () => [] },
  coupons: { type: Array, default: () => [] }
})

const couponOf = (name) => props.coupons.find((c) => c.name === name) || null

const unlocked = computed(() => props.badges.filter(b => b.status === 'unlocked'))
const locked = computed(() => props.badges.filter(b => b.status === 'locked'))
</script>

<template>
  <div class="flex flex-col gap-8">
    <!-- 已解鎖成就 -->
    <div v-if="unlocked.length">
      <div class="mb-4 flex items-center gap-3">
        <span class="flex items-center gap-1.5 text-sm font-bold text-[#111]">
          <i class="fa-solid fa-trophy text-[#F5C842]"></i>
          已解鎖
        </span>
        <span class="rounded-full bg-[#1B3A5C] px-2 py-0.5 text-[11px] font-bold text-white">{{ unlocked.length }}</span>
        <div class="h-px flex-1 bg-[#E4E6EA]"></div>
      </div>
      <div class="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
        <AchievementBadgeCard v-for="badge in unlocked" :key="badge.name" v-bind="badge" :unlockedAt="badge.unlockedAt || ''"
          :coupon="couponOf(badge.name)" />
      </div>
    </div>

    <!-- 待達成成就 -->
    <div v-if="locked.length">
      <div class="mb-4 flex items-center gap-3">
        <span class="flex items-center gap-1.5 text-sm font-bold text-[#5F6673]">
          <i class="fa-solid fa-lock text-[11px] text-[#5F6673]"></i>
          待達成
        </span>
        <span class="rounded-full bg-[#E5E7EB] px-2 py-0.5 text-[11px] font-bold text-[#5F6673]">{{ locked.length }}</span>
        <div class="h-px flex-1 bg-[#E4E6EA]"></div>
      </div>
      <div class="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
        <AchievementBadgeCard v-for="badge in locked" :key="badge.name" v-bind="badge" :unlockedAt="badge.unlockedAt || ''"
          :coupon="couponOf(badge.name)" />

      </div>
    </div>
  </div>
</template>
