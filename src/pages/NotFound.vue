<script setup>
import CatArt from '../components/common/CatArt.vue'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
</script>

<template>
  <div class="flex min-h-screen flex-col bg-page pt-20">
    <Header />
    <main class="grid flex-1 place-items-center px-4 pt-8 text-center">
      <div>
        <CatArt pose="void" class="mx-auto mb-3 w-[320px] max-sm:w-[260px]" />
        <p class="font-display text-[17px] text-brand">404</p>
        <h1 class="mt-1 text-[30px] leading-[1.35] text-ink md:text-[40px]">找不到這個頁面</h1>
        <p class="mt-2 text-[16px] text-body">網址可能打錯，或頁面已經移動。</p>
        <div class="mt-7 flex flex-wrap justify-center gap-3">
          <router-link :to="{ name: 'home' }" class="btn btn-primary btn-lg"><AppIcon name="house-simple" />回首頁</router-link>
          <router-link :to="{ name: 'search' }" class="btn btn-ghost btn-lg">探索課程</router-link>
        </div>
      </div>
    </main>
    <Footer />
  </div>
</template>
