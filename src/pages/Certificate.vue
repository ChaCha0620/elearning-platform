<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import CatMark from '../components/common/CatMark.vue'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import PhraseText from '../components/common/PhraseText.js'
import { useAuth } from '../composables/useAuth.js'
import { getStation } from '../data/learningPaths.js'
import { useLearningStore } from '../stores/learning.js'
import { formatDate } from '../utils/format.js'

const route = useRoute()
const learning = useLearningStore()
const { userName } = useAuth()
const cert = computed(() => learning.certificate(route.params.id))
const print = () => window.print()
</script>

<template>
  <div class="flex min-h-screen flex-col bg-paper pt-16 print:bg-white print:pt-0">
    <Header />
    <main class="mx-auto w-full max-w-[960px] flex-1 px-5 pb-20 pt-6 md:pt-10">
      <div class="no-print mb-5 flex items-center justify-between">
        <router-link :to="{ name: 'courseDetail', params: { id: route.params.id } }" class="text-ink-2 hover:text-ink hover:underline"><i class="fa-solid fa-arrow-left mr-2 text-note"></i>返回課程</router-link>
        <button v-if="cert" type="button" class="btn" @click="print">列印或存成 PDF</button>
      </div>

      <!-- 走到終點站的證書：線的顏色是課程所屬的路線 -->
      <article v-if="cert" class="relative overflow-hidden bg-white px-6 pb-10 pt-10 shadow-float md:px-16 md:pb-14 md:pt-14 print:shadow-none" :style="{ '--line': getStation(cert.course.id).color }">
        <p class="flex items-center gap-2.5 font-title text-lead font-bold"><CatMark class="h-9 w-auto" />學易點</p>
        <h1 class="mt-10 display">完課證書</h1>
        <p class="mt-8 text-ink-2">茲證明</p>
        <p class="display">{{ userName }}</p>
        <p class="mt-3 text-ink-2">已完成以下課程的全部章節<template v-if="learning.quizzes[cert.course.id]?.passedAt">，並通過結業測驗</template></p>
        <div class="terminus mt-8"><b class="font-title text-h2 leading-[1.4]"><PhraseText :text="cert.course.title" /></b><span class="mt-1 block text-ink-2">{{ cert.course.totalChapters }} 個章節・{{ cert.course.totalHours }} 小時・{{ cert.course.level }}</span></div>
        <dl class="mt-12 grid gap-4 sm:grid-cols-3">
          <div><dt class="text-note text-ink-3">核發日期</dt><dd class="font-bold">{{ formatDate(cert.issuedAt) }}</dd></div>
          <div><dt class="text-note text-ink-3">證書編號</dt><dd class="font-bold">{{ cert.no }}</dd></div>
          <div><dt class="text-note text-ink-3">授課講師</dt><dd class="font-bold">{{ cert.course.instructor }}</dd></div>
        </dl>
        <p class="mt-8 text-note text-ink-3">本證書由作品展示網站產生，非正式學歷或職業資格證明。</p>
      </article>

      <section v-else>
        <h1 class="page-title">還沒有這門課的證書</h1>
        <p class="page-desc">上完全部章節並通過結業測驗後就會核發。</p>
        <router-link :to="{ name: 'courseDetail', params: { id: route.params.id } }" class="btn mt-6">查看課程進度</router-link>
      </section>
    </main>
    <Footer />
  </div>
</template>

<style scoped>
article { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
/* 線從紙的左邊進來，停在終點 */
.terminus { position: relative; padding-left: 52px; }
.terminus::before { content: ''; position: absolute; right: calc(100% - 14px); top: 10px; width: 100vw; height: 12px; background: var(--line); }
.terminus::after { content: ''; position: absolute; left: 0; top: 0; width: 32px; height: 32px; border: 8px solid var(--line); border-radius: 50%; background: var(--color-sun); }
</style>
