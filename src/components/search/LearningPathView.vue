<script setup>
import { computed } from 'vue'
import CourseList from './CourseList.vue'
import { courses } from '../../data/courses.js'
import { getDomain, learningPaths, getPathStats, pathPrice } from '../../data/learningPaths.js'
import { useCart } from '../../composables/useCart.js'

const props = defineProps({
  /** 課程領域，例：'前端開發 (Front-end)' */
  domain: { type: String, required: true }
})

const emit = defineEmits(['toggle', 'prereq'])
const { addToCart, isInCart, isOwned } = useCart()

const path = computed(() => learningPaths[props.domain])
const stats = computed(() => getPathStats(props.domain))
const domainInfo = computed(() => getDomain(props.domain))

const pathCourses = computed(() => courses.filter((c) => c.category === props.domain))
const moduleGroups = computed(() =>
  ['基礎', '進階', '實戰']
    .map((name) => ({ name, courses: pathCourses.value.filter((c) => c.module === name) }))
    .filter((g) => g.courses.length)
)

/* 路線上的項目如果就是一門課，直接連過去 */
const courseByTitle = new Map(courses.map((c) => [c.title, c.id]))
const plain = (text) => text.replace(/^[^\p{L}\p{N}]+/u, '')

const remaining = computed(() => pathCourses.value.filter((c) => !isOwned(c.id) && !isInCart(c.id)))

function addPath() {
  remaining.value.forEach((c) => addToCart(c.id, { price: pathPrice(c) }))
}
</script>

<template>
  <div class="space-y-10">
    <header class="grid items-start gap-6 lg:grid-cols-[1fr_300px]">
      <div>
        <nav aria-label="所在位置" class="text-[13px] text-[#555]">
          <router-link :to="{ name: 'search' }" class="hover:underline">課程大廳</router-link>
          <span class="mx-1.5 text-[#5F6673]">/</span>{{ path.breadcrumb[0] }}
        </nav>
        <h1 class="mt-3 whitespace-pre-line text-[28px] font-black leading-[1.3] tracking-[-0.02em] text-[#111] md:text-[36px]">{{ path.title }}</h1>
        <p class="mt-4 max-w-[38em] text-[15px] leading-[1.8] text-[#555]">{{ path.description }}</p>
        <p class="mt-4 text-[14px] font-semibold text-[#333]">{{ stats.count }} 門課・約 {{ stats.hours }} 小時・{{ stats.instructors }} 位講師・完課可領證書</p>
      </div>

      <section class="rounded-[16px] border border-[#E4E6EA] bg-white p-5">
        <h2 class="text-[13px] font-semibold text-[#555]">整條路徑一起買</h2>
        <p class="mt-1 text-[30px] font-black leading-tight tracking-[-0.03em] text-[#111]">{{ stats.bundlePrice }}</p>
        <p class="text-[13px] font-semibold text-[#1A5C3A]">比單買省 {{ stats.bundleSave }}</p>
        <button v-if="remaining.length" class="btn mt-4 w-full !py-3" @click="addPath">
          {{ remaining.length < stats.count ? `把其餘 ${remaining.length} 門加入購物車` : '整條加入購物車' }}
        </button>
        <p v-else class="mt-4 text-[13px] font-semibold text-[#1A5C3A]">✓ 這條路徑的課都已擁有或在購物車中</p>
        <p class="mt-2 text-[12px] text-[#5F6673]">也可以在下面一門一門挑。</p>
      </section>
    </header>

    <section v-if="path.roadmap">
      <h2 class="text-[20px] font-black tracking-[-0.02em] text-[#111]">怎麼學：{{ path.roadmap.length }} 個階段</h2>
      <ol class="mt-5">
        <li v-for="(step, idx) in path.roadmap" :key="idx" class="relative flex gap-4 pb-7 last:pb-0">
          <span v-if="idx < path.roadmap.length - 1" class="absolute bottom-0 left-[13px] top-7 w-[3px]" :style="{ background: domainInfo.color }"></span>
          <span class="relative mt-0.5 grid size-[29px] shrink-0 place-items-center rounded-full text-[13px] font-extrabold text-white" :style="{ background: domainInfo.color }">{{ idx + 1 }}</span>
          <div class="min-w-0">
            <h3 class="text-[16px] font-extrabold text-[#111]">{{ step.title }}</h3>
            <p class="mt-1 max-w-[46em] text-[14px] leading-[1.7] text-[#555]">{{ step.desc }}</p>
            <p class="mt-2.5 flex flex-wrap gap-x-2 gap-y-2">
              <component :is="courseByTitle.has(skill) ? 'router-link' : 'span'" v-for="skill in step.skills" :key="skill"
                v-bind="courseByTitle.has(skill) ? { to: { name: 'courseDetail', params: { id: courseByTitle.get(skill) } } } : {}"
                class="rounded-full px-3 py-1.5 text-[13px] font-medium"
                :class="courseByTitle.has(skill) ? 'bg-white text-[#2D5F97] ring-1 ring-inset ring-[#C9D6E4] transition-colors hover:bg-[#3672B5] hover:text-white' : 'bg-[#EDF0F4] text-[#444]'">{{ plain(skill) }}</component>
            </p>
          </div>
        </li>
      </ol>
    </section>

    <!-- Module groups -->
    <div v-for="group in moduleGroups" :key="group.name" class="space-y-4">
      <div class="flex items-center gap-3">
        <h2 class="text-[20px] font-black tracking-[-0.02em] text-[#111]">{{ group.name }}課程</h2>
        <span class="text-[14px] font-semibold text-[#555]">{{
          group.courses.length }} 門</span>
      </div>
      <CourseList :courses="group.courses" @toggle="emit('toggle', $event)" @prereq="emit('prereq', $event)" />
    </div>
  </div>
</template>
