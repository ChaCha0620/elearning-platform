<script setup>
import { computed, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import { useAuth } from '../composables/useAuth.js'
import { getCourse, levelRank } from '../data/courses.js'
import { useLearningStore } from '../stores/learning.js'
import { useProfileStore } from '../stores/profile.js'
import { mainSkills, skillLabel } from '../utils/fit.js'
import { formatDate } from '../utils/format.js'

/** 作品集：把交過的作品排成一份可以列印或存成 PDF 的文件 */
const learning = useLearningStore()
const profile = useProfileStore()
const route = useRoute()
const { userName } = useAuth()
const book = computed(() => profile.portfolio)

/* 實戰的作品最能代表能力，排在最前面；同一級的新作品在前 */
const works = computed(() => learning.works.filter((w) => w.submission)
  .sort((a, b) => levelRank(b.course.level) - levelRank(a.course.level) || b.submission.submittedAt.localeCompare(a.submission.submittedAt)))
const shown = computed(() => works.value.filter((w) => !book.value.hidden.includes(w.key)))
function toggle(key) {
  const { hidden } = book.value
  book.value.hidden = hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key]
}

const skillsOf = (w) => mainSkills(getCourse(w.course.id)).slice(0, 3).map((s) => skillLabel(s.id))
const certs = computed(() => learning.enrolledCourses.map((c) => learning.certificate(c.id)).filter(Boolean)
  .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)))

/* 聯絡方式是信箱或網址時可以點 */
const contactHref = computed(() => {
  const text = book.value.contact.trim()
  if (/^https?:\/\/\S+$/.test(text)) return text
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) ? `mailto:${text}` : ''
})
/* 存成 PDF 時，分頁標題就是預設檔名 */
watchEffect(() => { if (route.name === 'portfolio') document.title = `${userName.value}的作品集` })
const print = () => window.print()
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#F8F9FA] pt-20 print:block print:min-h-0 print:bg-white print:pt-0">
    <Header class="no-print" />
    <main class="mx-auto w-full max-w-[900px] flex-1 px-4 py-8 md:py-12 print:max-w-none print:p-0">
      <div class="no-print mb-5 flex items-center justify-between gap-3">
        <router-link :to="{ name: 'achievements', query: { tab: 'works' } }" class="inline-flex min-h-9 items-center text-[13px] font-medium text-[#555] hover:text-[#111]">
          <i class="fa-solid fa-chevron-left mr-1 text-[11px]"></i>返回我的作品
        </router-link>
        <button v-if="shown.length" type="button" class="btn" @click="print"><i class="fa-solid fa-print"></i>列印 / 存成 PDF</button>
      </div>

      <section v-if="!works.length" class="panel py-14 text-center">
        <h1 class="text-[20px] font-black text-[#111]">還沒有可以放進作品集的作品</h1>
        <p class="mt-2 text-[14px] text-[#666]">先交一件作品，這裡就會自動排成一份作品集。</p>
        <router-link :to="{ name: 'achievements', query: { tab: 'works' } }" class="btn mt-5">去我的作品</router-link>
      </section>

      <template v-else>
        <section aria-labelledby="book-settings" class="no-print panel mb-6">
          <h2 id="book-settings" class="panel-title">作品集內容</h2>
          <div class="mt-3 grid gap-3 sm:grid-cols-2">
            <label class="text-[13px] font-medium text-[#555]">一句話介紹自己
              <input v-model="book.intro" maxlength="80" class="field mt-1.5" placeholder="例如：會寫前端的 UI 設計師" />
            </label>
            <label class="text-[13px] font-medium text-[#555]">聯絡方式
              <input v-model="book.contact" maxlength="80" class="field mt-1.5" placeholder="信箱或個人網站" />
            </label>
          </div>
          <fieldset v-if="works.length > 1" class="mt-4">
            <legend class="text-[13px] font-medium text-[#555]">要放哪些作品</legend>
            <div class="mt-1 flex flex-wrap gap-x-5">
              <label v-for="w in works" :key="w.key" class="flex min-h-9 cursor-pointer items-center gap-2 text-[13px] text-[#333]">
                <input type="checkbox" class="size-4 accent-[#1B3A5C]" :checked="!book.hidden.includes(w.key)" @change="toggle(w.key)" />{{ w.title }}
              </label>
            </div>
          </fieldset>
        </section>

        <article class="border border-[#E4E6EA] bg-white px-6 py-9 md:px-14 md:py-14 print:border-0 print:p-0">
          <header class="flex items-start justify-between gap-6 border-b-2 border-[#1B3A5C] pb-6">
            <div class="min-w-0">
              <p class="text-[12px] font-semibold tracking-[1.1px] text-[#3672B5]">作品集</p>
              <h1 class="mt-1 break-words text-[32px] font-black leading-tight tracking-[-0.6px] text-[#111] md:text-[40px]">{{ userName }}</h1>
              <p v-if="book.intro.trim()" class="mt-2 text-[16px] leading-6 text-[#444]">{{ book.intro }}</p>
              <p v-if="book.contact.trim()" class="mt-1 break-all text-[14px] text-[#555]"><a v-if="contactHref" :href="contactHref" class="text-[#2D5F97] underline underline-offset-2">{{ book.contact }}</a><template v-else>{{ book.contact }}</template></p>
            </div>
            <p class="flex shrink-0 items-center gap-2 text-[15px] font-extrabold text-[#111]"><img src="/image.png" alt="" class="h-7 w-auto" /><span>學易點<span class="text-[#1B3A5C]">.</span></span></p>
          </header>

          <section v-for="w in shown" :key="w.key" class="break-inside-avoid border-b border-[#E4E6EA] py-8">
            <div class="grid gap-x-8 gap-y-4" :class="w.submission.image && 'md:grid-cols-[260px_1fr] print:grid-cols-[220px_1fr]'">
              <img v-if="w.submission.image" :src="w.submission.image" :alt="`${w.title}的畫面`" class="w-full rounded-lg border border-[#E4E6EA]" />
              <div class="min-w-0">
                <h2 class="text-[20px] font-extrabold leading-7 text-[#111]">{{ w.title }}</h2>
                <p class="mt-1 text-[13px] text-[#666]">{{ w.course.level }} · {{ w.course.title.replace(/^實戰：/, '') }} · {{ formatDate(w.submission.submittedAt) }}</p>
                <p class="mt-3 whitespace-pre-line break-words text-[15px] leading-7 text-[#333]">{{ w.submission.text }}</p>
                <p class="mt-3 flex flex-wrap gap-1.5"><span v-for="s in skillsOf(w)" :key="s" class="rounded border border-[#C9D8E8] px-2 py-0.5 text-[12px] font-medium text-[#1B3A5C]">{{ s }}</span></p>
                <p v-if="w.submission.link" class="mt-3 text-[13px]"><a :href="w.submission.link" target="_blank" rel="noopener noreferrer" class="break-all text-[#2D5F97] underline underline-offset-2">{{ w.submission.link }}</a></p>
              </div>
            </div>
          </section>
          <p v-if="!shown.length" class="py-12 text-center text-[14px] text-[#666]">上面沒有勾選任何作品。</p>

          <section v-if="certs.length" class="break-inside-avoid pt-8">
            <h2 class="text-[16px] font-extrabold text-[#111]">完成的課程</h2>
            <ul class="mt-3 text-[13px] leading-6 text-[#444]">
              <li v-for="c in certs" :key="c.no" class="flex flex-wrap justify-between gap-x-4 border-b border-[#F0F2F5] py-1.5"><span>{{ c.course.title }}（{{ c.course.level }}）</span><span class="text-[#666]">{{ formatDate(c.issuedAt) }} · {{ c.no }}</span></li>
            </ul>
          </section>
          <p class="mt-8 text-[12px] text-[#666]">由作品展示網站「學易點」整理；證書編號只供站內查閱，不是正式的資格證明。</p>
        </article>
      </template>
    </main>
    <Footer class="no-print" />
  </div>
</template>
