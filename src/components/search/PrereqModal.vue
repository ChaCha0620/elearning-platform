<script setup>
import { computed, ref } from 'vue'
import StationCode from '../common/StationCode.vue'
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
    <div class="overlay z-[110]" @mousedown.self="emit('cancel')">
      <div ref="root" role="dialog" aria-modal="true" aria-labelledby="prereq-title" class="dialog max-w-[480px] p-6 md:p-7">
        <button aria-label="關閉" class="icon-btn absolute right-3 top-3" @click="emit('cancel')">
          <i class="fa-solid fa-xmark"></i>
        </button>
        <h2 id="prereq-title" class="mr-10 text-h3">{{ missing.length ? '這門課需要一些基礎' : '先修課都準備好了' }}</h2>
        <p class="mt-1 text-ui text-ink-2">「{{ course.title }}」是實戰課程，建議先學過這幾門。</p>

        <ul class="mt-4 divide-y divide-line">
          <li v-for="c in list" :key="c.id">
            <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="group flex items-center gap-3 py-3" @click="emit('cancel')">
              <StationCode :course-id="c.id" />
              <span class="min-w-0 flex-1 text-ui font-bold group-hover:underline">{{ c.title }}</span>
              <span class="shrink-0 text-ui" :class="c.owned ? 'font-bold text-ok' : 'text-ink-3'">{{ c.owned ? '已擁有' : c.inCart ? '在購物車' : c.price }}</span>
            </router-link>
          </li>
        </ul>

        <div class="mt-5 flex flex-col gap-2.5">
          <button v-if="missing.length" data-autofocus class="btn w-full" @click="emit('confirm', [...missing.map((c) => c.id), course.id])">
            連同先修一起加入・{{ money(total) }}
          </button>
          <button class="btn w-full" :class="missing.length && 'btn-ghost'" @click="emit('confirm', [course.id])">
            {{ missing.length ? `我有基礎，只加這門・${course.price}` : `加入購物車・${course.price}` }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
