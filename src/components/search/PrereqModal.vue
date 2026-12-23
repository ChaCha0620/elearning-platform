<script setup>
import { computed, ref } from 'vue'
import CourseCover from '../common/CourseCover.vue'
import { useCart } from '../../composables/useCart.js'
import { useDialog } from '../../composables/useDialog.js'
import { getCourse } from '../../data/courses.js'
import { prerequisites } from '../../data/prerequisites.js'
import { money } from '../../utils/format.js'

const props = defineProps({ course: { type: Object, required: true } })
/* confirm 帶著要加入購物車的課程 id */
const emit = defineEmits(['cancel', 'confirm'])
const { isOwned, isInCart } = useCart()

const list = computed(() => (prerequisites[props.course.id] || []).map((id) => ({ ...getCourse(id), owned: isOwned(id), inCart: isInCart(id) })))
const missing = computed(() => list.value.filter((c) => !c.owned && !c.inCart))
const total = computed(() => [props.course, ...missing.value].reduce((sum, c) => sum + c.priceValue, 0))

const root = ref(null)
useDialog(root, () => emit('cancel'))
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-black/50 p-4" @mousedown.self="emit('cancel')">
      <div ref="root" role="dialog" aria-modal="true" aria-labelledby="prereq-title" class="relative m-auto w-full max-w-[460px] rounded-2xl bg-white p-6 shadow-2xl md:p-7">
        <button aria-label="關閉" class="absolute right-4 top-4 grid size-10 place-items-center rounded-full text-[#5F6673] transition-colors hover:bg-[#F3F4F6]" @click="emit('cancel')">
          <i class="fa-solid fa-xmark text-[18px]"></i>
        </button>
        <h2 id="prereq-title" class="mr-10 text-[20px] font-black text-[#111]">{{ missing.length ? '這門課需要一些基礎' : '先修課都準備好了' }}</h2>
        <p class="mt-1 text-[14px] leading-[1.7] text-[#555]">「{{ course.title }}」是實戰課程，建議先學過這幾門。</p>

        <ul class="mt-4 divide-y divide-[#EDEFF3]">
          <li v-for="c in list" :key="c.id">
            <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="group flex items-center gap-3 py-3" @click="emit('cancel')">
              <CourseCover :course-id="c.id" compact class="h-10 w-14 shrink-0 rounded-[8px]" />
              <span class="min-w-0 flex-1 text-[14px] font-bold leading-5 text-[#111] group-hover:text-[#3672B5]">{{ c.title }}</span>
              <span class="shrink-0 text-[13px]" :class="c.owned ? 'font-bold text-[#1A5C3A]' : 'text-[#5F6673]'">{{ c.owned ? '已擁有' : c.inCart ? '在購物車' : c.price }}</span>
            </router-link>
          </li>
        </ul>

        <div class="mt-5 flex flex-col gap-2.5">
          <button v-if="missing.length" data-autofocus class="btn w-full !py-3 !text-[15px]" @click="emit('confirm', [...missing.map((c) => c.id), course.id])">
            連同先修一起加入・{{ money(total) }}
          </button>
          <button class="btn w-full !py-3 !text-[15px]" :class="missing.length && 'btn-ghost'" @click="emit('confirm', [course.id])">
            {{ missing.length ? `我有基礎，只加這門・${course.price}` : `加入購物車・${course.price}` }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
