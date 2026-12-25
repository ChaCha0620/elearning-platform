<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import InstructorLineup from '../components/instructor/InstructorLineup.vue'
import InstructorTile from '../components/instructor/InstructorTile.vue'
import { domains } from '../data/domains.js'
import { getInstructor, instructorNames, instructorStats, paces } from '../data/instructors.js'
import { spaced } from '../utils/format.js'

/* 篩選放在網址，看完某位講師按上一頁時條件還在 */
const route = useRoute()
const router = useRouter()
const domain = computed(() => domains.find((d) => d.key === route.query.domain) || null)
const pace = computed(() => paces.find((p) => p.name === route.query.pace) || null)
const set = (patch) => router.replace({ query: { ...route.query, ...patch } })

const list = computed(() => instructorNames.filter((n) =>
  (!domain.value || instructorStats(n).domains.includes(domain.value.name)) && (!pace.value || getInstructor(n).pace === pace.value.name)))
</script>

<template>
  <div class="flex min-h-screen flex-col bg-page pt-24">
    <Header />
    <main class="mx-auto w-full max-w-[1280px] flex-1 px-4 md:px-6">
      <section class="relative overflow-hidden rounded-[28px] bg-brand text-white md:grid md:grid-cols-[minmax(0,0.82fr)_minmax(0,1fr)] md:items-end md:rounded-[36px]">
        <span aria-hidden="true" class="absolute -right-10 -top-28 size-[520px] rounded-full bg-white/10 lg:right-[6%]"></span>
        <div class="relative px-6 pt-9 md:self-center md:py-12 md:pl-9 md:pr-4 lg:pb-14 lg:pl-11">
          <h1 class="text-[33px] font-black leading-[1.3] md:text-[38px] lg:text-[44px]">找一位教法<br />適合你的老師</h1>
          <p class="mt-4 max-w-[430px] text-[16px] leading-[1.8] md:text-[17px]">同一個主題，換一個人教，學起來會差很多。先看怎麼教、節奏快慢和適合誰，再決定要上哪一門。</p>
        </div>
        <InstructorLineup class="relative max-md:mt-8 max-md:px-3" />
      </section>

      <section aria-label="篩選講師" class="mt-7 grid gap-3">
        <div role="group" aria-label="領域" class="-mx-4 flex items-center gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          <button type="button" class="chip shrink-0" :aria-pressed="!domain" @click="set({ domain: undefined })">全部領域</button>
          <button v-for="d in domains" :key="d.key" type="button" class="chip shrink-0" :aria-pressed="domain?.key === d.key" @click="set({ domain: d.key })">{{ d.label }}</button>
        </div>
        <div role="group" aria-label="節奏" class="-mx-4 flex items-center gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          <button type="button" class="chip shrink-0" :aria-pressed="!pace" @click="set({ pace: undefined })">不限節奏</button>
          <button v-for="p in paces" :key="p.name" type="button" class="chip shrink-0" :aria-pressed="pace?.name === p.name" @click="set({ pace: p.name })">{{ p.label }}</button>
          <p v-if="pace" class="shrink-0 pl-1 text-[15px] text-body">{{ pace.desc }}</p>
        </div>
      </section>

      <p role="status" class="sr-only">共 {{ list.length }} 位講師</p>
      <TransitionGroup v-if="list.length" name="list" tag="section" aria-label="講師" class="relative mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3 xl:gap-6">
        <InstructorTile v-for="n in list" :key="n" :name="n" />
      </TransitionGroup>
      <section v-else class="panel mt-5 text-center">
        <p class="text-[17px] text-ink">{{ domain.label }}沒有「{{ pace.label }}」的講師。</p>
        <button type="button" class="btn btn-soft mt-4" @click="set({ pace: undefined })">看{{ spaced(domain.label) }}的全部講師</button>
      </section>

      <section class="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5 rounded-[28px] bg-white px-6 py-7 shadow-sm md:px-10">
        <div class="min-w-0 flex-1 basis-[300px]">
          <h2 class="text-[23px] text-ink">還是不知道選誰？</h2>
          <p class="mt-1 text-[16px] leading-[1.7] text-body">回答幾題，全部課程會依適配度排好，再看看排在前面的那幾門是誰教的。</p>
        </div>
        <router-link :to="{ name: 'search', query: { by: 'match' } }" class="btn btn-primary">幫我比對課程</router-link>
      </section>
      <p class="mt-6 text-[14px] leading-[1.7] text-mute">講師是示範角色：姓名與介紹是虛構的，照片由 AI 產生，不是真實人物。</p>
    </main>
    <Footer />
  </div>
</template>
