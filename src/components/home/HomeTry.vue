<script setup>
import { useRouter } from 'vue-router'
import { useToast } from '../../composables/useToast.js'
import { DEMO_ID } from '../../stores/auth.js'
import { enterAccount } from '../../stores/session.js'

const router = useRouter()
const { toast } = useToast()

function tryDemo() {
  enterAccount(DEMO_ID)
  toast('已用示範帳號登入')
  router.push({ name: 'overview' })
}
</script>

<template>
  <section class="bg-[#0D2238] text-white">
    <div class="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-10 gap-y-6 px-4 py-14 md:px-10 lg:px-16 lg:py-16">
      <div>
        <h2 class="text-[clamp(24px,2.6vw,34px)] font-black leading-[1.35]">想先看看學到一半的樣子？</h2>
        <p class="mt-2 text-[15px] leading-[1.8] text-white/75">示範帳號裡有課程進度、課表與筆記。這是作品展示，課程為示範資料，結帳不會扣款。</p>
      </div>
      <button type="button" class="btn !bg-white !px-6 !py-3.5 !text-[15px] !text-[#0D2238] hover:!bg-[#E6EEF6]" @click="tryDemo">用示範帳號逛逛</button>
    </div>
  </section>
</template>
