<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import FavoriteButton from '../common/FavoriteButton.vue'
import { useAddCourse } from '../../composables/useAddCourse.js'
import { useOutlook } from '../../composables/useOutlook.js'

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

const statusText = { completed: '已完成', 'in-progress': '進行中', 'not-started': '尚未開始' }
const status = computed(() => (props.enrolled ? statusText[props.enrolled.status] : '尚未購買'))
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
  <section class="relative w-full overflow-hidden rounded-[20px] bg-[#0D2238]">
    <div class="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div class="h-[280px] w-full rounded-full" style="background: radial-gradient(ellipse at center, rgba(27,98,200,0.18) 0%, rgba(14,49,100,0.09) 35%, transparent 70%)"></div>
    </div>

    <div class="relative z-10 flex flex-col gap-7 px-6 py-8 md:flex-row md:items-start md:justify-between md:gap-10 md:px-11 md:py-10">
      <div class="flex min-w-0 flex-1 flex-col gap-[15px]">
        <div class="flex flex-wrap gap-2">
          <span class="inline-flex w-fit items-center gap-[6px] rounded-full border border-white/[0.12] bg-white/[0.1] px-3 py-[4px] text-[12px] font-semibold tracking-[0.66px] text-white/80">
            <span class="size-[6px] rounded-full" :class="enrolled ? 'bg-[#4ADE80]' : 'bg-[#F5D87A]'"></span>{{ status }}
          </span>
          <span class="inline-flex items-center rounded-full border border-white/[0.12] bg-white/[0.1] px-3 py-[4px] text-[12px] font-semibold tracking-[0.66px] text-white/80">{{ course.level }} · {{ course.topic }}</span>
        </div>

        <h1 class="text-balance text-[26px] font-black leading-[1.25] tracking-[-0.98px] text-white md:text-[28px]">{{ course.title }}</h1>
        <p class="text-[13px] text-white/75">講師：{{ course.instructor }} · 約 {{ course.hours }} 小時 · {{ course.lessonCount }} 章，每章約 {{ course.lessonMinutes }} 分鐘</p>

        <template v-if="!enrolled">
          <p class="max-w-[620px] text-[14px] leading-[23px] text-white/80">{{ course.description }}</p>
          <p class="flex flex-wrap items-center gap-x-2 text-[13px] text-white/75"><i class="fa-solid fa-star text-[12px] text-[#FBBF24]"></i><b class="text-white">{{ course.rating }}</b>{{ course.students.toLocaleString() }} 位學生（示範數據）</p>
        </template>

        <template v-else>
          <div class="flex flex-wrap items-center gap-x-8 gap-y-1">
            <span class="text-[13px] font-semibold text-white/90">已完成 {{ progress }}%</span>
            <span class="text-[13px] text-white/75">{{ done }} / {{ course.lessonCount }} 章</span>
            <span class="text-[13px] font-semibold text-[#4ADE80]">{{ done === course.lessonCount ? '全部上完了' : `還剩 ${course.lessonCount - done} 章` }}</span>
          </div>

          <!-- 進度條上的圓點是每個單元的終點 -->
          <div class="relative md:mb-14">
            <div class="h-2 w-full overflow-hidden rounded bg-white/10" role="progressbar" aria-label="課程進度" :aria-valuenow="progress" aria-valuemin="0" aria-valuemax="100">
              <div class="h-full rounded bg-gradient-to-r from-[#3B82F6] to-[#60A5FA] transition-all duration-700" :style="{ width: progress + '%' }"></div>
            </div>
            <div v-for="sec in sections" :key="sec.title" class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" :style="{ left: sec.end + '%' }">
              <div class="size-[10px] rounded-full border-2" :class="{
                'border-[#4ADE80] bg-[#4ADE80]': sec.status === 'done',
                'border-[#60A5FA] bg-[#60A5FA] shadow-[0_0_6px_rgba(96,165,250,0.6)]': sec.status === 'current',
                'border-white/40 bg-[#2B3D50]': sec.status === 'locked'
              }"></div>
            </div>
            <div v-for="sec in sections" :key="'t' + sec.title" class="absolute top-[18px] hidden flex-col items-end text-right text-[11px] leading-[15px] md:flex" :style="{ right: 100 - sec.end + '%', width: sec.width + '%' }">
              <span class="max-w-full truncate pl-2" :class="{ 'font-semibold text-[#4ADE80]': sec.status === 'done', 'font-semibold text-[#93C5FD]': sec.status === 'current', 'text-white/70': sec.status === 'locked' }">{{ sec.title }}</span>
              <span class="text-white/65">{{ sec.chapters }}</span>
              <span :class="sec.status === 'done' ? 'text-[#4ADE80]' : 'text-white/70'">{{ sec.status === 'done' ? '已完成' : sec.percent + '%' }}</span>
            </div>
          </div>
        </template>
      </div>

      <!-- 右側：下一步 + 時間 -->
      <div class="flex shrink-0 flex-col gap-[14px] md:w-[210px] md:items-stretch">
        <button v-if="enrolled" type="button" @click="emit('play')"
          class="flex items-center gap-[10px] rounded-[14px] bg-[#2563EB] p-4 text-left shadow-[0_8px_28px_rgba(37,99,235,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(37,99,235,0.45)] active:translate-y-0">
          <span class="grid size-9 place-items-center rounded-full bg-white/15"><i class="fa-solid fa-play text-[12px] text-white"></i></span>
          <span>
            <span class="block text-[15px] font-extrabold leading-[22.5px] tracking-[-0.3px] text-white">{{ !nextLabel ? '複習課程' : done ? '繼續播放' : '開始上課' }}</span>
            <span class="block text-[12px] font-medium text-white">{{ nextLabel ? `從${nextLabel}開始` : '已完成全部章節' }}</span>
          </span>
        </button>

        <div v-else ref="cta" class="flex flex-col gap-3">
          <p class="text-[30px] font-black leading-none tracking-[-0.8px] text-white md:text-center">{{ course.price }}</p>
          <router-link v-if="inCart" :to="{ name: 'checkout' }" class="rounded-[14px] bg-[#4A7C59] px-6 py-4 text-center text-[15px] font-extrabold text-white transition-all duration-200 hover:-translate-y-0.5">✓ 已加入，前往結帳</router-link>
          <button v-else type="button" class="rounded-[14px] bg-[#2563EB] px-6 py-4 text-[15px] font-extrabold text-white shadow-[0_8px_28px_rgba(37,99,235,0.35)] transition-all duration-200 hover:-translate-y-0.5" @click="toggle(course)"><i class="fa-solid fa-cart-plus mr-1.5 text-[13px]"></i>加入購物車</button>
          <div class="flex items-center gap-3 md:justify-center">
            <button type="button" class="min-h-9 text-[13px] font-semibold text-white underline-offset-4 hover:underline" @click="emit('preview')"><i class="fa-solid fa-circle-play mr-1.5"></i>免費試看第一章</button>
            <FavoriteButton :course-id="course.id" />
          </div>
        </div>

        <div v-if="outlook" class="rounded-[10px] border border-white/10 bg-white/[0.07] p-4 text-center">
          <p class="text-[12px] text-white/75">預估完課時間</p>
          <p class="mt-0.5 text-[18px] font-black tracking-[-0.54px] text-white">{{ outlook.left }}</p>
          <router-link v-if="outlook.link" :to="outlook.to" class="-mb-2 inline-block py-2 text-[12px] font-semibold text-[#93C5FD] hover:underline">{{ outlook.link }}</router-link>
          <p v-else class="mt-0.5 text-[12px] text-white/70">{{ outlook.note }}</p>
        </div>
      </div>
    </div>
  </section>
</template>
