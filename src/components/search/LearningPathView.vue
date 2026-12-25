<script setup>
import { computed } from 'vue'
import DomainIcon from '../common/DomainIcon.vue'
import LevelDots from '../common/LevelDots.vue'
import CourseList from './CourseList.vue'
import LearningCombo from './LearningCombo.vue'
import ModuleMap from './ModuleMap.vue'
import { useFit } from '../../composables/useFit.js'
import { courses, levels } from '../../data/courses.js'
import { domainStats, getDomain } from '../../data/domains.js'

const props = defineProps({
  /** 課程領域，例：'前端開發 (Front-end)' */
  name: { type: String, required: true },
  level: { type: String, default: '全部' },
  /** map 模組地圖｜cards 課程卡片：同一批課的兩種看法 */
  view: { type: String, default: 'map' }
})
const emit = defineEmits(['back', 'clear-level', 'view'])
const views = [{ key: 'map', label: '地圖', icon: 'map-trifold' }, { key: 'cards', label: '卡片', icon: 'squares-four' }]
const { rank } = useFit()

const domain = computed(() => getDomain(props.name))
const stats = computed(() => domainStats(props.name))
const statItems = computed(() => [
  { icon: 'stack-duotone', label: `${stats.value.count} 門課程` },
  { icon: 'clock-duotone', label: `約 ${stats.value.hours} 小時` },
  { icon: 'chalkboard-teacher-duotone', label: `${stats.value.instructors} 位講師` },
  { icon: 'certificate-duotone', label: '完課證書' }
])

/* 有選課條件時，每一組裡面最適合的排前面 */
const ranking = computed(() => rank(courses.filter((c) => c.category === props.name)))
const groups = computed(() => levels
  .filter((l) => props.level === '全部' || props.level === l.name)
  .map((l) => ({ ...l, courses: ranking.value.items.filter((i) => i.course.level === l.name).map((i) => i.course) })))
</script>

<template>
  <div class="space-y-6">
    <section class="relative overflow-hidden rounded-[28px] px-6 py-7 md:rounded-[36px] md:px-11 md:py-10" :style="{ background: domain.theme.light }">
      <span aria-hidden="true" class="absolute -right-14 top-1/2 size-[380px] -translate-y-1/2 rounded-full bg-white/50 max-md:-right-28 max-md:top-10 max-md:opacity-70"></span>
      <div class="relative max-w-[600px] lg:mr-[calc(30%+8px)]">
        <div class="flex flex-wrap items-center gap-3">
          <button type="button" class="btn btn-light btn-sm" @click="emit('back')"><AppIcon name="caret-left" />返回課程大廳</button>
          <nav aria-label="目前位置" class="flex items-center gap-1.5 text-[14px] text-body"><span>{{ domain.group }}</span><AppIcon name="caret-right" class="text-[11px]" /><b class="font-semibold text-ink">{{ domain.label }}</b></nav>
        </div>
        <h1 class="mt-6 whitespace-pre-line text-[30px] font-black leading-[1.32] text-ink md:text-[42px] lg:text-[34px] xl:text-[42px]">{{ domain.title }}</h1>
        <p class="mt-3 text-[16px] leading-[1.75] text-body">{{ domain.desc }}</p>
        <div class="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2.5">
          <span v-for="stat in statItems" :key="stat.label" class="flex items-center gap-2 text-[15px] text-ink"><AppIcon :name="stat.icon" class="text-[22px]" :style="{ color: domain.color }" />{{ stat.label }}</span>
        </div>
      </div>
      <DomainIcon :domain="domain.key" class="pointer-events-none absolute right-[2.5%] top-1/2 w-[min(270px,30%)] -translate-y-1/2 max-lg:hidden" />
    </section>

    <LearningCombo :domain="domain" />

    <section aria-labelledby="path-courses" class="pt-3">
      <div class="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h2 id="path-courses" class="text-[26px] text-ink md:text-[30px]">{{ view === 'map' ? '模組地圖' : '課程卡片' }}</h2>
          <p class="mt-1.5 text-[15px] text-body">{{ view === 'map' ? '每個主題都是獨立的，想學哪一格就勾哪一格' : '比較適合對象、先修、講師與時間，再決定' }}</p>
        </div>
        <div role="radiogroup" aria-label="瀏覽方式" class="flex rounded-2xl bg-sunken p-1">
          <button v-for="v in views" :key="v.key" type="button" role="radio" :aria-checked="view === v.key" @click="emit('view', v.key)"
            class="flex min-h-10 items-center gap-2 rounded-xl px-4 font-display text-[15px] transition-all duration-200" :class="view === v.key ? 'bg-white text-ink shadow-sm' : 'text-body hover:text-ink'"><AppIcon :name="v.icon" class="text-[18px]" />{{ v.label }}</button>
        </div>
      </div>

      <ModuleMap v-if="view === 'map'" :domain="domain" :level="level" :top-id="ranking.top" />
      <div v-else class="space-y-9">
        <section v-for="group in groups" :key="group.name">
          <div class="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1">
            <h3 class="flex items-center gap-2.5 text-[21px] text-ink"><LevelDots :level="group.name" class="scale-110" :style="{ color: domain.color }" />{{ group.name }}課程</h3>
            <span class="text-[15px] text-body">{{ group.courses.length }} 門・{{ group.desc }}</span>
          </div>
          <CourseList :courses="group.courses" :top-id="ranking.top" row />
        </section>
      </div>
      <button v-if="level !== '全部'" type="button" class="btn btn-ghost mt-6" @click="emit('clear-level')">顯示其他程度的課程</button>
    </section>
  </div>
</template>
