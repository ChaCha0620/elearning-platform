<script setup>
import { computed, onMounted, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import { useAuth } from '../composables/useAuth.js'
import { useFinalStep } from '../composables/useFinalStep.js'
import { useToast } from '../composables/useToast.js'
import { useLearningStore } from '../stores/learning.js'
import { formatDate } from '../utils/format.js'

const route = useRoute()
const learning = useLearningStore()
const { userName } = useAuth()
const cert = computed(() => learning.certificate(route.params.id))
const { finalOf } = useFinalStep()
/* 存成 PDF 時，分頁標題就是預設檔名 */
watchEffect(() => { if (route.name === 'certificate' && cert.value) document.title = `完課證書-${cert.value.course.title}` })
const print = () => window.print()
/* 已經在看證書了，「查看證書」的提示就不用再留著 */
const { dismissGroup } = useToast()
onMounted(() => dismissGroup('certificate'))
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#F8F9FA] pt-20 print:bg-white print:pt-0">
    <Header class="no-print" />
    <main class="mx-auto w-full max-w-[900px] flex-1 px-4 py-8 md:py-12">
      <div class="no-print mb-5 flex items-center justify-between">
        <router-link :to="{ name: 'courseDetail', params: { id: route.params.id } }" class="inline-flex min-h-9 items-center text-[13px] font-medium text-[#555] hover:text-[#111]">
          <i class="fa-solid fa-chevron-left mr-1 text-[11px]"></i>返回課程
        </router-link>
        <button v-if="cert" class="btn" @click="print"><i class="fa-solid fa-print"></i>列印 / 存成 PDF</button>
      </div>
      <article v-if="cert" class="border-[10px] border-[#1B3A5C] bg-white p-2">
        <div class="border border-[#C8A451] px-6 py-12 text-center md:px-16 md:py-16">
          <p class="flex items-center justify-center gap-2.5 text-[24px] font-extrabold tracking-[-0.4px] text-[#111]"><img src="/image.png" alt="" class="h-10 w-auto" /><span>學易點<span class="text-[#1B3A5C]">.</span></span></p>
          <h1 class="mt-6 text-[30px] font-black tracking-[8px] text-[#1B3A5C] md:text-[40px]">完課證書</h1>
          <p class="mt-8 text-[15px] text-[#555]">茲證明</p>
          <p class="mt-3 text-[28px] font-black text-[#111]">{{ userName }}</p>
          <p class="mt-5 text-[15px] text-[#555]">已完成以下課程的全部章節<template v-if="cert.by">，並{{ cert.by === 'work' ? '繳交專案成果' : '通過結業測驗' }}</template></p>
          <p class="mx-auto mt-3 max-w-[560px] text-[22px] font-black leading-8 text-[#1B3A5C]">{{ cert.course.title }}</p>
          <p class="mt-2 text-[13px] text-[#666]">{{ cert.course.totalChapters }} 個章節 · {{ cert.course.totalHours }} 小時 · {{ cert.course.level }}</p>
          <div class="mt-12 flex flex-wrap justify-between gap-4 border-t border-[#E4E6EA] pt-5 text-left text-[13px] text-[#555]">
            <span>核發日期<b class="mt-1 block text-[#111]">{{ formatDate(cert.issuedAt) }}</b></span>
            <span>證書編號<b class="mt-1 block text-[#111]">{{ cert.no }}</b></span>
            <span>授課講師<b class="mt-1 block text-[#111]">{{ cert.course.instructor }}</b></span>
          </div>
          <p class="mt-6 text-[12px] text-[#666]">本證書由作品展示網站產生，非正式學歷或職業資格證明。</p>
        </div>
      </article>
      <section v-else class="panel py-14 text-center">
        <h1 class="text-[20px] font-black text-[#111]">還沒有這門課的證書</h1>
        <p class="mt-2 text-[14px] text-[#666]">上完全部章節，再{{ finalOf(route.params.id).type === 'work' ? '繳交專案成果' : '通過結業測驗' }}就會核發。</p>
        <router-link :to="{ name: 'courseDetail', params: { id: route.params.id } }" class="btn mt-5">查看課程進度</router-link>
      </section>
    </main>
    <Footer class="no-print" />
  </div>
</template>
