<script setup>
import { computed, ref } from 'vue'
import CourseArt from '../common/CourseArt.vue'
import ModalCard from '../common/ModalCard.vue'
import { useAddCourse } from '../../composables/useAddCourse.js'
import { useCart } from '../../composables/useCart.js'
import { useFit } from '../../composables/useFit.js'
import { useProfileStore } from '../../stores/profile.js'
import { flyToBag } from '../../utils/flyToBag.js'
import { inOrder } from '../../utils/fit.js'

const { pending } = useAddCourse()
const { addToCart } = useCart()
const { prereqs } = useFit()
const profile = useProfileStore()

const course = pending.value
const close = () => { pending.value = null }

/* 依建議的學習順序列出，並即時反映「我會了」 */
const list = computed(() => {
  const status = new Map(prereqs(course).map((p) => [p.course.id, p.status]))
  return inOrder(prereqs(course).map((p) => p.course)).map((c) => ({ ...c, status: status.get(c.id) }))
})
const missing = computed(() => list.value.filter((c) => c.status === 'missing'))
const statusText = { owned: '已擁有', known: '已經會了', assumed: '依你的程度應該會了', cart: '在購物車' }

const art = ref(null)
function add(courses) {
  courses.forEach((c) => addToCart(c.id))
  flyToBag(art.value.$el)
  close()
}
</script>

<template>
  <ModalCard labelledby="prereq-title" fixed width="max-w-[540px]" :layer="70" @close="close">
    <div class="flex-1 overflow-y-auto p-5 md:p-8">
      <span class="grid size-14 place-items-center rounded-full text-[28px]" :class="missing.length ? 'bg-warn-soft text-warn' : 'bg-ok-soft text-ok'"><AppIcon :name="missing.length ? 'footprints-duotone' : 'check'" /></span>
      <h2 id="prereq-title" class="mt-4 text-[24px] leading-[1.35] text-ink">{{ missing.length ? '先修課程提醒' : '先修都具備了' }}</h2>
      <p class="mt-1.5 text-[15px] leading-[1.7] text-body"><b class="font-semibold text-ink">{{ course.title }}</b> 是{{ course.level }}課程，建議先學過下面幾門。自學過也可以，按「我會了」就不再提醒。</p>

      <!-- 照順序一門接一門，最後才是這門課 -->
      <ul class="mt-5 grid gap-3">
        <li v-for="c in list" :key="c.id" class="relative flex items-center gap-3.5 rounded-[20px] bg-page p-2.5 pr-3">
          <span class="absolute left-[52px] top-full h-3 w-1.5" :class="c.status === 'missing' ? 'bg-track' : 'bg-ok'"></span>
          <CourseArt :course="c" kind="thumb" class="h-[60px] w-[90px] shrink-0 rounded-[14px]" />
          <span class="min-w-0 flex-1">
            <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="font-display text-[16px] leading-[1.4] text-ink underline-offset-4 hover:underline" @click="close">{{ c.title }}</router-link>
            <span class="mt-0.5 block text-[14px] text-mute">{{ c.level }}・{{ c.hours }} 小時・{{ c.price }}</span>
          </span>
          <button v-if="c.status === 'missing' || profile.isKnown(c.id)" type="button" :aria-pressed="profile.isKnown(c.id)" class="chip shrink-0 [--chip:var(--color-ok)]" @click="profile.toggleKnown(c.id)"><AppIcon v-if="profile.isKnown(c.id)" name="check" class="text-[13px]" />我會了</button>
          <span v-else class="flex max-w-[112px] shrink-0 items-center gap-1.5 text-[14px] font-semibold leading-[1.4] text-ok"><AppIcon name="check-circle-fill" class="text-[19px]" />{{ statusText[c.status] }}</span>
        </li>
        <li class="flex items-center gap-3.5 rounded-[20px] bg-brand-soft p-2.5 pr-4">
          <CourseArt ref="art" :course="course" kind="thumb" class="h-[60px] w-[90px] shrink-0 rounded-[14px]" />
          <span class="min-w-0 flex-1 font-display text-[16px] leading-[1.4] text-ink">{{ course.title }}</span>
          <span class="text-[14px] font-semibold text-brand-deep">這門課</span>
        </li>
      </ul>
    </div>

    <footer class="flex shrink-0 flex-col gap-2.5 border-t border-line px-5 pb-3 pt-4 *:flex-1 sm:flex-row-reverse md:px-8">
      <button v-if="missing.length" type="button" data-autofocus class="btn btn-primary" @click="add([...missing, course])">連同先修加入（共 {{ missing.length + 1 }} 門）</button>
      <button type="button" class="btn" :class="missing.length ? 'btn-ghost' : 'btn-primary'" @click="add([course])">{{ missing.length ? '知道了，只加這門' : '加入這門課' }}</button>
    </footer>
  </ModalCard>
</template>
