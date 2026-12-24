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
  <section aria-labelledby="review-title" class="rounded-2xl border border-[#E4E6EA] bg-white p-5 md:p-7">
    <div class="flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="review-title" class="text-[17px] font-extrabold tracking-[-0.425px] text-[#111]">課程評價</h2>
      <p class="text-[13px] text-[#555]"><i class="fa-solid fa-star text-[#D97706]"></i> <b class="text-[#111]">{{ course.rating }}</b> · {{ course.students.toLocaleString() }} 位學生（示範數據）</p>
    </div>
    <form v-if="owned && progress >= MIN_PROGRESS" class="mt-4 rounded-xl bg-[#F8F9FA] p-4" @submit.prevent="submit">
      <div class="flex items-center" role="radiogroup" aria-label="評分">
        <button v-for="n in 5" :key="n" type="button" role="radio" :aria-checked="stars === n" :aria-label="`${n} 顆星`"
          class="grid size-9 place-items-center text-[20px] transition-transform hover:scale-110" :class="n <= stars ? 'text-[#D97706]' : 'text-[#C3CAD3]'" @click="stars = n"><i class="fa-solid fa-star"></i></button>
      </div>
      <textarea v-model="text" rows="2" maxlength="300" placeholder="這門課對你有什麼幫助？" aria-label="評價內容" class="field mt-2"></textarea>
      <button class="btn mt-2" :disabled="!stars">{{ mine ? '更新評價' : '送出評價' }}</button>
    </form>
    <p v-else-if="owned" class="mt-3 text-[13px] text-[#666]">課程進度達 {{ MIN_PROGRESS }}% 後可以留下評價（目前 {{ progress }}%）。</p>
    <ul v-if="reviews.length" class="mt-4 divide-y divide-[#EEF0F3]">
      <li v-for="r in reviews" :key="r.userId" class="py-3">
        <p class="text-[13px] text-[#666]"><b class="text-[#222]">{{ r.author }}</b> · <span class="text-[#B45309]" :aria-label="`${r.stars} 顆星`">{{ '★'.repeat(r.stars) }}</span> · {{ timeAgo(r.createdAt) }}</p>
        <p v-if="r.text" class="mt-1 whitespace-pre-line break-words text-[14px] leading-[21px] text-[#333]">{{ r.text }}</p>
      </li>
    </ul>
    <p v-else class="mt-3 text-[13px] text-[#666]">還沒有人寫下文字評價。</p>
  </section>
</template>
