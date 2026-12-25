<script setup>
import { computed } from 'vue'
import LevelDots from '../common/LevelDots.vue'
import { useAddCourse } from '../../composables/useAddCourse.js'
import { useFit } from '../../composables/useFit.js'
import { courses, levels } from '../../data/courses.js'

/** 模組地圖：一列一個主題、一欄一種程度，勾選就加入組合 */
const props = defineProps({
  domain: { type: Object, required: true },
  level: { type: String, default: '全部' },
  topId: { type: Number, default: null }
})
const { toggle, isInCart, isOwned } = useAddCourse()
const { fit, prereqs, user } = useFit()

const topics = computed(() => props.domain.topics.map((t) => {
  const list = courses.filter((c) => c.category === props.domain.name && c.topic === t.name)
  return {
    ...t,
    count: list.length,
    byLevel: levels.filter((l) => props.level === '全部' || props.level === l.name).map((l) => ({ ...l, modules: list.filter((c) => c.level === l.name).map(describe) }))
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
  <div class="grid gap-4">
    <section v-for="t in topics" :key="t.name" :aria-label="t.name" class="rounded-[26px] p-4 md:p-6" :style="{ background: domain.theme.light }">
      <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span class="grid size-11 place-items-center rounded-full text-[24px] text-white" :style="{ background: domain.color }"><AppIcon :name="t.icon" /></span>
        <h3 class="text-[20px] text-ink">{{ t.name }}</h3>
        <span class="text-[14px] text-body">{{ t.count }} 門</span>
        <span class="text-[14px] text-body max-md:w-full md:ml-auto">對應職務：{{ t.jobs.join('、') }}</span>
      </div>
      <p class="mt-2.5 text-[15px] leading-[1.7] text-body">{{ t.desc }}<b v-if="domain.either?.includes(t.name)" class="font-semibold text-warn">（{{ domain.either.join(' 與 ') }} 選一個就好）</b></p>

      <div class="mt-4 grid gap-4" :class="level === '全部' && 'md:grid-cols-3'">
        <div v-for="l in t.byLevel" :key="l.name" class="min-w-0" :class="!l.modules.length && level === '全部' && 'max-md:hidden'">
          <p class="mb-2.5 flex items-center gap-2 font-display text-[15px]" :style="{ color: domain.theme.ink }"><LevelDots :level="l.name" />{{ l.name }}</p>
          <p v-if="!l.modules.length" class="rounded-2xl border-2 border-dashed border-ink/15 px-4 py-5 text-center text-[14px] text-body">這個主題沒有{{ l.name }}課</p>
          <ul class="grid gap-2.5" :class="level !== '全部' && 'md:grid-cols-3'">
            <li v-for="m in l.modules" :key="m.id" class="flex items-start gap-3 rounded-[18px] border-2 bg-white p-3 transition-[border-color,box-shadow] duration-200"
              :class="m.inCart ? 'border-ok shadow-md' : m.owned || m.known ? 'border-transparent bg-white/60!' : 'border-transparent hover:shadow-md'">
              <span v-if="m.owned || m.known" class="grid size-6 shrink-0 place-items-center rounded-[8px] bg-ok-soft text-[13px] text-ok"><AppIcon name="check" /></span>
              <button v-else type="button" role="checkbox" :aria-checked="m.inCart" :aria-label="`${m.inCart ? '移除' : '加入'}「${m.title}」`" @click="toggle(m)"
                class="relative grid size-6 shrink-0 place-items-center rounded-[8px] border-2 text-[13px] text-white transition-[background-color,border-color,transform] duration-200 after:absolute after:-inset-2.5 after:content-[''] active:scale-90"
                :class="m.inCart ? 'border-ok bg-ok' : 'border-faint hover:border-brand'"><AppIcon v-if="m.inCart" name="check" /></button>
              <router-link :to="{ name: 'courseDetail', params: { id: m.id } }" class="group/m min-w-0 flex-1">
                <span class="block font-display text-[15px] leading-[1.45] text-ink group-hover/m:underline">{{ m.title }}</span>
                <span class="mt-1 block text-[13px] text-mute">{{ m.hours }} 小時・{{ m.owned ? '已擁有' : m.known ? '已經會了' : m.price }}</span>
                <span v-if="m.fit" class="mt-1 flex items-center gap-1 text-[13px] font-semibold" :style="{ color: m.fit.verdict.color }"><AppIcon v-if="m.id === topId" name="star-fill" class="text-sun" />{{ m.id === topId ? '最推薦' : '適配度' }} {{ m.fit.percent }}%</span>
                <span v-if="m.missing.length && !m.owned && !m.known" class="mt-1 block text-[13px] leading-[1.45]" :class="m.inCart ? 'font-semibold text-warn' : 'text-mute'" :title="m.missing.map((c) => c.title).join('、')">先修：{{ m.missing.length > 1 ? `${m.missing.length} 門` : m.missing[0].title }}</span>
              </router-link>
            </li>
          </ul>
        </div>
      </div>
    </section>
  </div>
</template>
