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
  <section>
    <div class="flex items-center justify-between">
      <h2 class="section-title">課程評價</h2>
      <span class="text-ui text-ink-2"><i class="fa-solid fa-star text-note text-ink"></i> <b class="text-ink">{{ course.rating }}</b>・{{ course.students.toLocaleString() }} 位學生（示範數據）</span>
    </div>
    <form v-if="owned && progress >= MIN_PROGRESS" class="mt-5 rounded-xl bg-paper p-5" @submit.prevent="submit">
      <div class="flex items-center gap-1" role="radiogroup" aria-label="評分">
        <button v-for="n in 5" :key="n" type="button" role="radio" :aria-checked="stars === n" :aria-label="`${n} 顆星`"
          class="grid size-11 place-items-center text-h3" :class="n <= stars ? 'text-ink' : 'text-line-2'" @click="stars = n">
          <i class="fa-solid fa-star"></i>
        </button>
      </div>
      <textarea v-model="text" rows="2" maxlength="300" placeholder="這門課對你有什麼幫助？" aria-label="評價內容" class="field mt-2"></textarea>
      <button class="btn mt-3" :disabled="!stars">{{ mine ? '更新評價' : '送出評價' }}</button>
    </form>
    <p v-else-if="owned" class="mt-3 text-ui text-ink-2">課程進度達 {{ MIN_PROGRESS }}% 後可以留下評價（目前 {{ progress }}%）。</p>
    <ul class="mt-5 divide-y divide-line">
      <li v-for="r in reviews" :key="r.userId" class="py-4">
        <p class="text-note text-ink-3"><b class="text-ui text-ink">{{ r.author }}</b>・{{ '★'.repeat(r.stars) }}・{{ timeAgo(r.createdAt) }}</p>
        <p v-if="r.text" class="mt-1 whitespace-pre-line break-words text-ui text-ink">{{ r.text }}</p>
      </li>
    </ul>
    <p v-if="!reviews.length" class="text-ui text-ink-2">還沒有文字評價。</p>
  </section>
</template>
