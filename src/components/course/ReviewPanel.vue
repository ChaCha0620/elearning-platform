<script setup>
import { computed, ref } from 'vue'
import { useAuth } from '../../composables/useAuth.js'
import { useToast } from '../../composables/useToast.js'
import { useCommunityStore } from '../../stores/community.js'
import { timeAgo } from '../../utils/format.js'

const props = defineProps({
  course: { type: Object, required: true },
  /** 課程進度達 20% 才能評價，避免還沒上就評分 */
  progress: { type: Number, default: 0 },
  owned: { type: Boolean, default: false }
})
const MIN_PROGRESS = 20
const community = useCommunityStore()
const { userId } = useAuth()
const { toast } = useToast()

const reviews = computed(() => community.reviewsFor(props.course.id))
const mine = computed(() => reviews.value.find((r) => r.userId === userId.value))
const stars = ref(mine.value?.stars || 0)
const text = ref(mine.value?.text || '')

function submit() {
  community.saveReview(props.course.id, stars.value, text.value)
  toast('評價已儲存')
}
</script>

<template>
  <section aria-labelledby="review-title" class="panel">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 id="review-title" class="text-[24px] text-ink">課程評價</h2>
      <p class="flex items-center gap-2 text-[15px] text-body"><AppIcon name="star-fill" class="text-[22px] text-sun" /><b class="font-display text-[24px] font-normal leading-none text-ink">{{ course.rating }}</b>{{ course.students.toLocaleString() }} 位學生（示範數據）</p>
    </div>
    <form v-if="owned && progress >= MIN_PROGRESS" class="mt-5 rounded-[20px] bg-page p-4 md:p-5" @submit.prevent="submit">
      <div class="flex items-center" role="radiogroup" aria-label="評分">
        <button v-for="n in 5" :key="n" type="button" role="radio" :aria-checked="stars === n" :aria-label="`${n} 顆星`"
          class="grid size-11 place-items-center text-[28px] transition-transform duration-200 ease-(--ease-spring) hover:scale-125" :class="n <= stars ? 'text-sun' : 'text-line-strong'" @click="stars = n"><AppIcon name="star-fill" /></button>
      </div>
      <textarea v-model="text" rows="2" maxlength="300" placeholder="這門課對你有什麼幫助？" aria-label="評價內容" class="field mt-2"></textarea>
      <button class="btn btn-primary mt-3" :disabled="!stars">{{ mine ? '更新評價' : '送出評價' }}</button>
    </form>
    <p v-else-if="owned" class="mt-3 text-[15px] text-body">課程進度達 {{ MIN_PROGRESS }}% 後可以留下評價（目前 {{ progress }}%）。</p>
    <ul v-if="reviews.length" class="mt-4 divide-y-2 divide-dotted divide-line">
      <li v-for="r in reviews" :key="r.userId" class="py-4">
        <p class="flex items-center gap-2 text-[14px] text-mute"><b class="font-semibold text-ink">{{ r.author }}</b><span class="flex text-[15px] text-sun" role="img" :aria-label="`${r.stars} 顆星`"><AppIcon v-for="n in r.stars" :key="n" name="star-fill" /></span>{{ timeAgo(r.createdAt) }}</p>
        <p v-if="r.text" class="mt-1.5 whitespace-pre-line break-words text-[15px] leading-[1.65] text-body">{{ r.text }}</p>
      </li>
    </ul>
    <p v-else class="mt-3 text-[15px] text-body">還沒有人寫下文字評價。</p>
  </section>
</template>
