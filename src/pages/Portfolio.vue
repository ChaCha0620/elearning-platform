<script setup>
import { computed, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import BackLink from '../components/common/BackLink.vue'
import CatArt from '../components/common/CatArt.vue'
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
  <div class="flex min-h-screen flex-col bg-page pt-20 print:block print:min-h-0 print:bg-white print:pt-0">
    <Header class="no-print" />
    <main class="mx-auto w-full max-w-[980px] flex-1 px-4 py-8 md:py-10 print:max-w-none print:p-0">
      <div class="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <BackLink :to="{ name: 'achievements', query: { tab: 'works' } }" class="btn-light" />
        <button v-if="shown.length" type="button" class="btn btn-primary" @click="print"><AppIcon name="printer" />列印 / 存成 PDF</button>
      </div>

      <section v-if="!works.length" class="panel pb-12! text-center">
        <CatArt pose="type" class="mx-auto mb-3 w-[240px]" />
        <h1 class="text-[24px] text-ink">還沒有可以放進作品集的作品</h1>
        <p class="mt-2 text-[16px] text-body">先交一件作品，這裡就會自動排成一份作品集。</p>
        <router-link :to="{ name: 'achievements', query: { tab: 'works' } }" class="btn btn-primary mt-6">去我的作品</router-link>
      </section>

      <template v-else>
        <section aria-labelledby="book-settings" class="no-print panel mb-6">
          <h2 id="book-settings" class="panel-title">作品集內容</h2>
          <p class="mt-1 text-[15px] text-body">改了會自動儲存，下面就是印出來的樣子。</p>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <label class="text-[15px] font-semibold text-ink">一句話介紹自己
              <input v-model="book.intro" maxlength="80" class="field mt-1.5 font-normal" placeholder="例如：會寫前端的 UI 設計師" />
            </label>
            <label class="text-[15px] font-semibold text-ink">聯絡方式
              <input v-model="book.contact" maxlength="80" class="field mt-1.5 font-normal" placeholder="信箱或個人網站" />
            </label>
          </div>
          <fieldset v-if="works.length > 1" class="mt-5">
            <legend class="text-[15px] font-semibold text-ink">要放哪些作品</legend>
            <div class="mt-2.5 flex flex-wrap gap-2">
              <label v-for="w in works" :key="w.key" class="flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-[15px] transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand" :class="book.hidden.includes(w.key) ? 'bg-sunken text-body' : 'bg-brand-soft font-semibold text-brand-deep'">
                <input type="checkbox" class="sr-only" :checked="!book.hidden.includes(w.key)" @change="toggle(w.key)" /><AppIcon :name="book.hidden.includes(w.key) ? 'plus' : 'check'" class="text-[15px]" />{{ w.title }}
              </label>
            </div>
          </fieldset>
        </section>

        <!-- 這一塊就是印出來的樣子 -->
        <article class="overflow-hidden rounded-[28px] bg-white px-6 py-9 shadow-sm md:px-16 md:py-16 print:rounded-none print:p-0 print:shadow-none">
          <header class="flex items-start justify-between gap-6">
            <div class="min-w-0">
              <p class="text-[15px] text-mute">作品集</p>
              <h1 class="break-words text-[42px] leading-[1.2] text-ink md:text-[60px]">{{ userName }}<span class="text-brand">.</span></h1>
              <p v-if="book.intro.trim()" class="mt-3 text-[19px] leading-[1.6] text-ink">{{ book.intro }}</p>
              <p v-if="book.contact.trim()" class="mt-1 break-all text-[16px] text-body"><a v-if="contactHref" :href="contactHref" class="text-brand-deep underline underline-offset-4">{{ book.contact }}</a><template v-else>{{ book.contact }}</template></p>
            </div>
            <p class="flex shrink-0 items-center gap-2 font-display text-[18px] text-ink"><img src="/image.png" alt="" class="h-9 w-auto" /><span>學易點<span class="text-brand">.</span></span></p>
          </header>

          <!-- 一件作品一個點，連成一條線 -->
          <div v-if="shown.length" class="mt-10 grid gap-12 border-l-[3px] border-brand pl-7 md:pl-11 print:ml-2.5 print:gap-9 print:pl-8">
            <section v-for="w in shown" :key="w.key" class="relative break-inside-avoid">
              <span class="absolute -left-[38px] top-2 size-[18px] rounded-full border-4 border-white bg-brand ring-3 ring-brand [print-color-adjust:exact] md:-left-[54px] print:-left-[42px]" aria-hidden="true"></span>
              <h2 class="text-[25px] leading-[1.35] text-ink">{{ w.title }}</h2>
              <p class="mt-1 text-[15px] text-mute">{{ w.course.level }}・{{ w.course.title }}・{{ formatDate(w.submission.submittedAt) }}</p>
              <img v-if="w.submission.image" :src="w.submission.image" :alt="`${w.title}的畫面`" class="mt-4 max-h-[420px] w-full rounded-[18px] bg-sunken object-contain print:max-h-[240px]" />
              <p class="mt-3.5 whitespace-pre-line break-words text-[17px] leading-[1.8] text-body">{{ w.submission.text }}</p>
              <p class="mt-3.5 flex flex-wrap gap-2"><span v-for="s in skillsOf(w)" :key="s" class="rounded-full bg-sunken px-3.5 py-1.5 text-[14px] text-ink print:border print:border-line-strong">{{ s }}</span></p>
              <p v-if="w.submission.link" class="mt-3.5 text-[15px]"><a :href="w.submission.link" target="_blank" rel="noopener noreferrer" class="break-all text-brand-deep underline underline-offset-4">{{ w.submission.link }}</a></p>
            </section>
          </div>
          <p v-else class="py-14 text-center text-[16px] text-mute">上面沒有勾選任何作品。</p>

          <section v-if="certs.length" class="mt-12 break-inside-avoid">
            <h2 class="text-[21px] text-ink">完成的課程</h2>
            <ul class="mt-3 divide-y divide-line text-[15px] text-body">
              <li v-for="c in certs" :key="c.no" class="flex flex-wrap justify-between gap-x-4 py-2.5"><span class="font-semibold text-ink">{{ c.course.title }}<span class="ml-2 font-normal text-mute">{{ c.course.level }}</span></span><span class="text-mute">{{ formatDate(c.issuedAt) }}・{{ c.no }}</span></li>
            </ul>
          </section>
          <p class="mt-10 text-[13px] text-mute">由作品展示網站「學易點」整理；證書編號只供站內查閱，不是正式的資格證明。</p>
        </article>
      </template>
    </main>
    <Footer class="no-print" />
  </div>
</template>
