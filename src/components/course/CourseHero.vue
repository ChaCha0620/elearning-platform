<script setup>
import CourseCover from '../common/CourseCover.vue'
import FavoriteButton from '../common/FavoriteButton.vue'
import PhraseText from '../common/PhraseText.js'
import StationCode from '../common/StationCode.vue'

defineProps({
  courseId: { type: Number, required: true },
  title: { type: String, default: '' },
  instructor: { type: String, default: '' },
  level: { type: String, default: '' },
  totalChapters: { type: Number, default: 0 },
  totalHours: { type: String, default: '' },
  completedChapters: { type: Number, default: 0 },
  remainingChapters: { type: Number, default: 0 },
  progressPercent: { type: Number, default: 0 },
  estimatedHours: { type: String, default: '' },
  nextLabel: { type: String, default: '' },
  owned: { type: Boolean, default: false },
  inCart: { type: Boolean, default: false },
  price: { type: String, default: '' },
  description: { type: String, default: '' },
  rating: { type: Number, default: 0 },
  students: { type: Number, default: 0 },
  /** 完成後會提升的技能：[{ label, value }] */
  gains: { type: Array, default: () => [] }
})

const emit = defineEmits(['play', 'buy', 'preview'])
</script>

<template>
  <section class="grid items-start gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_380px]">
    <div>
      <StationCode :course-id="courseId" />
      <h1 class="mt-3 display"><PhraseText :text="title" /></h1>
      <p class="mt-3 text-ink-2">
        {{ instructor }}・{{ level }}・{{ totalChapters }} 章・約 {{ totalHours }} 小時<template v-if="!owned && rating">・<i class="fa-solid fa-star text-note text-ink"></i> {{ rating }}（{{ students.toLocaleString() }} 位學生）</template>
      </p>

      <template v-if="owned">
        <div class="bar mt-8 max-w-[560px]" role="progressbar" aria-label="課程進度" :aria-valuenow="progressPercent" aria-valuemin="0" aria-valuemax="100"><span :style="{ width: progressPercent + '%' }"></span></div>
        <p class="mt-3 text-ink-2"><b class="text-ink">已完成 {{ progressPercent }}%</b><template v-if="remainingChapters">，還剩 {{ remainingChapters }} 章、約 {{ estimatedHours }} 小時</template></p>
        <button type="button" class="btn btn-lg mt-6" @click="emit('play')"><i class="fa-solid fa-play text-ui"></i>{{ !nextLabel ? '複習課程' : completedChapters ? `繼續上課 ${nextLabel}` : '開始上課' }}</button>
      </template>
      <template v-else>
        <p class="mt-6 max-w-[36em] text-lead">{{ description }}</p>
        <div v-if="gains.length" class="mt-8">
          <h2 class="text-lead">學完會提升</h2>
          <ul class="mt-3 grid max-w-[560px] gap-x-10 gap-y-4 sm:grid-cols-2">
            <li v-for="g in gains" :key="g.label">
              <span class="flex justify-between"><span>{{ g.label }}</span><b class="tabular-nums">+{{ g.value }}</b></span>
              <span class="bar mt-1.5 block"><span :style="{ width: g.value + '%' }"></span></span>
            </li>
          </ul>
        </div>
      </template>
    </div>

    <div :class="owned && 'max-lg:hidden'">
      <CourseCover :course-id="courseId" class="aspect-[2/1] rounded-xl" />
      <template v-if="!owned">
        <div class="mt-5 flex items-center justify-between">
          <p class="font-title text-h1 font-bold">{{ price }}</p>
          <FavoriteButton :course-id="courseId" class="ring-1 ring-line-2" />
        </div>
        <router-link v-if="inCart" :to="{ name: 'checkout' }" class="btn btn-lg mt-4 w-full max-md:hidden">已加入，前往結帳</router-link>
        <button v-else type="button" class="btn btn-lg mt-4 w-full max-md:hidden" @click="emit('buy')">加入購物車</button>
        <button type="button" class="btn btn-ghost mt-3 w-full" @click="emit('preview')">免費試看第一章</button>
      </template>
    </div>
  </section>
</template>
