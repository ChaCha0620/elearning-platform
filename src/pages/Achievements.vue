<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AchievementGrid from '../components/achievement/AchievementGrid.vue'
import WorksPanel from '../components/achievement/WorksPanel.vue'
import { useLearningStore } from '../stores/learning.js'
import { useRewardsStore } from '../stores/rewards.js'

const route = useRoute()
const router = useRouter()
const rewards = useRewardsStore()
const learning = useLearningStore()

const unlocked = computed(() => rewards.unlockedNames.length)
const works = computed(() => learning.works.filter((w) => w.submission).length)

const tab = computed(() => (route.query.tab === 'works' ? 'works' : 'badges'))
const tabs = computed(() => [
  { value: 'badges', label: '成就與獎勵', count: unlocked.value },
  { value: 'works', label: '我的作品', count: works.value }
])
const show = (value) => router.replace({ query: value === 'works' ? { tab: value } : {} })
</script>

<template>
  <div class="flex flex-col gap-8">
    <header>
      <p class="text-[12px] font-semibold tracking-[1.1px] text-[#1B3A5C]">✦ 成就背包</p>
      <h1 class="page-title">{{ tab === 'works' ? '你做出來的作品' : '你的成就與獎勵' }}</h1>
      <p v-if="tab === 'works'" class="page-desc">學到的東西變成看得到的成果，求職時直接拿得出來</p>
      <p v-else class="page-desc">{{ unlocked }} 枚已解鎖 · {{ rewards.badges.length - unlocked }} 枚待達成 · 解鎖即獲得專屬獎勵</p>
      <div class="mt-5 flex gap-1.5" role="group" aria-label="成就背包的內容">
        <button v-for="t in tabs" :key="t.value" type="button" :aria-pressed="tab === t.value"
          class="min-h-10 rounded-full border px-4 text-[13px] font-semibold transition-colors"
          :class="tab === t.value ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white' : 'border-[#E4E6EA] bg-white text-[#555] hover:bg-[#EEF2F7]'" @click="show(t.value)">{{ t.label }} {{ t.count }}</button>
      </div>
    </header>
    <WorksPanel v-if="tab === 'works'" />
    <AchievementGrid v-else :badges="rewards.badges" :coupons="rewards.coupons" />
  </div>
</template>
