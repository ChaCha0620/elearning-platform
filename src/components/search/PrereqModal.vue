<script setup>
import { computed, ref } from 'vue'
import LevelTag from '../common/LevelTag.vue'
import { useAddCourse } from '../../composables/useAddCourse.js'
import { useCart } from '../../composables/useCart.js'
import { useDialog } from '../../composables/useDialog.js'
import { useFit } from '../../composables/useFit.js'
import { useProfileStore } from '../../stores/profile.js'
import { inOrder } from '../../utils/fit.js'

const { pending } = useAddCourse()
const { addToCart } = useCart()
const { prereqs } = useFit()
const profile = useProfileStore()

const course = pending.value
const root = ref(null)
const close = () => { pending.value = null }
useDialog(root, close)

/* 依建議的學習順序列出，並即時反映「我會了」 */
const list = computed(() => {
  const status = new Map(prereqs(course).map((p) => [p.course.id, p.status]))
  return inOrder(prereqs(course).map((p) => p.course)).map((c) => ({ ...c, status: status.get(c.id) }))
})
const missing = computed(() => list.value.filter((c) => c.status === 'missing'))
const statusText = { owned: '✓ 已擁有', known: '✓ 已經會了', assumed: '✓ 依你的程度應該會了', cart: '✓ 在購物車' }

function add(courses) {
  courses.forEach((c) => addToCart(c.id))
  close()
}
</script>

<template>
  <div class="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" @mousedown.self="close">
    <div ref="root" role="dialog" aria-modal="true" aria-labelledby="prereq-title"
      class="relative max-h-[90vh] w-full max-w-[480px] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl outline-none md:p-8">
      <button aria-label="關閉" @click="close"
        class="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full text-[#6E6E6E] transition-colors hover:bg-[#F3F4F6] hover:text-[#333]">
        <i class="fa-solid fa-xmark text-[20px]"></i>
      </button>

      <div class="mb-4 flex size-12 items-center justify-center rounded-xl bg-[#FFF3E0] text-xl">{{ missing.length ? '⚠' : '👍' }}</div>
      <h2 id="prereq-title" class="text-lg font-bold text-[#111]">{{ missing.length ? '先修課程提醒' : '先修都具備了' }}</h2>
      <p class="mt-2 text-sm leading-relaxed text-[#555]">
        <span class="font-semibold text-[#1B3A5C]">{{ course.title }}</span>
        是{{ course.level }}課程，建議先學過下面幾門。自學過也可以，按「我會了」就不再提醒。
      </p>

      <ul class="mt-4 space-y-2">
        <li v-for="(c, i) in list" :key="c.id" class="flex items-center gap-3 rounded-lg bg-[#F8F9FA] px-4 py-3">
          <span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#3672B5]/10 text-xs font-bold text-[#2D5F97]">{{ i + 1 }}</span>
          <span class="min-w-0 flex-1">
            <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="text-sm font-medium text-[#333] hover:text-[#3672B5] hover:underline" @click="close">{{ c.title }}</router-link>
            <span class="mt-1 flex items-center gap-2 text-[12px] text-[#666]"><LevelTag :level="c.level" />{{ c.hours }} 小時 · {{ c.price }}</span>
          </span>
          <button v-if="c.status === 'missing' || profile.isKnown(c.id)" :aria-pressed="profile.isKnown(c.id)" @click="profile.toggleKnown(c.id)"
            class="shrink-0 rounded-lg border px-3 py-2 text-[12px] font-semibold transition-colors"
            :class="profile.isKnown(c.id) ? 'border-[#1A5C3A] bg-[#EAFAF1] text-[#1A5C3A]' : 'border-[#D9DDE4] bg-white text-[#444] hover:border-[#1B3A5C]'">
            {{ profile.isKnown(c.id) ? '✓ 我會了' : '我會了' }}
          </button>
          <span v-else class="shrink-0 text-right text-[12px] font-semibold text-[#1A5C3A]">{{ statusText[c.status] }}</span>
        </li>
      </ul>

      <div class="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
        <button v-if="missing.length" data-autofocus @click="add([...missing, course])"
          class="flex-1 rounded-lg bg-[#1B3A5C] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#17314d]">
          連同先修加入（共 {{ missing.length + 1 }} 門）
        </button>
        <button @click="add([course])" class="flex-1 rounded-lg py-3 text-sm font-semibold transition-colors"
          :class="missing.length ? 'border border-[#D9DDE4] bg-white text-[#444] hover:bg-[#F3F4F6]' : 'bg-[#1B3A5C] text-white hover:bg-[#17314d]'">
          {{ missing.length ? '知道了，只加這門' : '加入這門課' }}
        </button>
      </div>
    </div>
  </div>
</template>
