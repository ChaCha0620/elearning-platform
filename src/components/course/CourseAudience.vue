<script setup>
import { computed } from 'vue'
import MiniCourse from '../common/MiniCourse.vue'
import { useCart } from '../../composables/useCart.js'
import { useFit } from '../../composables/useFit.js'
import { getCourse } from '../../data/courses.js'
import { useProfileStore } from '../../stores/profile.js'

/** 適合誰、不適合誰（附上更適合的課）、修課前要會什麼 */
const props = defineProps({ course: { type: Object, required: true } })
const profile = useProfileStore()
const { prereqs } = useFit()
const { isInCart, addToCart } = useCart()

const list = computed(() => prereqs(props.course))
const others = computed(() => props.course.notFor.map((n) => ({ who: n.who, course: getCourse(n.instead) })))

const statusOf = {
  owned: () => ({ text: '已擁有', class: 'bg-ok-soft text-ok' }),
  known: () => ({ text: '你已經會了', class: 'bg-ok-soft text-ok' }),
  assumed: () => ({ text: '依你的程度推測已具備', class: 'bg-brand-soft text-brand-deep' }),
  cart: () => ({ text: '在購物車', class: 'bg-ok-soft text-ok' }),
  missing: () => ({ text: '還沒學過', class: 'bg-warn-soft text-warn' })
}
</script>

<template>
  <section aria-labelledby="audience-title" class="panel">
    <h2 id="audience-title" class="text-[24px] text-ink">適合什麼樣的人</h2>
    <div class="mt-5 grid gap-4 md:grid-cols-2">
      <div class="rounded-[22px] bg-ok-soft p-5 md:p-6">
        <h3 class="flex items-center gap-2 text-[17px] text-ok"><AppIcon name="thumbs-up-fill" class="text-[20px]" />適合你，如果你</h3>
        <ul class="mt-3.5 grid gap-2.5 text-[16px] leading-[1.6] text-ink">
          <li v-for="s in course.suits" :key="s" class="flex gap-2.5"><span class="mt-[9px] size-2 shrink-0 rounded-full bg-ok"></span>{{ s }}</li>
        </ul>
      </div>
      <div class="rounded-[22px] bg-warn-soft p-5 md:p-6">
        <h3 class="flex items-center gap-2 text-[17px] text-warn"><AppIcon name="arrows-clockwise" class="text-[20px]" />這種情況，建議換一門</h3>
        <ul class="mt-3.5 grid gap-4 text-[16px] leading-[1.6] text-ink">
          <li v-for="n in others" :key="n.who">
            <p>{{ n.who }}</p>
            <MiniCourse class="mt-2" :course="n.course" :note="`${n.course.level}・${n.course.price}`" />
          </li>
        </ul>
      </div>
    </div>

    <h2 class="mt-9 text-[24px] text-ink">修課前提</h2>
    <p class="mt-1.5 text-[16px] leading-[1.7] text-body">{{ course.ready }}{{ list.length ? '。自學過也可以，不一定要在這裡上過課' : '' }}</p>
    <ul v-if="list.length" class="mt-4 grid gap-2.5">
      <li v-for="p in list" :key="p.course.id" class="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[20px] bg-page p-2 pr-4">
        <MiniCourse class="min-w-0 flex-1 basis-[250px] bg-transparent! ring-0! hover:shadow-none!" :course="p.course" :note="p.course.level" />
        <span class="rounded-full px-3 py-1.5 text-[13px] font-semibold leading-none max-sm:ml-2" :class="statusOf[p.status]().class">{{ statusOf[p.status]().text }}</span>
        <template v-if="p.status === 'missing' || p.status === 'assumed'">
          <button v-if="!isInCart(p.course.id)" type="button" class="btn btn-ghost btn-sm" @click="addToCart(p.course.id)">一起加入</button>
          <span v-else class="inline-flex items-center gap-1 text-[14px] font-semibold text-ok"><AppIcon name="check" />在購物車</span>
          <button v-if="p.status === 'missing'" type="button" class="dot-link" @click="profile.toggleKnown(p.course.id)">我已經會了</button>
        </template>
        <button v-else-if="p.status === 'known' && profile.isKnown(p.course.id)" type="button" class="dot-link" @click="profile.toggleKnown(p.course.id)">改成還沒</button>
      </li>
    </ul>
  </section>
</template>
