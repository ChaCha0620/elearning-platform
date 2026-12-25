<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import CourseArt from '../common/CourseArt.vue'
import DotTrack from '../common/DotTrack.vue'
import FavoriteButton from '../common/FavoriteButton.vue'
import InstructorAvatar from '../common/InstructorAvatar.vue'
import LevelTag from '../common/LevelTag.vue'
import { useAddCourse } from '../../composables/useAddCourse.js'
import { useOutlook } from '../../composables/useOutlook.js'
import { getDomain } from '../../data/domains.js'
import { getInstructor } from '../../data/instructors.js'
import { flyToBag } from '../../utils/flyToBag.js'

const props = defineProps({
  course: { type: Object, required: true },
  /* 已擁有時的學習狀況，見 learning store 的 enrolledCourses；沒買過是 null */
  enrolled: { type: Object, default: null },
  sections: { type: Array, default: () => [] },
  nextLabel: { type: String, default: '' }
})
/* cta-visible：購買按鈕捲出畫面時，改由底部的購買列接手 */
const emit = defineEmits(['play', 'preview', 'cta-visible'])

const { toggle, isInCart } = useAddCourse()
const inCart = computed(() => isInCart(props.course.id))

const theme = computed(() => { const d = getDomain(props.course.category); return { ...d.theme, color: d.color } })

const art = ref(null)
function add() {
  /* 還缺先修時會先提醒，這時不用飛 */
  toggle(props.course)
  if (inCart.value) flyToBag(art.value)
}

const statusText = { completed: '已完成', 'in-progress': '進行中', 'not-started': '尚未開始' }
const status = computed(() => statusText[props.enrolled?.status])
const done = computed(() => props.enrolled?.completedChapters ?? 0)
const progress = computed(() => props.enrolled?.progress ?? 0)
const outlookOf = useOutlook()
const outlook = computed(() => (props.enrolled && props.nextLabel ? outlookOf(props.enrolled) : null))

const cta = ref(null)
let observer = null
onMounted(() => {
  if (!cta.value) return
  observer = new IntersectionObserver(([entry]) => emit('cta-visible', entry.isIntersecting), { rootMargin: '-80px 0px 0px' })
  observer.observe(cta.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <section class="relative rounded-[28px] md:rounded-[36px]" :style="{ background: theme.light }">
    <span aria-hidden="true" class="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"><span class="absolute -bottom-40 -left-24 size-[420px] rounded-full bg-white/40"></span></span>

    <div class="relative grid gap-7 p-5 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:items-center lg:gap-12">
      <div class="min-w-0 max-lg:order-2">
        <div class="flex flex-wrap items-center gap-2">
          <LevelTag :level="course.level" />
          <span class="rounded-full bg-white px-3 py-1.5 font-display text-[13px] leading-[18px] text-ink">{{ course.topic }}</span>
          <span v-if="enrolled" class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-display text-[13px] leading-[18px] text-ink"><span class="size-2 rounded-full" :class="enrolled.status === 'completed' ? 'bg-ok' : enrolled.status === 'in-progress' ? 'bg-sun' : 'bg-faint'"></span>{{ status }}</span>
          <span v-else-if="course.isHot" class="inline-flex items-center gap-1 rounded-full bg-coral px-3 py-1.5 font-display text-[13px] leading-[18px] text-ink"><AppIcon name="fire-fill" />熱門</span>
        </div>

        <h1 class="mt-4 text-[32px] font-black leading-[1.28] text-ink md:text-[44px]">{{ course.title }}</h1>
        <p class="mt-3 max-w-[560px] text-[16px] leading-[1.75] text-body md:text-[17px]">{{ course.description }}</p>

        <ul class="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-[15px] text-ink">
          <li><router-link :to="{ name: 'instructor', params: { id: getInstructor(course.instructor).id } }" class="group flex items-center gap-2.5"><InstructorAvatar :name="course.instructor" class="size-11 ring-2 ring-white" /><span class="underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-current">{{ course.instructor }}</span></router-link></li>
          <li class="flex items-center gap-2"><AppIcon name="clock-duotone" class="text-[22px]" :style="{ color: theme.ink }" />{{ course.hours }} 小時</li>
          <li class="flex items-center gap-2"><AppIcon name="book-open-text-duotone" class="text-[22px]" :style="{ color: theme.ink }" />{{ course.lessonCount }} 章，每章約 {{ course.lessonMinutes }} 分鐘</li>
          <li v-if="!enrolled" class="flex items-center gap-1.5" title="示範數據"><AppIcon name="star-fill" class="text-[17px] text-warn" /><b class="font-display font-normal">{{ course.rating }}</b><span class="text-body">{{ course.students.toLocaleString() }} 位學生（示範）</span></li>
        </ul>

        <!-- 還沒買：價格與加入 -->
        <div v-if="!enrolled" ref="cta" class="mt-7">
          <p class="flex flex-wrap items-baseline gap-x-3 gap-y-1"><span class="font-display text-[40px] leading-none text-ink">{{ course.price }}</span><span class="text-[14px] text-body">買一次永久觀看，搭配其他課最多 7 折</span></p>
          <div class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <router-link v-if="inCart" :to="{ name: 'checkout' }" class="btn btn-green btn-lg max-sm:w-full"><AppIcon name="check" />已加入，前往結帳</router-link>
            <button v-else type="button" class="btn btn-primary btn-lg max-sm:w-full" @click="add"><AppIcon name="bag" />加入購物車</button>
            <button type="button" class="group inline-flex min-h-11 items-center gap-2.5 font-display text-[16px] text-ink" @click="emit('preview')"><span class="grid size-11 place-items-center rounded-full bg-white text-[15px] text-brand shadow-sm transition-transform duration-300 ease-(--ease-spring) group-hover:scale-112"><AppIcon name="play-fill" /></span>免費試看第一章</button>
            <FavoriteButton :course-id="course.id" class="size-11!" />
          </div>
        </div>

        <!-- 已擁有：下一步與什麼時候會上完 -->
        <div v-else class="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
          <button type="button" class="btn btn-primary btn-lg max-sm:w-full" @click="emit('play')"><AppIcon name="play-fill" />{{ !nextLabel ? '複習課程' : done ? `從${nextLabel}繼續` : '開始上課' }}</button>
          <p v-if="outlook" class="text-[15px] leading-[1.6] text-body">還要 <b class="font-display text-[18px] font-normal text-ink">{{ outlook.left }}</b>
            <router-link v-if="outlook.link" :to="outlook.to" class="dot-link ml-3">{{ outlook.link }}</router-link>
            <template v-else>，{{ outlook.note }}</template>
          </p>
        </div>
      </div>

      <div ref="art" class="group relative max-lg:order-1">
        <CourseArt :course="course" large eager data-cover class="aspect-[8/5] w-full rounded-[22px] md:rounded-[28px]" />
      </div>
    </div>

    <!-- 已擁有：一章一個點，上完就連成線 -->
    <div v-if="enrolled" class="relative mx-3 pb-3 md:mx-4 md:pb-4">
      <div class="rounded-[22px] bg-white px-5 pb-5 pt-12 md:rounded-[26px] md:px-8 md:pb-7">
        <DotTrack :groups="sections.map((s) => ({ total: s.total, done: s.done }))" :color="theme.color" cat :size="14" />
        <div class="mt-3 hidden gap-1.5 md:flex">
          <p v-for="sec in sections" :key="sec.title" class="min-w-0 text-[14px] leading-[1.45]" :style="{ flex: `${sec.total} 1 0` }">
            <span class="block truncate" :class="sec.status === 'waiting' ? 'text-mute' : 'font-semibold text-ink'" :title="sec.title">{{ sec.title }}</span>
            <span :class="sec.status === 'done' ? 'text-ok' : 'text-mute'">{{ sec.status === 'done' ? '已完成' : `${sec.done} / ${sec.total} 章` }}</span>
          </p>
        </div>
        <p class="mt-3 flex flex-wrap gap-x-4 text-[15px] text-body md:mt-4"><b class="font-display font-normal text-ink">已完成 {{ progress }}%</b><span>{{ done }} / {{ course.lessonCount }} 章</span><span class="text-ok">{{ done === course.lessonCount ? '全部上完了' : `還剩 ${course.lessonCount - done} 章` }}</span></p>
      </div>
    </div>
  </section>
</template>
