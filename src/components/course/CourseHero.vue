<script setup>
import CourseCover from '../common/CourseCover.vue'
import FavoriteButton from '../common/FavoriteButton.vue'

defineProps({
  courseId: { type: Number, required: true },
  title: { type: String, default: '' },
  instructor: { type: String, default: '' },
  totalChapters: { type: Number, default: 28 },
  totalHours: { type: String, default: '14.5' },
  completedChapters: { type: Number, default: 12 },
  remainingChapters: { type: Number, default: 16 },
  progressPercent: { type: Number, default: 45 },
  estimatedHours: { type: String, default: '7.8' },
  nextLabel: { type: String, default: '' },
  owned: { type: Boolean, default: false },
  inCart: { type: Boolean, default: false },
  price: { type: String, default: '' },
  description: { type: String, default: '' },
  rating: { type: Number, default: 0 },
  students: { type: Number, default: 0 },
  /** 完成後會提升的技能：[{ label, value }] */
  gains: { type: Array, default: () => [] },
  sections: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['play', 'buy', 'preview'])
</script>

<template>
  <section class="w-full overflow-hidden rounded-[20px] bg-[#0D2238] relative">
    <!-- Radial glow background -->
    <div class="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div class="h-[280px] w-full rounded-full opacity-100"
        style="background: radial-gradient(ellipse at center, rgba(27,98,200,0.18) 0%, rgba(14,49,100,0.09) 35%, transparent 70%);" />
    </div>

    <div
      class="relative z-10 flex flex-col gap-8 p-6 md:flex-row md:items-start md:justify-between md:gap-14 md:p-10">
      <!-- Left content -->
      <div class="flex flex-1 flex-col gap-[15px]">
        <!-- Title -->
        <h1 class="text-[28px] font-black leading-[1.3] tracking-[-0.02em] text-white md:text-[36px]">
          {{ title }}
        </h1>

        <!-- Meta -->
        <p class="text-[14px] text-white/80">
          {{ instructor }}・{{ totalChapters }} 章・約 {{ totalHours }} 小時<template v-if="!owned && rating">・<i class="fa-solid fa-star text-[12px] text-[#F5C842]"></i> {{ rating }}（{{ students.toLocaleString() }} 位學生）</template>
        </p>

        <p v-if="!owned" class="max-w-[36em] text-[16px] leading-[1.8] text-white/85">{{ description }}</p>
        <div v-if="!owned && gains.length" class="mt-2">
          <h2 class="text-[14px] font-bold text-white">學完會提升</h2>
          <ul class="mt-3 grid max-w-[520px] gap-x-8 gap-y-3 sm:grid-cols-2">
            <li v-for="g in gains" :key="g.label" class="text-[13px] text-white/85">
              <span class="flex justify-between"><span>{{ g.label }}</span><b class="text-white">+{{ g.value }}</b></span>
              <span class="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-white/15"><span class="block h-full rounded-full bg-[#F5C842]" :style="{ width: g.value + '%' }"></span></span>
            </li>
          </ul>
        </div>

        <!-- Progress stats -->
        <div v-if="owned" class="flex flex-wrap items-center gap-8">
          <span class="text-[13px] font-semibold text-white/85">已完成 {{ progressPercent }}%</span>
          <span class="text-[13px] text-white/70">{{ completedChapters }} / {{ totalChapters }} 章</span>
          <span class="text-[12px] font-semibold text-[#4ADE80]">還剩 {{ remainingChapters }} 章</span>
        </div>

        <!-- Progress bar with chapter dots -->
        <div v-if="owned" class="flex flex-col gap-2">
          <div class="relative">
            <!-- Bar track -->
            <div class="h-2 w-full overflow-hidden rounded bg-white/10">
              <div class="h-full rounded bg-gradient-to-r from-[#3B82F6] to-[#60A5FA] transition-all duration-700"
                :style="{ width: progressPercent + '%' }" />
            </div>

            <!-- Chapter dot markers on the bar -->
            <div v-for="(sec, i) in sections" :key="'dot-' + i"
              class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              :style="{ left: ((i + 1) / sections.length * 100) + '%' }">
              <!-- Dot -->
              <div class="size-[10px] rounded-full border-2 transition-all duration-300" :class="{
                'border-[#4ADE80] bg-[#4ADE80]': sec.status === 'done',
                'border-[#60A5FA] bg-[#60A5FA] shadow-[0_0_6px_rgba(96,165,250,0.6)]': sec.status === 'current',
                'border-white/30 bg-white/15': sec.status === 'locked'
              }" />
              <!-- Chapter info below dot -->
              <div class="absolute top-[14px] hidden flex-col items-center whitespace-nowrap md:flex">
                <span class="text-[11px] transition-all duration-200" :class="{
                  'font-semibold text-[#4ADE80]': sec.status === 'done',
                  'font-semibold text-[#93C5FD]': sec.status === 'current',
                  'text-white/65': sec.status === 'locked'
                }">
                  {{ sec.label }}
                </span>
                <span v-if="sec.chapters" class="text-[11px] text-white/65">{{ sec.chapters }}</span>
                <span class="text-[11px]" :class="{
                  'text-[#4ADE80]/70': sec.status === 'done',
                  'text-[#93C5FD]/70': sec.status === 'current',
                  'text-white/65': sec.status === 'locked'
                }">
                  {{ sec.status === 'done' ? '已完成' : sec.percent + '%' }}
                </span>
              </div>
            </div>
          </div>

          <!-- Spacer for chapter labels below dots -->
          <div class="hidden h-10 md:block" />
        </div>
      </div>

      <!-- 右側：一個主要動作 -->
      <div class="w-full shrink-0 md:w-[280px]">
        <button v-if="owned" @click="emit('play')" class="flex w-full items-center gap-3.5 rounded-[14px] bg-[#3672B5] p-4 text-left transition-colors hover:bg-[#4A86C8]">
          <span class="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[13px] text-[#1B3A5C]"><i class="fa-solid fa-play"></i></span>
          <span class="min-w-0">
            <span class="block text-[16px] font-extrabold text-white">{{ !nextLabel ? '複習課程' : completedChapters ? '繼續上課' : '開始上課' }}</span>
            <span class="block text-[13px] text-white">{{ nextLabel ? `從 ${nextLabel} 開始，剩 ${estimatedHours} 小時` : '已完成全部章節' }}</span>
          </span>
        </button>
        <div v-else class="overflow-hidden rounded-[16px] bg-white">
          <CourseCover :course-id="courseId" class="h-[120px] max-md:hidden" />
          <div class="p-5">
            <div class="flex items-center justify-between">
              <p class="text-[28px] font-black tracking-[-0.03em] text-[#111]">{{ price }}</p>
              <FavoriteButton :course-id="courseId" />
            </div>
            <router-link v-if="inCart" :to="{ name: 'checkout' }" class="btn mt-3 w-full max-md:hidden !bg-[#1A5C3A] !py-3 !text-[14px]">已加入，前往結帳</router-link>
            <button v-else @click="emit('buy')" class="btn mt-3 w-full max-md:hidden !py-3 !text-[14px]">加入購物車</button>
            <button @click="emit('preview')" class="btn btn-ghost mt-2 w-full !py-3 !text-[14px]"><i class="fa-solid fa-circle-play"></i>免費試看第一章</button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
