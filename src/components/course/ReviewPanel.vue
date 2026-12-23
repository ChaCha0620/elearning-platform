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
  <section class="panel">
    <div class="flex items-center justify-between">
      <h2 class="panel-title">課程評價</h2>
      <span class="text-[13px] text-[#555]"><i class="fa-solid fa-star text-[#D97706]"></i> <b class="text-[#111]">{{ course.rating }}</b> · {{ course.students.toLocaleString() }} 位學生（示範數據）</span>
    </div>
    <form v-if="owned && progress >= MIN_PROGRESS" class="mt-4 rounded-xl bg-[#F8F9FA] p-4" @submit.prevent="submit">
      <div class="flex items-center gap-1" role="radiogroup" aria-label="評分">
        <button v-for="n in 5" :key="n" type="button" role="radio" :aria-checked="stars === n" :aria-label="`${n} 顆星`"
          class="text-[20px] transition-transform hover:scale-110" :class="n <= stars ? 'text-[#D97706]' : 'text-[#CBD2DA]'" @click="stars = n">
          <i class="fa-solid fa-star"></i>
        </button>
      </div>
      <textarea v-model="text" rows="2" maxlength="300" placeholder="這門課對你有什麼幫助？" aria-label="評價內容" class="field mt-2"></textarea>
      <button class="btn mt-2 !py-2" :disabled="!stars">{{ mine ? '更新評價' : '送出評價' }}</button>
    </form>
    <p v-else-if="owned" class="mt-3 text-[13px] text-[#666]">課程進度達 {{ MIN_PROGRESS }}% 後可以留下評價（目前 {{ progress }}%）。</p>
    <ul class="mt-4 flex flex-col gap-3">
      <li v-for="r in reviews" :key="r.userId" class="border-t border-[#EEF0F3] pt-3">
        <p class="text-[12px] text-[#666]"><b class="text-[13px] text-[#222]">{{ r.author }}</b> · {{ '★'.repeat(r.stars) }} · {{ timeAgo(r.createdAt) }}</p>
        <p v-if="r.text" class="mt-1 whitespace-pre-line break-words text-[13px] text-[#333]">{{ r.text }}</p>
      </li>
    </ul>
    <p v-if="!reviews.length" class="text-[13px] text-[#666]">還沒有文字評價。</p>
  </section>
</template>
