<script setup>
import { computed } from 'vue'
import BaseButton from '../common/BaseButton.vue'
import FavoriteButton from '../common/FavoriteButton.vue'
import LevelTag from '../common/LevelTag.vue'
import { useAddCourse } from '../../composables/useAddCourse.js'
import { useFit } from '../../composables/useFit.js'

const props = defineProps({
  course: { type: Object, required: true },
  /* 這一頁裡最適合的一門 */
  isTop: { type: Boolean, default: false }
})

const { toggle, isInCart, isOwned } = useAddCourse()
const { fit: fitFor, prereqs } = useFit()

const link = computed(() => ({ name: 'courseDetail', params: { id: props.course.id } }))
const owned = computed(() => isOwned(props.course.id))
const added = computed(() => isInCart(props.course.id))
const fit = computed(() => fitFor(props.course))

/* 右上角一次只放一個標籤：最推薦 → 適配度 → 熱門 → 新課 */
const badge = computed(() => {
  if (fit.value) {
    const { percent } = fit.value
    if (props.isTop) return { text: `⭐ 最推薦 ${percent}%`, class: 'bg-[#1B3A5C]' }
    return { text: `適配度 ${percent}%`, class: percent >= 60 ? 'bg-[#3672B5]' : 'bg-[#64748B]' }
  }
  if (props.course.isHot) return { text: '🔥 熱門', class: 'bg-[#D93636]' }
  if (props.course.isNew) return { text: '✨ 新課', class: 'bg-[#0B7A55]' }
  return null
})

/* 有選課條件時，用一句話說明為什麼適合或不適合 */
const reason = computed(() => {
  if (!fit.value) return null
  const { criteria, percent } = fit.value
  return (percent >= 60 ? criteria.find((c) => c.key === 'gap' && c.ok) || criteria.find((c) => c.ok) : criteria.find((c) => !c.ok)) || null
})

/* 知道使用者的條件時，才說得出「還缺」哪一門 */
const prereq = computed(() => {
  const list = prereqs(props.course)
  if (!list.length) return { text: '不需要，可以直接開始' }
  const missing = list.filter((p) => p.status === 'missing')
  if (!missing.length) return { text: list.some((p) => p.status === 'cart') ? '已經一起放進購物車' : '你都具備了' }
  const names = missing[0].course.title + (missing.length > 1 ? ` 等 ${missing.length} 門` : '')
  return fit.value ? { text: `還缺 ${names}`, warn: true } : { text: names }
})

const frameworkStyles = {
  'React': 'border-[#B5E5F5] bg-[#E8F7FD] text-[#0A6C8C]',
  'Vue': 'border-[#A8E6C8] bg-[#E8F8F0] text-[#2C6E4D]',
  'Tailwind': 'border-[#A5F3FC] bg-[#E5F6FA] text-[#0E7490]',
  'Bootstrap': 'border-[#DDD6FE] bg-[#F0E8F8] text-[#6D28D9]',
  'TypeScript': 'border-[#BFDBFE] bg-[#E8EFF8] text-[#1D4FC4]',
  'Next.js': 'border-[#D4D4D4] bg-[#F0F0F0] text-[#111]',
  'Nuxt': 'border-[#6EE7B7] bg-[#E5FAF0] text-[#04704E]',
  'JavaScript': 'border-[#FDE68A] bg-[#FEF9E7] text-[#85570A]',
  'Figma': 'border-[#DDD6FE] bg-[#F3E8FF] text-[#6D28D9]',
  'Node.js': 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
}
const frameworkClass = computed(() => frameworkStyles[props.course.framework] || 'border-[#E4E6EA] bg-[#F8F9FA] text-[#666]')
</script>

<template>
  <article
    class="group relative flex flex-col overflow-hidden rounded-[14px] border border-[#E4E6EA] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg">
    <div class="relative h-40 shrink-0 overflow-hidden bg-[#DDE3EA]">
      <img :src="course.image" :alt="''" loading="lazy" width="640" height="320"
        class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
      <div class="absolute left-3 top-3 flex flex-wrap gap-1.5">
        <LevelTag :level="course.level" />
        <span v-if="course.framework" class="rounded border px-2 py-1 text-[11px] font-bold leading-none" :class="frameworkClass">{{ course.framework }}</span>
      </div>
      <span v-if="badge" class="absolute right-3 top-3 rounded px-2 py-1 text-[11px] font-bold leading-[14px] text-white shadow-sm" :class="badge.class">{{ badge.text }}</span>
    </div>

    <div class="flex flex-1 flex-col px-[18px] pb-[18px] pt-[17px]">
      <h3 class="text-[15px] font-extrabold leading-[21px] text-[#111]">
        <!-- 整張卡都可以點，按鈕另外疊在上層 -->
        <router-link :to="link" class="after:absolute after:inset-0 after:content-[''] group-hover:text-[#2D5F97]">{{ course.title }}</router-link>
      </h3>
      <p class="mt-1.5 line-clamp-1 text-[12px] leading-[19px] text-[#555]">{{ course.description }}</p>
      <div v-if="course.tags" class="mt-2 flex h-[22px] flex-wrap gap-1.5 overflow-hidden">
        <span v-for="tag in course.tags" :key="tag" class="rounded border border-[#E4E6EA] bg-[#F8F9FA] px-2 py-0.5 text-[11px] font-medium leading-[16px] text-[#666]">{{ tag }}</span>
      </div>

      <p v-if="reason" class="mt-2.5 rounded-md px-2.5 py-1.5 text-[12px] leading-[17px]"
        :class="reason.ok ? 'bg-[#EEF2F7] text-[#1B3A5C]' : 'bg-[#FFF9EC] text-[#7A5008]'">{{ reason.ok ? '✓' : '!' }} {{ reason.text }}</p>

      <!-- 選課前最想知道的四件事，固定放在同一個位置方便比較 -->
      <dl class="mt-3 space-y-1 border-t border-[#F0F2F5] pt-3 text-[12px] leading-[18px]">
        <div class="flex gap-2"><dt class="shrink-0 text-[#6E6E6E]">適合</dt><dd class="text-[#333]">{{ course.suits[0] }}</dd></div>
        <div class="flex gap-2"><dt class="shrink-0 text-[#6E6E6E]">先修</dt><dd :class="prereq.warn ? 'font-medium text-[#8A5A00]' : 'text-[#333]'">{{ prereq.text }}</dd></div>
        <div class="flex gap-2"><dt class="shrink-0 text-[#6E6E6E]">講師</dt><dd class="text-[#333]">{{ course.instructor }}</dd></div>
        <div class="flex gap-2"><dt class="shrink-0 text-[#6E6E6E]">時間</dt><dd class="text-[#333]">{{ course.hours }} 小時，每章約 {{ course.lessonMinutes }} 分鐘</dd></div>
      </dl>

      <div class="mt-auto pt-3">
        <p class="flex items-center gap-1.5">
          <span class="flex gap-0.5" aria-hidden="true"><i v-for="s in 5" :key="s" class="fa-solid fa-star text-[10px]" :class="s <= Math.round(course.rating) ? 'text-[#F59E0B]' : 'text-[#E5E7EB]'"></i></span>
          <span class="text-[11px] font-semibold text-[#555]"><span class="sr-only">評分 </span>{{ course.rating }}</span>
          <span class="text-[11px] text-[#666]">{{ course.students.toLocaleString() }} 位學生</span>
        </p>
        <div class="relative mt-3 flex items-center gap-2">
          <p class="mr-auto whitespace-nowrap text-[24px] font-black leading-none tracking-[-0.6px] text-[#111]">{{ course.price }}</p>
          <FavoriteButton :course-id="course.id" />
          <router-link v-if="owned" :to="link"
            class="inline-flex h-9 items-center whitespace-nowrap rounded-[8px] border border-[#D9DDE4] bg-white px-3 text-xs font-semibold text-[#444] transition-colors hover:bg-[#F8F9FA]">去上課</router-link>
          <BaseButton v-else :label="added ? '✓ 已加入' : '+ 加入'" :variant="added ? 'green' : 'navy'" size="sm"
            :aria-label="`${added ? '移除' : '加入'}「${course.title}」`" :aria-pressed="added" @click="toggle(course)" />
        </div>
      </div>
    </div>
  </article>
</template>
