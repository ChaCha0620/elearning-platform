<script setup>
import { computed, nextTick, ref, watch } from 'vue'

const props = defineProps({
  courseTitle: { type: String, default: '' },
  /** 還沒擁有課程（試看）時傳 null，不顯示進度 */
  progressPercent: { type: Number, default: null },
  /** 正在播放的章節流水號 */
  activeNo: { type: Number, default: 0 },
  /** [{ title, completedCount, totalCount, lessons: [{ no, label, title, duration, status }] }] */
  sections: { type: Array, default: () => [] }
})
const emit = defineEmits(['select', 'locked'])

/* 手機先收起來，影片下面就是筆記；桌機永遠展開 */
const open = ref(false)
const current = computed(() => props.sections.flatMap((s) => s.lessons).find((l) => l.no === props.activeNo))
const total = computed(() => props.sections.reduce((n, s) => n + s.totalCount, 0))

function select(lesson) {
  if (lesson.status === 'locked') return emit('locked', lesson)
  open.value = false
  emit('select', lesson.no)
}

/* 只捲動清單本身，讓目前章節保持在可見範圍 */
const list = ref(null)
watch(() => [props.activeNo, open.value], async () => {
  await nextTick()
  const box = list.value
  const item = box?.querySelector('[aria-current]')
  if (item) box.scrollTop += item.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 3
}, { immediate: true, flush: 'post' })
</script>

<template>
  <aside aria-label="課程章節" class="border-[#E5E7EB] bg-white max-lg:border-y lg:border-l">
    <div class="flex flex-col lg:sticky lg:top-20 lg:max-h-[calc(100vh-80px)]">
      <div class="px-5 py-4 lg:border-b lg:border-[#E5E7EB]">
        <p class="flex items-center gap-[6px] text-[12px] font-semibold tracking-[0.5px] text-[#4B6480]"><span class="text-[#3672B5]">✦</span>課程章節<span class="ml-auto font-medium tracking-normal text-[#666] lg:hidden">第 {{ activeNo }} / {{ total }} 章</span></p>
        <button type="button" :aria-expanded="open" class="mt-1.5 flex min-h-9 w-full items-center gap-3 text-left lg:hidden" @click="open = !open">
          <b class="min-w-0 flex-1 truncate text-[14px] text-[#111]">{{ current?.label }} {{ current?.title }}</b>
          <span class="shrink-0 text-[13px] font-semibold text-[#3672B5]">{{ open ? '收合' : '換章節' }}<i class="fa-solid fa-chevron-down ml-1.5 text-[11px] transition-transform duration-200" :class="open && 'rotate-180'"></i></span>
        </button>
        <h2 class="mt-1.5 text-[14px] font-bold leading-5 text-[#111] max-lg:hidden">{{ courseTitle }}</h2>
        <div v-if="progressPercent !== null" class="mt-2 flex items-center gap-2">
          <span class="h-[4px] flex-1 overflow-hidden rounded-full bg-[#E5E7EB]"><span class="block h-full rounded-full bg-[#1B3A5C] transition-all duration-500" :style="{ width: progressPercent + '%' }"></span></span>
          <b class="text-[12px] text-[#1B3A5C]">{{ progressPercent }}%</b>
        </div>
      </div>

      <div ref="list" class="min-h-0 overflow-y-auto border-[#E5E7EB] max-lg:max-h-[60vh] max-lg:border-t lg:block" :class="!open && 'hidden'">
        <section v-for="section in sections" :key="section.title">
          <h3 class="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#F0F0F0] bg-white px-5 py-[10px] text-[13px] font-semibold text-[#111]">{{ section.title }}<span class="shrink-0 text-[12px] font-normal text-[#666]">{{ progressPercent === null ? `${section.totalCount} 章` : `${section.completedCount}/${section.totalCount}` }}</span></h3>
          <ul>
            <li v-for="lesson in section.lessons" :key="lesson.no">
              <button type="button" :aria-current="lesson.no === activeNo ? 'true' : undefined" :aria-disabled="lesson.status === 'locked'"
                class="flex min-h-[54px] w-full items-center gap-3 border-b border-l-[3px] border-b-[#F7F7F7] py-[9px] pl-[17px] pr-5 text-left transition-colors duration-150"
                :class="[lesson.no === activeNo ? 'border-l-[#1B3A5C] bg-[#EEF2F7]' : 'border-l-transparent', lesson.status !== 'locked' && 'hover:bg-[#F0F4F8]']" @click="select(lesson)">
                <span class="grid w-[18px] shrink-0 place-items-center">
                  <span v-if="lesson.status === 'done'" class="grid size-[18px] place-items-center rounded-full bg-[#1A5C3A]"><i class="fa-solid fa-check text-[9px] text-white"></i></span>
                  <i v-else-if="lesson.status === 'locked'" class="fa-solid fa-lock text-[10px] text-[#9AA1AA]"></i>
                  <span v-else class="size-[8px] rounded-full bg-[#3B82F6]"></span>
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block text-[11px] text-[#666]">{{ lesson.label }}<span v-if="lesson.status === 'done'" class="sr-only">（已完成）</span></span>
                  <span class="block truncate text-[13px]" :title="lesson.title" :class="lesson.no === activeNo ? 'font-bold text-[#1B3A5C]' : lesson.status === 'locked' ? 'text-[#666]' : 'font-medium text-[#333]'">{{ lesson.title }}</span>
                </span>
                <span class="shrink-0 text-[11px] text-[#666]">{{ lesson.duration }}</span>
              </button>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </aside>
</template>
