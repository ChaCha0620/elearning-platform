<script setup>
import { computed, ref } from 'vue'
import CatArt from '../common/CatArt.vue'
import CourseArt from '../common/CourseArt.vue'
import ModalHost from '../common/ModalHost.vue'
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
  <div class="grid grid-cols-1 gap-10">
    <section v-if="done.length" aria-label="已完成的作品">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <h2 class="text-[24px] text-ink">{{ done.length }} 件作品可以做成作品集</h2>
          <p class="mt-1 text-[15px] text-body">加上一句介紹，存成 PDF 就能附在履歷裡。</p>
        </div>
        <router-link :to="{ name: 'portfolio' }" class="btn btn-primary max-sm:w-full"><AppIcon name="file-text" />製作作品集</router-link>
      </div>
      <TransitionGroup name="list" tag="ul" class="relative mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <li v-for="w in done" :key="w.key" class="flex flex-col rounded-[24px] bg-white p-2 shadow-sm transition-[transform,box-shadow] duration-300 ease-(--ease-out) hover:-translate-y-1.5 hover:shadow-lg">
          <div class="relative overflow-hidden rounded-[18px]">
            <img v-if="w.submission.image" :src="w.submission.image" alt="" loading="lazy" class="aspect-[8/5] w-full bg-track object-cover" />
            <CourseArt v-else :course="getCourse(w.course.id)" kind="photo" class="aspect-[8/5] w-full" />
            <span class="absolute left-2.5 top-2.5 rounded-full px-3 py-2 font-display text-[13px] leading-none" :class="w.required ? 'bg-sun text-ink' : 'bg-white text-ink'">{{ w.kind }}</span>
          </div>
          <div class="flex flex-1 flex-col px-3 pb-3 pt-4">
            <h3 class="text-[18px] leading-[1.4] text-ink">{{ w.title }}</h3>
            <p class="mt-1 text-[14px] text-mute"><router-link :to="{ name: 'courseDetail', params: { id: w.course.id } }" class="-my-1 py-1 underline-offset-4 hover:underline">{{ w.course.title }}</router-link>・{{ formatDate(w.submission.submittedAt) }}</p>
            <p class="mb-4 mt-2.5 line-clamp-3 text-[15px] leading-[1.6] text-body">{{ w.submission.text }}</p>
            <div class="mt-auto flex gap-2">
              <a v-if="w.submission.link" :href="w.submission.link" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-sm">打開成果<AppIcon name="arrow-square-out" /></a>
              <button type="button" class="btn btn-ghost btn-sm" :aria-label="`編輯：${w.title}`" @click="editing = w.key">編輯</button>
            </div>
          </div>
        </li>
      </TransitionGroup>
    </section>

    <section v-if="todo.length" aria-labelledby="todo-works">
      <h2 id="todo-works" class="text-[24px] text-ink">{{ done.length ? '還可以補上的作品' : '從一件作品開始' }}</h2>
      <p class="mt-1 text-[15px] text-body">每門課都會留下一件作品。做好之後寫幾句說明、附上連結或圖片，就會收在這裡。</p>
      <TransitionGroup name="list" tag="ul" class="relative mt-4 grid gap-3">
        <li v-for="w in visibleTodo" :key="w.key" class="flex items-center gap-4 rounded-[22px] bg-white p-2 pr-4 shadow-sm">
          <CourseArt :course="getCourse(w.course.id)" kind="thumb" class="h-[72px] w-[115px] shrink-0 rounded-[16px] max-sm:h-16 max-sm:w-16" />
          <div class="min-w-0 flex-1">
            <h3 class="text-[17px] leading-[1.4] text-ink">{{ w.title }}</h3>
            <p class="text-[14px] leading-[1.5] text-mute">{{ w.course.title }}・<span :class="w.ready && 'font-semibold text-ok'">{{ w.ready ? '單元上完了，可以動手做' : `課程進度 ${w.course.progress}%` }}</span></p>
          </div>
          <button type="button" class="btn btn-sm shrink-0" :class="w.ready ? 'btn-green' : 'btn-soft'" :aria-label="`繳交：${w.title}`" @click="editing = w.key">繳交</button>
        </li>
      </TransitionGroup>
      <button v-if="todo.length > SHOWN && !showAll" type="button" class="dot-link mt-3" @click="showAll = true">顯示其他 {{ todo.length - SHOWN }} 件</button>
    </section>

    <section v-if="!learning.works.length" class="panel pb-12! text-center">
      <CatArt pose="type" class="mx-auto mb-3 w-[220px]" />
      <p class="font-display text-[20px] text-ink">還沒有作品</p>
      <p class="mt-1.5 text-[15px] text-mute">每門課都會留下一件作品，上完就能收在這裡，做成求職用的作品集。</p>
      <router-link :to="{ name: 'search' }" class="btn btn-primary mt-6">探索課程</router-link>
    </section>

    <ModalHost><AssignmentDialog v-if="current" :key="current.key" :course-id="current.course.id" :module="{ ...current.unit, submission: current.submission }" @close="editing = ''" /></ModalHost>
  </div>
</template>
