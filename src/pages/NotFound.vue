<script setup>
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#F8F9FA] pt-20">
    <Header />
    <main class="grid flex-1 place-items-center px-4 py-20 text-center">
      <div>
        <p class="text-[64px] font-black leading-none text-[#3672B5]">404</p>
        <h1 class="mt-3 text-[20px] font-black text-[#111]">找不到這個頁面</h1>
        <p class="mt-1 text-[14px] text-[#666]">網址可能打錯，或頁面已經移動。</p>
        <div class="mt-6 flex justify-center gap-3">
          <router-link :to="{ name: 'home' }" class="btn">回首頁</router-link>
          <router-link :to="{ name: 'search' }" class="btn btn-ghost">探索課程</router-link>
        </div>
      </div>
    </main>
    <Footer />
  </div>
</template>
