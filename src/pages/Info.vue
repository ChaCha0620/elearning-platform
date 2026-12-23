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
  <div class="flex min-h-screen flex-col pt-16">
    <Header />
    <main class="wrap flex-1 pb-24 pt-6 lg:grid lg:grid-cols-[168px_minmax(0,720px)] lg:gap-14 lg:pt-14">
      <nav aria-label="說明頁" class="flex gap-6 overflow-x-auto [scrollbar-width:none] max-lg:border-b max-lg:border-line lg:flex-col lg:gap-0">
        <router-link v-for="(p, slug) in infoPages" :key="slug" :to="{ name: 'info', params: { slug } }" :aria-current="slug === route.params.slug ? 'page' : undefined"
          class="shrink-0 border-b-[3px] py-2.5 lg:border-b-0" :class="slug === route.params.slug ? 'border-ink font-bold' : 'border-transparent text-ink-2 hover:text-ink'">{{ p.title }}</router-link>
      </nav>
      <article v-if="page" class="max-lg:mt-8">
        <h1 class="page-title">{{ page.title }}</h1>
        <p class="mt-3 text-lead">{{ page.lead }}</p>
        <section v-for="b in page.blocks" :key="b.h" class="mt-10">
          <h2 class="text-h3">{{ b.h }}</h2>
          <p v-for="t in b.p" :key="t" class="mt-2 text-[16px] leading-[1.8] text-ink-2">{{ t }}</p>
          <ul v-if="b.list" class="mt-2 list-disc space-y-1 pl-5 text-[16px] leading-[1.8] text-ink-2"><li v-for="t in b.list" :key="t">{{ t }}</li></ul>
          <router-link v-if="b.link" :to="b.link.to" class="link mt-3 inline-block">{{ b.link.label }}</router-link>
        </section>
      </article>
      <h1 v-else class="page-title max-lg:mt-8">找不到這個說明頁，請從選單選擇。</h1>
    </main>
    <Footer />
  </div>
</template>
