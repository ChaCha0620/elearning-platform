<script setup>
import { computed, ref } from 'vue'
import AssignmentDialog from '../course/AssignmentDialog.vue'
import { getCourse } from '../../data/courses.js'
import { useLearningStore } from '../../stores/learning.js'
import { formatDate } from '../../utils/format.js'

/** 我的作品：每門課留下的作業與作品收在一起，可以做成作品集 */
const learning = useLearningStore()
const SHOWN = 4

const done = computed(() => learning.works.filter((w) => w.submission)
  .sort((a, b) => b.submission.submittedAt.localeCompare(a.submission.submittedAt)))
/* 單元已經上完、可以動手的排前面 */
const todo = computed(() => learning.works.filter((w) => !w.submission)
  .sort((a, b) => b.ready - a.ready || b.course.progress - a.course.progress))
const showAll = ref(false)
const visibleTodo = computed(() => (showAll.value ? todo.value : todo.value.slice(0, SHOWN)))

const editing = ref('')
const current = computed(() => learning.works.find((w) => w.key === editing.value))
</script>

<template>
  <div class="flex flex-col gap-9">
    <section v-if="done.length" aria-label="已完成的作品">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C9D8E8] bg-[#EEF2F7] px-5 py-4">
        <p class="text-[14px] leading-[21px] text-[#1B3A5C]"><b>{{ done.length }} 件作品可以做成作品集</b><span class="block text-[13px] text-[#4A5B70]">加上一句介紹，存成 PDF 就能附在履歷裡。</span></p>
        <router-link :to="{ name: 'portfolio' }" class="btn"><i class="fa-solid fa-file-lines"></i>製作作品集</router-link>
      </div>
      <TransitionGroup name="list" tag="ul" class="relative grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <li v-for="w in done" :key="w.key" class="flex flex-col overflow-hidden rounded-2xl border border-[#E4E6EA] bg-white transition-shadow duration-200 hover:shadow-md">
          <img :src="w.submission.image || getCourse(w.course.id).image" alt="" loading="lazy" class="h-[140px] w-full bg-[#DDE3EA] object-cover" />
          <div class="flex flex-1 flex-col p-5">
            <p class="flex flex-wrap items-center gap-2 text-[12px] text-[#666]">
              <span class="rounded px-2 py-1 text-[11px] font-bold leading-none" :class="w.required ? 'bg-[#1B3A5C] text-white' : 'bg-[#EEF2F7] text-[#1B3A5C]'">{{ w.kind }}</span>{{ formatDate(w.submission.submittedAt) }}
            </p>
            <h3 class="mt-2.5 text-[16px] font-bold leading-6 text-[#111]">{{ w.title }}</h3>
            <p class="mt-1.5 line-clamp-3 text-[13px] leading-5 text-[#555]">{{ w.submission.text }}</p>
            <router-link :to="{ name: 'courseDetail', params: { id: w.course.id } }" class="mt-2 inline-flex min-h-8 items-center self-start text-[12px] text-[#666] hover:underline">{{ w.course.title }}</router-link>
            <div class="mt-auto flex gap-2 pt-2">
              <a v-if="w.submission.link" :href="w.submission.link" target="_blank" rel="noopener noreferrer" class="btn btn-ghost">打開成果<i class="fa-solid fa-arrow-up-right-from-square text-[11px]"></i></a>
              <button type="button" class="btn btn-ghost" :aria-label="`編輯：${w.title}`" @click="editing = w.key">編輯</button>
            </div>
          </div>
        </li>
      </TransitionGroup>
    </section>

    <section v-if="todo.length" aria-labelledby="todo-works">
      <h2 id="todo-works" class="text-[16px] font-extrabold text-[#111]">{{ done.length ? '還可以補上的作品' : '從一件作品開始' }}</h2>
      <p class="mt-1 text-[13px] text-[#666]">每門課都會留下一件作品。做好之後寫幾句說明、附上連結或圖片，就會收在這裡。</p>
      <ul class="panel mt-4 divide-y divide-[#F0F2F5] !py-1">
        <li v-for="w in visibleTodo" :key="w.key" class="flex items-center gap-4 py-3.5">
          <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EEF2F7] max-sm:hidden"><i class="fa-solid fa-folder-open text-[14px] text-[#1B3A5C]"></i></span>
          <div class="min-w-0 flex-1">
            <h3 class="text-[14px] font-bold leading-[21px] text-[#111]">{{ w.title }}</h3>
            <p class="text-[12px] leading-[18px] text-[#666]">{{ w.course.title }} · <span :class="w.ready && 'font-semibold text-[#1A5C3A]'">{{ w.ready ? '單元上完了，可以動手做' : `課程進度 ${w.course.progress}%` }}</span></p>
          </div>
          <button type="button" class="btn" :class="{ 'btn-ghost': !w.ready }" :aria-label="`繳交：${w.title}`" @click="editing = w.key">繳交</button>
        </li>
      </ul>
      <button v-if="todo.length > SHOWN && !showAll" type="button" class="mt-2 min-h-10 text-[13px] font-semibold text-[#3672B5] hover:underline" @click="showAll = true">顯示其他 {{ todo.length - SHOWN }} 件</button>
    </section>

    <section v-if="!learning.works.length" class="panel py-16 text-center">
      <p class="text-[15px] font-semibold text-[#333]">還沒有作品</p>
      <p class="mt-1 text-[13px] text-[#666]">每門課都會留下一件作品，上完就能收在這裡，做成求職用的作品集。</p>
      <router-link :to="{ name: 'search' }" class="btn mt-5">探索課程</router-link>
    </section>

    <AssignmentDialog v-if="current" :key="current.key" :course-id="current.course.id" :module="{ ...current.unit, submission: current.submission }" @close="editing = ''" />
  </div>
</template>
