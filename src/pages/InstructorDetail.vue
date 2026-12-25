<script setup>
import { computed, ref, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import BackLink from '../components/common/BackLink.vue'
import CatArt from '../components/common/CatArt.vue'
import FitRing from '../components/common/FitRing.vue'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import InstructorAvatar from '../components/common/InstructorAvatar.vue'
import LevelDots from '../components/common/LevelDots.vue'
import CourseList from '../components/search/CourseList.vue'
import { useFit } from '../composables/useFit.js'
import { getCourse, levels } from '../data/courses.js'
import { getDomain } from '../data/domains.js'
import { getInstructor, instructorById, instructorNames, instructorPhoto, instructorStats, paces } from '../data/instructors.js'
import { scrollWay } from '../utils/motion.js'

const route = useRoute()
const teacher = computed(() => instructorById(route.params.id))
watchEffect(() => { if (route.name === 'instructor' && teacher.value) document.title = `講師 ${teacher.value.name}｜學易點` })

const stats = computed(() => instructorStats(teacher.value.name))
const fields = computed(() => stats.value.domains.map((d) => getDomain(d)))
const theme = computed(() => ({ ...fields.value[0].theme, color: fields.value[0].color }))
const start = computed(() => getCourse(teacher.value.start))
/* 名言只在標點後面換行 */
const quote = computed(() => `「${teacher.value.quote}」`.split(/(?<=，)/))
const facts = computed(() => [
  { icon: 'stack-duotone', label: `${stats.value.courses.length} 門課` },
  { icon: 'clock-duotone', label: `共 ${stats.value.hours} 小時` },
  { icon: 'star-duotone', label: `平均 ${stats.value.rating}（示範）` }
])

const easy = computed(() => stats.value.courses.filter((c) => !c.requires.length))
const toProject = computed(() => stats.value.byLevel.length === levels.length)

/* 做過選課診斷的人：直接說這位講師的哪一門最適合 */
const { hasPrefs, rank } = useFit()
const ranking = computed(() => (hasPrefs.value ? rank(stats.value.courses) : null))
const best = computed(() => ranking.value?.items.find((i) => i.fit) || null)

/* 同領域的其他講師；只有一位的領域，改列教法節奏相同的人 */
const others = computed(() => {
  const rest = instructorNames.filter((n) => n !== teacher.value.name)
  const same = rest.filter((n) => instructorStats(n).domains.some((d) => stats.value.domains.includes(d)))
  return same.length ? { title: '同領域的其他講師', list: same } : { title: '節奏相近的講師', list: rest.filter((n) => getInstructor(n).pace === teacher.value.pace).slice(0, 3) }
})

const list = ref(null)
const showCourses = () => list.value.scrollIntoView({ behavior: scrollWay() })
</script>

<template>
  <div class="flex min-h-screen flex-col bg-page pt-24">
    <Header />
    <main v-if="teacher" :key="teacher.id" class="mx-auto w-full max-w-[1280px] flex-1 px-4 md:px-6">
      <BackLink :to="{ name: 'instructors' }" :from="['home', 'search', 'courseDetail']" class="btn-ghost" />

      <!-- 是誰、怎麼教 -->
      <section class="relative mt-4 overflow-hidden rounded-[28px] md:rounded-[36px] md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]" :style="{ background: theme.light }">
        <span aria-hidden="true" class="absolute -right-16 top-10 size-[560px] rounded-full bg-white/50 max-md:-right-24 max-md:top-auto max-md:-bottom-24 max-md:size-[420px]"></span>
        <div class="relative px-6 pt-8 md:py-12 md:pl-12 md:pr-4 lg:py-14">
          <p class="flex flex-wrap items-center gap-2 font-display text-[13px] leading-[18px] text-ink">
            <span v-for="f in fields" :key="f.key" class="rounded-full bg-white px-3 py-1.5">{{ f.label }}</span>
            <span class="rounded-full bg-white/60 px-3 py-1.5">示範講師</span>
          </p>
          <h1 class="mt-5 text-[40px] font-black leading-[1.2] text-ink md:text-[56px]">{{ teacher.name }}</h1>
          <p class="mt-1.5 text-[17px] text-body">擅長 {{ teacher.focus }}</p>
          <p class="mt-6 max-w-[520px] font-display text-[22px] leading-[1.55] md:text-[27px]" :style="{ color: theme.ink }"><span v-for="part in quote" :key="part" class="inline-block">{{ part }}</span></p>
          <p class="mt-3 max-w-[540px] text-[16px] leading-[1.85] text-ink md:text-[17px]">{{ teacher.about }}</p>
          <ul class="mt-5 flex flex-wrap gap-x-6 gap-y-2.5 text-[15px] text-ink">
            <li v-for="f in facts" :key="f.label" class="flex items-center gap-2"><AppIcon :name="f.icon" class="text-[22px]" :style="{ color: theme.ink }" />{{ f.label }}</li>
          </ul>
          <div class="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <button type="button" class="btn btn-primary btn-lg max-sm:w-full" @click="showCourses">看{{ teacher.name }}的 {{ stats.courses.length }} 門課</button>
            <router-link :to="{ name: 'coursePlayer', params: { id: start.id }, query: { lesson: 1 } }" class="group inline-flex min-h-11 items-center gap-2.5 font-display text-[16px] text-ink">
              <span class="grid size-11 place-items-center rounded-full bg-white text-[15px] text-brand shadow-sm transition-transform duration-300 ease-(--ease-spring) group-hover:scale-112"><AppIcon name="play-fill" /></span>先免費試看一章
            </router-link>
          </div>
        </div>
        <div class="relative self-end max-md:-mt-2">
          <img :src="instructorPhoto(teacher.name)" :alt="`示範講師${teacher.name}的照片（AI 產生）`" width="640" height="720" decoding="async" draggable="false" class="portrait mx-auto block w-[112%] max-w-[520px] max-md:w-[330px]" />
        </div>
      </section>

      <div class="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-6">
        <!-- 一章怎麼上：一步一個點，連成一條線 -->
        <section aria-labelledby="how" class="panel">
          <h2 id="how" class="panel-title">一章通常這樣上</h2>
          <ol class="mt-6 grid gap-6 sm:grid-cols-3 sm:gap-4">
            <li v-for="(s, i) in teacher.steps" :key="s" class="relative max-sm:pl-14">
              <span v-if="i < teacher.steps.length - 1" aria-hidden="true" class="absolute max-sm:-bottom-7 max-sm:left-[18px] max-sm:top-8 max-sm:w-1 sm:left-8 sm:right-[-18px] sm:top-[18px] sm:h-1" :style="{ background: theme.light }"></span>
              <span aria-hidden="true" class="grid size-10 place-items-center rounded-full font-display text-[18px] text-white max-sm:absolute max-sm:left-0 max-sm:top-0 sm:relative" :style="{ background: theme.color }">{{ i + 1 }}</span>
              <p class="text-balance text-[17px] leading-[1.6] text-ink max-sm:pt-1.5 sm:mt-3 sm:pr-3">{{ s }}</p>
            </li>
          </ol>
          <div class="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3 border-t-2 border-dotted border-line pt-5 text-[15px]">
            <span class="text-mute">節奏</span>
            <span class="flex rounded-full bg-sunken p-1"><span v-for="p in paces" :key="p.name" class="rounded-full px-3.5 py-2 text-[14px] leading-none" :class="p.name === teacher.pace ? 'bg-white font-semibold text-ink shadow-sm' : 'text-mute'">{{ p.label }}</span></span>
            <span class="text-body">{{ paces.find((p) => p.name === teacher.pace).desc }}</span>
          </div>
        </section>

        <!-- 適不適合：不適合的人也指路 -->
        <section aria-labelledby="who" class="panel flex flex-col">
          <h2 id="who" class="panel-title">適合你嗎</h2>
          <ul class="mt-4 grid gap-2.5 text-pretty text-[17px] leading-[1.6] text-ink">
            <li class="flex gap-3"><AppIcon name="check-circle-duotone" class="mt-0.5 shrink-0 text-[24px] text-ok" />{{ teacher.suits }}</li>
            <li v-if="easy.length" class="flex gap-3"><AppIcon name="check-circle-duotone" class="mt-0.5 shrink-0 text-[24px] text-ok" />{{ easy.length === stats.courses.length ? '每一門都' : `有 ${easy.length} 門` }}不需要先修，可以直接開始</li>
            <li v-if="toProject" class="flex gap-3"><AppIcon name="check-circle-duotone" class="mt-0.5 shrink-0 text-[24px] text-ok" />從基礎一路到實戰，都有課可以接著上</li>
          </ul>
          <router-link v-if="best" :to="{ name: 'courseDetail', params: { id: best.course.id } }" class="group mt-4 flex items-center gap-4 rounded-[20px] bg-page p-4 transition-colors hover:bg-brand-soft">
            <FitRing :percent="best.fit.percent" :size="52" />
            <span class="min-w-0 flex-1 text-[14px] text-mute">依你的選課條件，最適合的是<b class="mt-0.5 block font-display text-[17px] font-normal leading-[1.4] text-ink">{{ best.course.title }}</b></span>
            <AppIcon name="caret-right" class="text-mute transition-transform group-hover:translate-x-1" />
          </router-link>
          <div class="mt-auto pt-5">
            <router-link :to="{ name: 'instructor', params: { id: getInstructor(teacher.instead.name).id } }" class="group flex items-center gap-4 border-t-2 border-dotted border-line pt-5">
              <InstructorAvatar :name="teacher.instead.name" class="size-14" />
              <span class="min-w-0 flex-1 text-[15px] leading-[1.6] text-body">{{ teacher.instead.text }}？<b class="block font-semibold text-ink underline decoration-line-strong underline-offset-4 group-hover:decoration-brand">可以看看{{ teacher.instead.name }}的課</b></span>
              <AppIcon name="caret-right" class="text-mute transition-transform group-hover:translate-x-1" />
            </router-link>
          </div>
        </section>
      </div>

      <section ref="list" aria-label="開設的課程" class="pt-10">
        <h2 class="text-[27px] text-ink md:text-[32px]">{{ teacher.name }}的課</h2>
        <div v-for="l in stats.byLevel" :key="l.name" class="mt-7">
          <h3 class="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[20px] text-ink"><LevelDots :level="l.name" class="text-brand" />{{ l.name }}<span class="font-sans text-[15px] font-normal text-body">{{ l.desc }}</span></h3>
          <CourseList :courses="l.courses" :top-id="ranking?.top" row />
        </div>
      </section>

      <section v-if="others.list.length" aria-labelledby="others" class="pt-12">
        <h2 id="others" class="text-[23px] text-ink">{{ others.title }}</h2>
        <ul class="mt-4 grid gap-3 sm:grid-cols-2" :class="others.list.length === 4 ? 'xl:grid-cols-4' : 'lg:grid-cols-3'">
          <li v-for="n in others.list" :key="n">
            <router-link :to="{ name: 'instructor', params: { id: getInstructor(n).id } }" class="group flex h-full items-center gap-4 rounded-[22px] bg-white p-4 shadow-sm transition-[transform,box-shadow] duration-300 ease-(--ease-out) hover:-translate-y-1 hover:shadow-md">
              <InstructorAvatar :name="n" class="size-16" />
              <span class="min-w-0 flex-1"><b class="block font-display text-[18px] font-normal text-ink">{{ n }}</b><span class="block text-[14px] leading-[1.5] text-body">{{ getInstructor(n).focus }}</span></span>
              <AppIcon name="caret-right" class="text-mute transition-transform group-hover:translate-x-1" />
            </router-link>
          </li>
        </ul>
      </section>
      <p class="mt-8 text-[14px] leading-[1.7] text-mute">講師是示範角色：姓名與介紹是虛構的，照片由 AI 產生，不是真實人物。</p>
    </main>

    <main v-else class="mx-auto w-full max-w-[720px] flex-1 px-4">
      <section class="panel mt-6 pb-12! text-center">
        <CatArt pose="void" class="mx-auto mb-3 w-[240px]" />
        <h1 class="text-[22px] text-ink">找不到這位講師</h1>
        <router-link :to="{ name: 'instructors' }" class="btn btn-primary mt-5">看全部講師</router-link>
      </section>
    </main>
    <Footer />
  </div>
</template>

<style scoped>
.portrait { animation: rise 0.7s var(--ease-out) backwards; }
@keyframes rise { from { opacity: 0; transform: translateY(6%); } }
</style>
