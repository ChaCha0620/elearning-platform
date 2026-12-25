<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AchievementGrid from '../components/achievement/AchievementGrid.vue'
import WorksPanel from '../components/achievement/WorksPanel.vue'
import CatArt from '../components/common/CatArt.vue'
import DotTrack from '../components/common/DotTrack.vue'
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
  <div class="grid grid-cols-1 gap-8">
    <header class="relative overflow-hidden rounded-[28px] bg-[#FFE9B5] px-6 pb-7 pt-7 md:px-9 md:pb-9 md:pt-8">
      <div class="relative z-[1] md:max-w-[62%]">
        <p class="font-display text-[15px] text-warn">成就背包</p>
        <h1 class="page-title mt-0.5">{{ tab === 'works' ? '你做出來的作品' : '你的成就與獎勵' }}</h1>
        <p class="mt-1.5 text-[16px] leading-[1.6] text-body max-sm:max-w-[230px]">{{ tab === 'works' ? '學到的東西變成看得到的成果，求職時直接拿得出來' : `${unlocked} 枚已解鎖，${rewards.badges.length - unlocked} 枚待達成；解鎖就有專屬獎勵` }}</p>
        <DotTrack v-if="tab !== 'works'" :groups="[{ total: rewards.badges.length, done: unlocked }]" color="var(--color-ink)" off="rgb(16 35 61 / 0.2)" :size="13" class="mt-5 max-w-[420px]" />
        <div class="mt-6 inline-flex rounded-full bg-white p-1.5" role="group" aria-label="成就背包的內容">
          <button v-for="t in tabs" :key="t.value" type="button" :aria-pressed="tab === t.value" class="min-h-11 whitespace-nowrap rounded-full px-5 font-display text-[15px] transition-colors duration-200 max-sm:px-4" :class="tab === t.value ? 'bg-ink text-white' : 'text-body hover:text-ink'" @click="show(t.value)">{{ t.label }} {{ t.count }}</button>
        </div>
      </div>
      <Transition name="cat">
        <CatArt :key="tab" :pose="tab === 'works' ? 'draw' : 'gift'" class="absolute -bottom-6 right-4 w-[290px] max-md:-right-10 max-md:-top-4 max-md:bottom-auto max-md:w-[170px]" />
      </Transition>
    </header>
    <WorksPanel v-if="tab === 'works'" />
    <AchievementGrid v-else :badges="rewards.badges" :coupons="rewards.coupons" />
  </div>
</template>

<style scoped>
.cat-enter-active { transition: transform 0.55s var(--ease-spring), opacity 0.25s; }
.cat-leave-active { transition: transform 0.2s ease-in, opacity 0.2s; }
.cat-enter-from, .cat-leave-to { opacity: 0; transform: translateY(70px); }
</style>
