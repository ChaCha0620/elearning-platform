<script setup>
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
</script>

<template>
  <div class="flex min-h-screen flex-col pt-16">
    <Header />
    <main class="wrap flex-1 pb-24 pt-20 md:pt-32">
      <!-- 線在這裡斷掉 -->
      <div class="flex items-center" aria-hidden="true">
        <span class="-ml-[50vw] h-3 w-[calc(50vw+30%)] bg-ink"></span><span class="-ml-2 size-12 shrink-0 rounded-full border-[10px] border-ink bg-sun"></span>
      </div>
      <h1 class="mt-8 display">這條線沒有這一站</h1>
      <p class="mt-2 text-lead text-ink-2">找不到這個頁面。網址可能打錯，或頁面已經移動。</p>
      <div class="mt-8 flex flex-wrap gap-3">
        <router-link :to="{ name: 'home' }" class="btn btn-lg">回首頁</router-link>
        <router-link :to="{ name: 'search' }" class="btn btn-ghost btn-lg">探索課程</router-link>
      </div>
    </main>
    <Footer />
  </div>
</template>
