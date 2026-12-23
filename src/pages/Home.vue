<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Header from '../components/common/Header.vue'
import Footer from '../components/common/Footer.vue'
import HomeContinue from '../components/home/HomeContinue.vue'
import HomeFaq from '../components/home/HomeFaq.vue'
import HomeHero from '../components/home/HomeHero.vue'
import HomePaths from '../components/home/HomePaths.vue'
import HomeShowcase from '../components/home/HomeShowcase.vue'
import HomeStarts from '../components/home/HomeStarts.vue'

const CareerQuiz = defineAsyncComponent(() => import('../components/home/CareerQuiz.vue'))

const route = useRoute()
const router = useRouter()

/* 測驗開關放在網址（?quiz=1），其他頁面可以直接連過來，上一頁也能關閉 */
const showQuiz = computed(() => route.name === 'home' && Boolean(route.query.quiz))
const openQuiz = () => router.push({ name: 'home', query: { quiz: 1 } })
const closeQuiz = () => router.replace({ name: 'home' })
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#F4F6F9]">
    <Header />
    <main class="flex-1 pt-20">
      <HomeContinue />
      <HomeHero @open-quiz="openQuiz" />
      <HomeStarts @open-quiz="openQuiz" />
      <HomeShowcase />
      <HomePaths />
      <HomeFaq @open-quiz="openQuiz" />
    </main>
    <Footer />
    <!-- 頁面只能有一個根節點，換頁動畫才能結束 -->
    <CareerQuiz v-if="showQuiz" @close="closeQuiz" />
  </div>
</template>
