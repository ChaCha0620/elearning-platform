<script setup>
import { computed, ref, watch } from 'vue'
import { useBusy } from '../../composables/useBusy.js'
import { useCommunity } from '../../composables/useCommunity.js'
import { useToast } from '../../composables/useToast.js'
import { MIN_REVIEW_PROGRESS, REVIEW_MAX } from '../../utils/communityRules.js'
import { timeAgo } from '../../utils/format.js'

const props = defineProps({
  course: { type: Object, required: true },
  progress: { type: Number, default: 0 },
  owned: { type: Boolean, default: false }
})
const { community, reviews, demoOnly } = useCommunity(() => props.course.id)
const { toast } = useToast()
const { busy, run } = useBusy()

/* 寫過的帶進表單；還沒送出的內容不會被重讀的結果蓋掉 */
const mine = computed(() => reviews.value.find((r) => r.mine))
const stars = ref(0)
const text = ref('')
watch(mine, (now, before) => {
  if (stars.value !== (before?.stars || 0) || text.value !== (before?.text || '')) return
  stars.value = now?.stars || 0
  text.value = now?.text || ''
}, { immediate: true })

async function submit() {
  if (await run(() => community.saveReview(props.course.id, stars.value, text.value))) toast('評價已儲存')
}
const remove = (id) => run(async () => {
  const undo = await community.remove('reviews', props.course.id, id)
  toast('評價已刪除', { action: '復原', onAction: () => run(undo) })
})
</script>

<template>
  <section aria-labelledby="review-title" class="panel">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 id="review-title" class="text-[24px] text-ink">課程評價</h2>
      <p class="flex items-center gap-2 text-[15px] text-body"><AppIcon name="star-fill" class="text-[22px] text-sun" /><b class="font-display text-[24px] font-normal leading-none text-ink">{{ course.rating }}</b>{{ course.students.toLocaleString() }} 位學生（示範數據）</p>
    </div>
    <form v-if="owned && progress >= MIN_REVIEW_PROGRESS && !demoOnly" class="mt-5 rounded-[20px] bg-page p-4 md:p-5" @submit.prevent="submit">
      <div class="flex items-center" role="radiogroup" aria-label="評分">
        <button v-for="n in 5" :key="n" type="button" role="radio" :aria-checked="stars === n" :aria-label="`${n} 顆星`"
          class="grid size-11 place-items-center text-[28px] transition-transform duration-200 ease-(--ease-spring) hover:scale-125" :class="n <= stars ? 'text-sun' : 'text-line-strong'" @click="stars = n"><AppIcon name="star-fill" /></button>
      </div>
      <textarea v-model="text" rows="2" :maxlength="REVIEW_MAX" placeholder="這門課對你有什麼幫助？" aria-label="評價內容" class="field mt-2"></textarea>
      <button class="btn btn-primary mt-3" :disabled="!stars || busy">{{ mine ? '更新評價' : '送出評價' }}</button>
    </form>
    <p v-else-if="owned && demoOnly" class="mt-3 text-[15px] text-body">示範帳號不能留下評價，註冊自己的帳號就可以。</p>
    <p v-else-if="owned" class="mt-3 text-[15px] text-body">課程進度達 {{ MIN_REVIEW_PROGRESS }}% 後可以留下評價（目前 {{ progress }}%）。</p>
    <ul v-if="reviews.length" class="mt-4 divide-y-2 divide-dotted divide-line">
      <li v-for="r in reviews" :key="r.id" class="py-4">
        <p class="flex items-center gap-2 text-[14px] text-mute"><b class="font-semibold text-ink">{{ r.author }}</b><span class="flex text-[15px] text-sun" role="img" :aria-label="`${r.stars} 顆星`"><AppIcon v-for="n in r.stars" :key="n" name="star-fill" /></span>{{ timeAgo(r.createdAt) }}<button v-if="r.removable" type="button" class="min-h-6 font-medium hover:text-bad" @click="remove(r.id)">刪除</button></p>
        <p v-if="r.text" class="mt-1.5 whitespace-pre-line break-words text-[15px] leading-[1.65] text-body">{{ r.text }}</p>
      </li>
    </ul>
    <p v-else class="mt-3 text-[15px] text-body">還沒有人寫下文字評價。</p>
  </section>
</template>
