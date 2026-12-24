<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import HomeFeatures from '../components/home/HomeFeatures.vue'
import HomeHero from '../components/home/HomeHero.vue'
import HomeHowItWorks from '../components/home/HomeHowItWorks.vue'
import SideHustleQuiz from '../components/home/SideHustleQuiz.vue'
import UserScenarioCarousel from '../components/home/UserScenarioCarousel.vue'

const route = useRoute()
const router = useRouter()

/* 測驗開關放在網址（?quiz=1）：其他頁面可以直接連過來，按上一頁也能關閉 */
const showQuiz = computed(() => route.name === 'home' && Boolean(route.query.quiz))
const openQuiz = () => router.push({ name: 'home', query: { quiz: 1 } })
const closeQuiz = () => router.replace({ name: 'home' })
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#F8F9FA]">
    <Header />
    <main class="flex-1 pt-20">
      <UserScenarioCarousel @open-quiz="openQuiz" />
      <HomeHero @open-quiz="openQuiz" />
      <HomeFeatures @open-quiz="openQuiz" />
      <HomeHowItWorks />
    </main>
    <Footer />
    <!-- 頁面只能有一個根節點，換頁動畫才能結束 -->
    <SideHustleQuiz v-if="showQuiz" @close="closeQuiz" />
  </div>
</template>
