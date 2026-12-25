<script setup>
import { computed, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import CatArt from '../components/common/CatArt.vue'
import CourseArt from '../components/common/CourseArt.vue'
import DotTrack from '../components/common/DotTrack.vue'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import MedalArt from '../components/common/MedalArt.vue'
import { useAuth } from '../composables/useAuth.js'
import { useFinalStep } from '../composables/useFinalStep.js'
import { getCourse } from '../data/courses.js'
import { getDomain } from '../data/domains.js'
import { useLearningStore } from '../stores/learning.js'
import { formatDate } from '../utils/format.js'

const route = useRoute()
const learning = useLearningStore()
const { userName } = useAuth()
const cert = computed(() => learning.certificate(route.params.id))
const { theme, color } = getDomain(getCourse(route.params.id)?.category) || getDomain('uiuxDesign')
const { finalOf } = useFinalStep()
/* 存成 PDF 時，分頁標題就是預設檔名 */
watchEffect(() => { if (route.name === 'certificate' && cert.value) document.title = `完課證書-${cert.value.course.title}` })
const print = () => window.print()
</script>

<template>
  <div class="flex min-h-screen flex-col bg-page pt-20 print:block print:min-h-0 print:bg-white print:pt-0">
    <Header class="no-print" />
    <main class="mx-auto w-full max-w-[1120px] flex-1 px-4 py-6 md:py-8 print:max-w-none print:p-0">
      <div class="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <router-link :to="{ name: 'courseDetail', params: { id: route.params.id } }" class="btn btn-light"><AppIcon name="arrow-left" />返回課程</router-link>
        <button v-if="cert" type="button" class="btn btn-primary" @click="print"><AppIcon name="printer" />列印 / 存成 PDF</button>
      </div>

      <article v-if="cert" class="cert relative overflow-hidden rounded-[32px] bg-white shadow-lg" :style="{ '--c': color, '--light': theme.light }">
        <span class="absolute -right-[12%] top-1/2 aspect-square w-[56%] -translate-y-1/2 rounded-full bg-(--light) max-md:-right-[30%] max-md:top-[190px] max-md:w-[110%]" aria-hidden="true"></span>

        <div class="relative grid h-full gap-x-6 md:grid-cols-[minmax(0,1fr)_38%]">
          <div class="flex flex-col px-6 pb-9 pt-7 max-md:order-last md:py-14 md:pl-16">
            <p class="flex items-center gap-2.5 font-display text-[22px] text-ink max-md:hidden"><img src="/image.png" alt="" class="h-11 w-auto" /><span>學易點<span class="text-brand">.</span></span></p>
            <h1 class="mt-auto text-[20px] leading-[1.4] text-ink md:pt-8 md:text-[24px]">完課證書</h1>
            <p class="break-words font-display text-[46px] leading-[1.25] text-ink md:text-[68px]">{{ userName }}<span class="text-(--c)">.</span></p>
            <p class="mt-3 text-[16px] leading-[1.7] text-body md:text-[17px]">已完成以下課程的全部章節<template v-if="cert.by">，並{{ cert.by === 'work' ? '繳交專案成果' : '通過結業測驗' }}</template></p>
            <p class="mt-1 text-balance font-display text-[25px] leading-[1.4] text-ink md:text-[32px]">{{ cert.course.title }}</p>
            <!-- 每一章都是一個點，上完就連成線 -->
            <DotTrack :groups="learning.unitProgress(cert.course.id)" color="var(--c)" :size="11" class="mt-4 max-w-[420px] gap-1!" aria-hidden="true" />
            <p class="mt-2.5 text-[15px] text-body">{{ cert.course.level }}・{{ cert.course.totalChapters }} 個章節・{{ cert.course.totalHours }} 小時</p>
            <dl class="mt-auto flex flex-wrap gap-x-10 gap-y-3 pt-9 text-[14px] text-mute">
              <div><dt>核發日期</dt><dd class="font-display text-[17px] text-ink">{{ formatDate(cert.issuedAt) }}</dd></div>
              <div><dt>授課講師</dt><dd class="font-display text-[17px] text-ink">{{ cert.course.instructor }}</dd></div>
              <div><dt>證書編號</dt><dd class="font-display text-[17px] text-ink">{{ cert.no }}</dd></div>
            </dl>
            <p class="mt-5 text-[13px] text-mute">本證書由作品展示網站產生，非正式學歷或職業資格證明。</p>
          </div>

          <!-- 徽章：課程主圖，外圈是一圈點 -->
          <div class="relative grid place-items-center max-md:pb-2 max-md:pt-8">
            <div class="seal relative aspect-square w-[86%] max-w-[380px] max-md:w-[250px]">
              <span class="beads" aria-hidden="true"></span>
              <CourseArt :course="getCourse(cert.course.id)" large eager class="emblem absolute! inset-[9%] rounded-full" />
              <MedalArt :index="4" class="absolute -bottom-[7%] -right-[4%] w-[40%]" />
            </div>
          </div>
        </div>
      </article>

      <section v-else class="panel pb-12! text-center">
        <CatArt pose="draw" class="mx-auto w-[240px]" />
        <h1 class="text-[26px] leading-[1.35] text-ink">還沒有這門課的證書</h1>
        <p class="mt-2 text-[16px] text-body">上完全部章節，再{{ finalOf(route.params.id).type === 'work' ? '繳交專案成果' : '通過結業測驗' }}就會核發。</p>
        <router-link :to="{ name: 'courseDetail', params: { id: route.params.id } }" class="btn btn-primary mt-6">查看課程進度</router-link>
      </section>
    </main>
    <Footer class="no-print" />
  </div>
</template>

<style scoped>
.cert { print-color-adjust: exact; }
/* 封面是橫的：放進圓形時整張縮進來，不裁掉兩側的東西 */
.emblem { box-shadow: 0 0 0 9px #fff; }
.emblem :deep(img) { object-fit: contain; transform: scale(1.14); }
.emblem :deep(.disc) { width: 100%; }
.beads { position: absolute; inset: 0; border: 12px dotted var(--c); border-radius: 50%; animation: turn 90s linear infinite; }
@keyframes turn { to { rotate: 360deg; } }

@media (min-width: 768px) {
  .cert { aspect-ratio: 1.46; }
}

/* 印成一張橫式 A4 */
@media print {
  @page certificate { size: A4 landscape; margin: 0; }
  .cert { page: certificate; width: 100%; height: 100vh; border-radius: 0; box-shadow: none; }
  .beads { animation: none; }
}
</style>
