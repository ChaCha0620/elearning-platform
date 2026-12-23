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
  <section class="on-ink bg-ink text-white">
    <div class="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-6 py-14 lg:py-16">
      <div>
        <h2 class="text-h2 md:text-h1">想先看看學到一半的樣子？</h2>
        <p class="mt-2 text-white/80">示範帳號裡有課程進度、課表與筆記。課程都是示範資料，結帳不會扣款。</p>
      </div>
      <button type="button" class="btn btn-sun btn-lg" @click="tryDemo">用示範帳號逛逛</button>
    </div>
  </section>
</template>
