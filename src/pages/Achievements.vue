<script setup>
import { computed } from 'vue'
import HeaderLoggedIn from '../components/common/HeaderLoggedIn.vue'
import Footer from '../components/common/Footer.vue'
import ScheduleSidebar from '../components/schedule/ScheduleSidebar.vue'
import AchievementHero from '../components/achievement/AchievementHero.vue'
import AchievementGrid from '../components/achievement/AchievementGrid.vue'
import { getBadges } from '../data/achievements.js'
import { useLearningStore } from '../stores/learning.js'

const learning = useLearningStore()
const badges = computed(() => getBadges(learning))
const unlockedCount = computed(() => badges.value.filter(b => b.status === 'unlocked').length)
const lockedCount = computed(() => badges.value.length - unlockedCount.value)
</script>

<template>
  <div class="min-h-screen bg-[#F8F9FA]">
    <!-- Header -->
    <HeaderLoggedIn userName="小凌" />

    <!-- Body: sidebar + content -->
    <div class="flex pt-20">
      <!-- Sidebar (reuse schedule sidebar with active = 成就背包) -->
      <ScheduleSidebar userName="小凌" activeItem="成就背包" />

      <!-- Main content -->
      <main class="min-w-0 flex-1 px-4 pb-9 pt-20 md:px-8 lg:ml-[260px] lg:px-16 lg:py-9">
        <div class="mx-auto flex max-w-[1120px] flex-col gap-9">
          <!-- Hero -->
          <AchievementHero label="✦ 成就背包" title="你的成就與獎勵" :description="`${unlockedCount} 枚已解鎖 · ${lockedCount} 枚待達成 · 解鎖即獲得專屬獎勵`" />

          <!-- Badge grid -->
          <AchievementGrid :badges="badges" :totalCount="badges.length" />
        </div>
      </main>
    </div>

    <!-- Footer -->
    <div class="lg:ml-[260px]">
      <Footer />
    </div>
  </div>
</template>
