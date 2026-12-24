<script setup>
import { computed } from 'vue'
import { useAddCourse } from '../../composables/useAddCourse.js'
import { useFit } from '../../composables/useFit.js'
import { courses, levels } from '../../data/courses.js'

/** 模組地圖：一列一個主題、一欄一種程度，勾選就加入組合 */
const props = defineProps({
  domain: { type: Object, required: true },
  topId: { type: Number, default: null }
})
const { toggle, isInCart, isOwned } = useAddCourse()
const { fit, prereqs, user } = useFit()

const topics = computed(() => props.domain.topics.map((t) => {
  const list = courses.filter((c) => c.category === props.domain.name && c.topic === t.name)
  return {
    ...t,
    count: list.length,
    byLevel: levels.map((l) => ({ ...l, modules: list.filter((c) => c.level === l.name).map(describe) }))
  }
}))

function describe(c) {
  const missing = prereqs(c).filter((p) => p.status === 'missing').map((p) => p.course)
  return {
    ...c,
    owned: isOwned(c.id), inCart: isInCart(c.id), known: user.value.known.includes(c.id),
    fit: fit(c), missing
  }
}
</script>

<template>
  <section aria-labelledby="map-title" class="rounded-2xl border border-[#E4E6EA] bg-white p-5 md:p-7">
    <div class="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 id="map-title" class="text-lg font-bold text-[#111]">模組地圖</h2>
        <p class="mt-1 text-sm text-[#666]">每個主題都是獨立的，想學哪一格就勾哪一格</p>
      </div>
      <ul class="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#555]">
        <li v-for="l in levels" :key="l.name"><span class="mr-1.5 inline-block size-2 rounded-full" :style="{ background: l.color }"></span><b class="font-semibold">{{ l.name }}</b> {{ l.desc }}</li>
      </ul>
    </div>

    <div class="relative">
      <div class="absolute bottom-5 left-[19px] top-5 w-0.5 rounded-full bg-gradient-to-b from-[#E4E6EA] to-[#E4E6EA]/30 max-md:hidden"></div>
      <div v-for="t in topics" :key="t.name" class="relative flex gap-5 pb-6 last:pb-0">
        <div class="relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full text-white shadow-sm max-md:hidden" :style="{ backgroundColor: t.color }"><i :class="t.icon" class="text-sm"></i></div>
        <div class="min-w-0 flex-1 rounded-xl border border-[#E4E6EA] bg-[#FAFBFC] p-4 transition-shadow duration-200 hover:shadow-md md:p-5">
          <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span class="grid size-7 place-items-center rounded-md text-[12px] text-white md:hidden" :style="{ backgroundColor: t.color }"><i :class="t.icon"></i></span>
            <h3 class="text-[15px] font-bold text-[#111]">{{ t.name }}</h3>
            <span class="rounded-md bg-[#EEF2F7] px-2 py-0.5 text-[11px] font-semibold text-[#1B3A5C]">{{ t.count }} 門</span>
            <span class="ml-auto text-[12px] text-[#666] max-md:ml-0 max-md:w-full">對應職務：{{ t.jobs.join('、') }}</span>
          </div>
          <p class="mt-2 text-[13px] leading-[21px] text-[#555]">{{ t.desc }}<b v-if="domain.either?.includes(t.name)" class="font-semibold text-[#7A5008]">（{{ domain.either.join(' 與 ') }} 選一個就好）</b></p>

          <div class="mt-4 grid gap-3 md:grid-cols-3">
            <div v-for="l in t.byLevel" :key="l.name" class="min-w-0" :class="!l.modules.length && 'max-md:hidden'">
              <p class="mb-2 border-b-2 pb-1 text-[12px] font-bold" :style="{ color: l.color, borderColor: l.color + '55' }">{{ l.name }}</p>
              <p v-if="!l.modules.length" class="py-2 text-[12px] text-[#6E6E6E]">這個主題沒有{{ l.name }}課</p>
              <ul class="space-y-2">
                <li v-for="m in l.modules" :key="m.id" class="flex items-start gap-2.5 rounded-lg border bg-white p-2.5 transition-colors"
                  :class="m.inCart ? 'border-[#4A7C59] bg-[#F4FBF7]' : m.owned || m.known ? 'border-[#E4E6EA] bg-[#F8F9FA]' : 'border-[#E4E6EA] hover:border-[#9DB4CC]'">
                  <span v-if="m.owned || m.known" class="mt-0.5 grid size-5 shrink-0 place-items-center rounded bg-[#D4EFE1] text-[11px] text-[#1A5C3A]"><i class="fa-solid fa-check"></i></span>
                  <button v-else type="button" role="checkbox" :aria-checked="m.inCart" :aria-label="`${m.inCart ? '移除' : '加入'}「${m.title}」`" @click="toggle(m)"
                    class="relative mt-0.5 grid size-5 shrink-0 place-items-center rounded border-2 text-[11px] transition-colors after:absolute after:-inset-2.5 after:content-['']"
                    :class="m.inCart ? 'border-[#4A7C59] bg-[#4A7C59] text-white' : 'border-[#AEB6C1] text-transparent hover:border-[#1B3A5C]'"><i class="fa-solid fa-check"></i></button>
                  <router-link :to="{ name: 'courseDetail', params: { id: m.id } }" class="group/m min-w-0 flex-1">
                    <span class="block text-[13px] font-semibold leading-[18px] text-[#222] group-hover/m:text-[#2D5F97] group-hover/m:underline">{{ m.title }}</span>
                    <span class="mt-1 block text-[11px] leading-[16px] text-[#666]">{{ m.hours }} 小時 · {{ m.owned ? '已擁有' : m.known ? '已經會了' : m.price }}</span>
                    <span v-if="m.fit" class="mt-1 block text-[11px] font-bold leading-[16px]" :style="{ color: m.fit.verdict.color }">{{ m.id === topId ? '⭐ 最推薦' : '適配度' }} {{ m.fit.percent }}%</span>
                    <span v-if="m.missing.length && !m.owned && !m.known" class="mt-1 block text-[11px] leading-[16px]" :class="m.inCart ? 'font-semibold text-[#7A5008]' : 'text-[#6E6E6E]'" :title="m.missing.map((c) => c.title).join('、')">先修：{{ m.missing.length > 1 ? `${m.missing.length} 門` : m.missing[0].title }}</span>
                  </router-link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
