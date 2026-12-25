<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import CoverWall from '../components/home/CoverWall.vue'
import HomeHero from '../components/home/HomeHero.vue'
import HomePaths from '../components/home/HomePaths.vue'
import HomeSteps from '../components/home/HomeSteps.vue'
import ModalHost from '../components/common/ModalHost.vue'

const SideHustleQuiz = defineAsyncComponent(() => import('../components/home/SideHustleQuiz.vue'))

const route = useRoute()
const router = useRouter()

/* 測驗開關放在網址（?quiz=1）：其他頁面可以直接連過來，按上一頁也能關閉 */
const showQuiz = computed(() => route.name === 'home' && Boolean(route.query.quiz))
const openQuiz = () => router.push({ name: 'home', query: { quiz: 1 } })
const closeQuiz = () => router.replace({ name: 'home' })
</script>

<template>
  <div class="flex min-h-screen flex-col bg-page">
    <Header />
    <main class="flex-1 pt-20">
      <HomeHero @open-quiz="openQuiz" />
      <HomeSteps @open-quiz="openQuiz" />
      <CoverWall />
      <HomePaths @open-quiz="openQuiz" />
    </main>
    <Footer />
    <!-- 頁面只能有一個根節點，換頁動畫才能結束 -->
    <ModalHost><SideHustleQuiz v-if="showQuiz" @close="closeQuiz" /></ModalHost>
  </div>
</template>
