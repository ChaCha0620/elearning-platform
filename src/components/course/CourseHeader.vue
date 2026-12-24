<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import Header from '../common/Header.vue'
import NotesPanel from './NotesPanel.vue'

/** 上課中的頁首：不放搜尋，換成這門課的進度與筆記 */
defineProps({
  courseId: { type: Number, required: true },
  progress: { type: Number, default: 0 }
})

const open = ref(false)
const root = ref(null)
const onOutside = (e) => { if (open.value && !root.value?.contains(e.target)) open.value = false }
onMounted(() => document.addEventListener('pointerdown', onOutside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutside))
</script>

<template>
  <Header>
    <template #middle><span class="flex-1"></span></template>
    <template #links>
      <div class="flex items-center gap-[7px] rounded-lg border border-[#E5E7EB] px-[13px] py-[8px] max-sm:hidden">
        <span class="h-[3px] w-[52px] rounded-full bg-[#DDE1E7]"><span class="block h-full rounded-full bg-[#1B3A5C] transition-all duration-500" :style="{ width: progress + '%' }"></span></span>
        <span class="text-[12px] text-[#555]">{{ progress }}% 完成</span>
      </div>
      <div ref="root" class="relative" @keydown.esc="open = false">
        <button type="button" :aria-expanded="open" aria-label="本課筆記" class="flex min-h-9 items-center gap-[6px] rounded-lg border px-[11px] text-[12px] font-medium transition-all duration-200 hover:bg-white hover:shadow-sm"
          :class="open ? 'border-[#1B3A5C]/30 bg-white text-[#1B3A5C] shadow-sm' : 'border-[#E5E7EB] text-[#555]'" @click="open = !open">
          <i class="fa-solid fa-file-lines text-[12px]"></i><span class="max-sm:hidden">本課筆記</span>
        </button>
        <Transition enter-active-class="transition duration-150 ease-out" enter-from-class="scale-95 opacity-0" leave-active-class="transition duration-100 ease-in" leave-to-class="scale-95 opacity-0">
          <div v-if="open" class="z-50 origin-top-right overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-lg max-sm:fixed max-sm:inset-x-4 max-sm:top-[88px] sm:absolute sm:right-0 sm:top-[calc(100%+8px)] sm:w-[360px]">
            <NotesPanel :course-id="courseId" menu>
              <template #action><button type="button" aria-label="關閉筆記" class="-mr-2 grid size-9 place-items-center rounded-full text-[#666] hover:bg-[#F3F4F6]" @click="open = false"><i class="fa-solid fa-xmark text-[14px]"></i></button></template>
            </NotesPanel>
          </div>
        </Transition>
      </div>
    </template>
  </Header>
</template>
