<script setup>
import { computed, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import { infoPages } from '../data/infoPages.js'

const route = useRoute()
const page = computed(() => infoPages[route.params.slug])
watchEffect(() => { if (route.name === 'info' && page.value) document.title = `${page.value.title}｜學易點` })
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#F8F9FA] pt-20">
    <Header />
    <main class="mx-auto w-full max-w-[760px] flex-1 px-4 py-10">
      <nav aria-label="說明頁" class="flex gap-2 overflow-x-auto">
        <router-link v-for="(p, slug) in infoPages" :key="slug" :to="{ name: 'info', params: { slug } }"
          class="inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-[13px] font-semibold" :class="slug === route.params.slug ? 'bg-[#1B3A5C] text-white' : 'bg-white text-[#555] hover:bg-[#EEF2F7]'">{{ p.title }}</router-link>
      </nav>
      <article v-if="page" class="mt-8">
        <h1 class="page-title">{{ page.title }}</h1>
        <p class="mt-2 text-[16px] leading-7 text-[#444]">{{ page.lead }}</p>
        <section v-for="b in page.blocks" :key="b.h" class="mt-8">
          <h2 class="text-[18px] font-extrabold text-[#111]">{{ b.h }}</h2>
          <img v-if="b.logo" src="/image.png" alt="學易點的 Logo：一隻拿著筆的貓" class="float-right mb-2 ml-5 mt-2 h-[92px] w-auto sm:h-[120px]" />
          <ul v-if="b.list" class="mt-2 list-disc pl-5 text-[15px] leading-7 text-[#444]"><li v-for="t in b.list" :key="t">{{ t }}</li></ul>
          <p v-for="t in b.p" :key="t" class="mt-2 text-[15px] leading-7 text-[#444]">{{ t }}</p>
          <router-link v-if="b.link" :to="b.link.to" class="mt-1 inline-flex min-h-10 items-center text-[14px] font-semibold text-[#3672B5] hover:underline">{{ b.link.label }} →</router-link>
        </section>
      </article>
      <p v-else class="panel mt-8 py-14 text-center text-[14px] text-[#666]">找不到這個說明頁，請從上方選擇。</p>
    </main>
    <Footer />
  </div>
</template>
