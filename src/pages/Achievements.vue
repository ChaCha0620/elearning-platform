<script setup>
import { computed } from 'vue'
import AchievementGrid from '../components/achievement/AchievementGrid.vue'
import { useRewardsStore } from '../stores/rewards.js'

const rewards = useRewardsStore()
const unlocked = computed(() => rewards.unlockedNames.length)
</script>

<template>
  <div class="flex flex-col gap-8">
    <header>
      <p class="text-[12px] font-semibold tracking-[1.1px] text-[#1B3A5C]">✦ 成就背包</p>
      <h1 class="page-title">你的成就與獎勵</h1>
      <p class="page-desc">{{ unlocked }} 枚已解鎖 · {{ rewards.badges.length - unlocked }} 枚待達成 · 解鎖即獲得專屬獎勵</p>
    </header>
    <AchievementGrid :badges="rewards.badges" :coupons="rewards.coupons" />
  </div>
</template>
