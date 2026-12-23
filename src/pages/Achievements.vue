<script setup>
import { computed } from 'vue'
import AchievementGrid from '../components/achievement/AchievementGrid.vue'
import { useRewardsStore } from '../stores/rewards.js'

const rewards = useRewardsStore()
const unlocked = computed(() => rewards.unlockedNames.length)
const usable = computed(() => rewards.coupons.filter((c) => c.status === 'usable').length)
</script>

<template>
  <div class="space-y-10">
    <header>
      <h1 class="page-title">成就背包</h1>
      <p class="page-desc">拿到 {{ unlocked }} / {{ rewards.badges.length }} 枚徽章，{{ usable }} 張折價券可以使用。</p>
    </header>
    <AchievementGrid :badges="rewards.badges" :coupons="rewards.coupons" />
  </div>
</template>
