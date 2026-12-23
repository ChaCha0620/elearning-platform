<script setup>
import { computed } from 'vue'
import AchievementGrid from '../components/achievement/AchievementGrid.vue'
import { useRewardsStore } from '../stores/rewards.js'

const rewards = useRewardsStore()
const unlocked = computed(() => rewards.unlockedNames.length)
const usable = computed(() => rewards.coupons.filter((c) => c.status === 'usable').length)
</script>

<template>
  <div class="flex flex-col gap-8">
    <header>
      <h1 class="page-title">成就背包</h1>
      <p class="page-desc">{{ unlocked }} 枚已解鎖 · {{ rewards.badges.length - unlocked }} 枚待達成 · {{ usable }} 張折價券可用</p>
    </header>
    <AchievementGrid :badges="rewards.badges" :coupons="rewards.coupons" />
  </div>
</template>
