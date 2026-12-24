<script setup>
import { computed } from 'vue'
import LevelTag from '../common/LevelTag.vue'
import { useCart } from '../../composables/useCart.js'
import { useFit } from '../../composables/useFit.js'
import { getCourse } from '../../data/courses.js'
import { useProfileStore } from '../../stores/profile.js'
import { userLevels } from '../../utils/fit.js'

/** 適合誰、不適合誰（附上更適合的課）、修課前要會什麼 */
const props = defineProps({ course: { type: Object, required: true } })
const profile = useProfileStore()
const { prereqs } = useFit()
const { isInCart, addToCart } = useCart()

const list = computed(() => prereqs(props.course))
const others = computed(() => props.course.notFor.map((n) => ({ who: n.who, course: getCourse(n.instead) })))

const statusOf = {
  owned: () => ({ text: '已擁有', class: 'bg-[#D4EFE1] text-[#1A5C3A]' }),
  known: () => ({ text: '你已經會了', class: 'bg-[#D4EFE1] text-[#1A5C3A]' }),
  assumed: () => ({ text: `依你選的「${userLevels[profile.prefs.level].label}」推測已具備`, class: 'bg-[#EEF2F7] text-[#1B3A5C]' }),
  cart: () => ({ text: '✓ 在購物車', class: 'bg-[#D4EFE1] text-[#1A5C3A]' }),
  missing: () => ({ text: '還沒學過', class: 'bg-[#FFF1D6] text-[#7A5008]' })
}
</script>

<template>
  <section aria-labelledby="audience-title" class="rounded-2xl border border-[#E4E6EA] bg-white p-5 md:p-7">
    <h2 id="audience-title" class="text-[17px] font-extrabold tracking-[-0.425px] text-[#111]">適合什麼樣的人</h2>
    <div class="mt-4 grid gap-4 md:grid-cols-2">
      <div class="rounded-xl bg-[#F3FAF6] p-4 md:p-5">
        <h3 class="text-[13px] font-bold text-[#1A5C3A]">適合你，如果你</h3>
        <ul class="mt-2.5 space-y-2 text-[14px] leading-[21px] text-[#333]">
          <li v-for="s in course.suits" :key="s" class="flex gap-2.5"><i class="fa-solid fa-check mt-1 text-[12px] text-[#1A5C3A]"></i>{{ s }}</li>
        </ul>
      </div>
      <div class="rounded-xl bg-[#FFF9EC] p-4 md:p-5">
        <h3 class="text-[13px] font-bold text-[#7A5008]">這種情況，建議換一門</h3>
        <ul class="mt-2.5 space-y-3 text-[14px] leading-[21px] text-[#333]">
          <li v-for="n in others" :key="n.who">
            <p>{{ n.who }}</p>
            <router-link :to="{ name: 'courseDetail', params: { id: n.course.id } }" class="mt-1 inline-flex min-h-8 items-center gap-2 text-[13px] font-semibold text-[#2D5F97] hover:underline"><LevelTag :level="n.course.level" />{{ n.course.title }} →</router-link>
          </li>
        </ul>
      </div>
    </div>

    <h2 class="mt-8 text-[17px] font-extrabold tracking-[-0.425px] text-[#111]">修課前提</h2>
    <p class="mt-1.5 text-[14px] leading-[22px] text-[#444]">{{ course.ready }}{{ list.length ? '。自學過也可以，不一定要在這裡上過課' : '' }}</p>
    <ul v-if="list.length" class="mt-3 space-y-2">
      <li v-for="p in list" :key="p.course.id" class="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-[#E4E6EA] bg-[#FAFBFC] px-4 py-3">
        <LevelTag :level="p.course.level" />
        <router-link :to="{ name: 'courseDetail', params: { id: p.course.id } }" class="-my-1.5 min-w-0 flex-1 basis-[200px] py-1.5 text-[14px] font-bold text-[#111] hover:text-[#2D5F97] hover:underline">{{ p.course.title }}</router-link>
        <span class="rounded-md px-2.5 py-1 text-[12px] font-semibold" :class="statusOf[p.status]().class">{{ statusOf[p.status]().text }}</span>
        <template v-if="p.status === 'missing' || p.status === 'assumed'">
          <button v-if="!isInCart(p.course.id)" type="button" class="min-h-9 rounded-lg border border-[#D9DDE4] bg-white px-3 text-[12px] font-semibold text-[#444] transition-colors hover:bg-[#F3F4F6]" @click="addToCart(p.course.id)">一起加入</button>
          <span v-else class="text-[12px] font-semibold text-[#1A5C3A]">✓ 在購物車</span>
          <button v-if="p.status === 'missing'" type="button" class="min-h-9 rounded-lg px-2 text-[12px] font-semibold text-[#3672B5] hover:underline" @click="profile.toggleKnown(p.course.id)">我已經會了</button>
        </template>
        <button v-else-if="p.status === 'known' && profile.isKnown(p.course.id)" type="button" class="min-h-9 rounded-lg px-2 text-[12px] font-semibold text-[#3672B5] hover:underline" @click="profile.toggleKnown(p.course.id)">改成還沒</button>
      </li>
    </ul>
  </section>
</template>
