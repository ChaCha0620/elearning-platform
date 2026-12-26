<script setup>
import { computed, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import CatArt from '../components/common/CatArt.vue'
import CatGallery from '../components/common/CatGallery.vue'
import DotCat from '../components/common/DotCat.vue'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import { infoPages } from '../data/infoPages.js'
import { keepUnits } from '../utils/format.js'

const route = useRoute()
const page = computed(() => infoPages[route.params.slug])
/* 補充說明（aside）夾在步驟中間，但不算一步 */
const stepOf = (i) => page.value.blocks.slice(0, i + 1).filter((b) => !b.aside).length
watchEffect(() => { if (route.name === 'info' && page.value) document.title = `${page.value.title}｜學易點` })
</script>

<template>
  <div class="flex min-h-screen flex-col bg-page pt-20">
    <Header />
    <main class="mx-auto w-full max-w-[960px] flex-1 px-4 pt-6 md:pt-8">
      <nav aria-label="說明頁" class="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
        <router-link v-for="(p, slug) in infoPages" :key="slug" :to="{ name: 'info', params: { slug } }" class="chip shrink-0" :class="slug === route.params.slug && 'border-navy! bg-navy! text-white!'">{{ p.title }}</router-link>
      </nav>

      <article v-if="page" :key="route.params.slug" class="mt-5">
        <!-- 貓坐在色塊的下緣，頭可以超出上緣 -->
        <header class="relative rounded-[32px] bg-[#D7E8FA] px-6 pb-[136px] pt-7 md:px-12 md:py-12">
          <div class="md:max-w-[60%]">
            <h1 class="text-[34px] leading-[1.25] text-ink md:text-[48px]">{{ page.title }}</h1>
            <p class="mt-3 text-[17px] leading-[1.75] text-ink">{{ page.lead }}</p>
          </div>
          <component :is="page.cat === 'dot' ? DotCat : CatArt" v-bind="page.cat === 'dot' ? {} : { pose: page.cat }" class="absolute bottom-0 right-8 w-[270px] max-md:right-6 max-md:w-[148px] [--top:-12px] max-md:[--right:64%] max-md:[--top:20px]" />
        </header>

        <!-- 使用指南是一步一步的，連成一條線；其他頁是一段一段的說明 -->
        <div class="mt-5 rounded-[32px] bg-white px-5 py-8 shadow-sm md:px-12 md:py-12">
          <section v-for="(b, i) in page.blocks" :key="b.h" class="relative" :class="page.steps ? 'pb-10 pl-14 last:pb-0 md:pl-20' : 'mt-10 first:mt-0'">
            <template v-if="page.steps">
              <span v-if="i < page.blocks.length - 1" class="absolute -bottom-1 left-[17px] top-2 w-1.5 bg-brand md:left-[21px]" aria-hidden="true"></span>
              <span v-if="b.aside" class="absolute left-[11px] top-2 size-[18px] rounded-full border-4 border-brand bg-white md:left-[15px]" aria-hidden="true"></span>
              <span v-else class="absolute left-0 top-0 grid size-10 place-items-center rounded-full bg-brand font-display text-[18px] text-white md:size-12 md:text-[21px]" aria-hidden="true">{{ stepOf(i) }}</span>
            </template>
            <h2 class="leading-[1.45] text-ink" :class="b.aside ? 'text-[18px] md:text-[20px]' : ['text-[21px] md:text-[24px]', page.steps && 'pt-1 md:pt-1.5']">{{ b.h }}</h2>
            <img v-if="b.logo" src="/image.png" alt="學易點的 Logo：一隻拿著筆的貓" class="float-right mb-2 ml-6 mt-1 h-[100px] w-auto sm:h-[150px]" />
            <ul v-if="b.list" class="mt-3 grid gap-2 text-[17px] leading-[1.75] text-body">
              <li v-for="t in b.list" :key="t" class="flex gap-3"><span class="mt-[12px] size-2 shrink-0 rounded-full bg-brand" aria-hidden="true"></span>{{ keepUnits(t) }}</li>
            </ul>
            <p v-for="t in b.p" :key="t" class="mt-3 text-[17px] leading-[1.8] text-body">{{ keepUnits(t) }}</p>
            <CatGallery v-if="b.cats" />
            <a v-if="b.link?.href" :href="b.link.href" target="_blank" rel="noopener" class="dot-link mt-2">{{ b.link.label }}</a>
            <router-link v-else-if="b.link" :to="b.link.to" class="dot-link mt-2">{{ b.link.label }}</router-link>
          </section>
        </div>
      </article>
      <section v-else class="panel mt-6 pb-12! text-center">
        <CatArt pose="void" class="mx-auto mb-3 w-[240px]" />
        <h1 class="text-[17px] text-ink">找不到這個說明頁，請從上方選擇。</h1>
      </section>
    </main>
    <Footer />
  </div>
</template>
