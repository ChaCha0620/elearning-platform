<script setup>
import { DEMO_ID } from '../../stores/auth.js'
import { enterAccount } from '../../stores/session.js'
import { useAuth } from '../../composables/useAuth.js'
import { useToast } from '../../composables/useToast.js'
import { useRouter } from 'vue-router'

defineEmits(['open-quiz'])
const router = useRouter()
const { isLoggedIn } = useAuth()
const { toast } = useToast()

function tryDemo() {
  enterAccount(DEMO_ID)
  toast('已用示範帳號登入')
  router.push({ name: 'overview' })
}

const faqs = [
  { q: '這些課程是真的嗎？', a: '這是作品展示。課程名稱、講師、評分與學生數都是示範資料，每一章共用同一支示範影片。測驗計分、診斷、排課、進度與能力分數則是依你的操作即時計算。' },
  { q: '結帳會扣款嗎？', a: '不會。結帳流程只建立一筆模擬訂單，也不會要求輸入卡號。' },
  { q: '我的資料存在哪裡？', a: '只存在你現在用的瀏覽器，不會上傳。換裝置或清除瀏覽器資料後就看不到，也可以隨時在帳號設定下載或刪除。' },
  { q: '方向測驗怎麼算的？', a: '六個方向各有一張計分表，依你的背景、擅長能力、興趣與做事習慣加分，用同一套規則比較。結果會列出每一項加分的來源。' }
]
</script>

<template>
  <section class="mx-auto grid max-w-[1440px] gap-x-16 gap-y-10 px-4 py-16 md:px-10 lg:grid-cols-[1fr_1.6fr] lg:px-16 lg:py-24">
    <h2 class="home-title">開始之前，<br class="hidden lg:block">你可能想知道</h2>
    <div class="border-t border-[#D9DDE4]">
      <details v-for="f in faqs" :key="f.q" class="group border-b border-[#D9DDE4]">
        <summary class="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[17px] font-bold text-[#111] [&::-webkit-details-marker]:hidden">
          {{ f.q }}<i class="fa-solid fa-plus text-[14px] text-[#3672B5] transition-transform duration-200 group-open:rotate-45"></i>
        </summary>
        <p class="max-w-[40em] pb-6 text-[15px] leading-[1.9] text-[#555]">{{ f.a }}</p>
      </details>
    </div>
  </section>
  <section class="bg-[#0D2238] text-white">
    <div class="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-8 px-4 py-14 md:px-10 lg:px-16 lg:py-20">
      <h2 class="home-title !text-white">花 2 分鐘，<br class="sm:hidden">先知道往哪走。</h2>
      <div class="flex flex-wrap gap-3">
        <button type="button" class="btn !bg-white !px-6 !py-3.5 !text-[15px] !text-[#0D2238] hover:!bg-[#E6EEF6]" @click="$emit('open-quiz')">開始方向測驗</button>
        <button v-if="!isLoggedIn" type="button" class="btn !bg-white/12 !px-6 !py-3.5 !text-[15px] hover:!bg-white/20" @click="tryDemo">用示範帳號逛逛</button>
      </div>
    </div>
  </section>
</template>
