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
    <template #links><span class="flex-1"></span></template>
    <template #middle>
      <div class="flex items-center gap-3 max-sm:hidden">
        <span class="h-2 w-24 overflow-hidden rounded-full bg-track"><span class="block h-full rounded-full bg-brand transition-all duration-700" :style="{ width: progress + '%' }"></span></span>
        <span class="font-display text-[14px] text-body">{{ progress }}%</span>
      </div>
      <div ref="root" class="relative" @keydown.esc="open = false">
        <button type="button" :aria-expanded="open" aria-label="本課筆記" class="btn btn-soft btn-sm" @click="open = !open">
          <AppIcon name="notebook" /><span class="max-sm:hidden">本課筆記</span>
        </button>
        <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="scale-95 opacity-0" leave-active-class="transition duration-100 ease-in" leave-to-class="scale-95 opacity-0">
          <div v-if="open" class="z-50 origin-top-right overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-line max-sm:fixed max-sm:inset-x-4 max-sm:top-[88px] sm:absolute sm:right-0 sm:top-[calc(100%+12px)] sm:w-[380px]">
            <NotesPanel :course-id="courseId" menu>
              <template #action><button type="button" aria-label="關閉筆記" class="icon-btn -mr-2" @click="open = false"><AppIcon name="x" /></button></template>
            </NotesPanel>
          </div>
        </Transition>
      </div>
    </template>
  </Header>
</template>
