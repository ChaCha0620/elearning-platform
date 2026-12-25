<script setup>
import { computed, nextTick, ref } from 'vue'
import QuestionPanel from '../common/QuestionPanel.vue'
import { useCommunityStore } from '../../stores/community.js'

/** 先列同學最常問的兩題；需要更多時在原地展開整個討論區 */
const props = defineProps({
  courseId: { type: Number, required: true },
  canAsk: { type: Boolean, default: false }
})
const community = useCommunityStore()
const all = computed(() => community.questionsFor(props.courseId))
const top = computed(() => all.value.filter((q) => q.replies.length).sort((a, b) => b.helpful - a.helpful).slice(0, 2))

const open = ref(false)
const root = ref(null)
function openAll(focus) {
  open.value = true
  if (focus) nextTick(() => root.value.querySelector('textarea')?.focus())
}
</script>

<template>
  <section ref="root" aria-label="討論區" class="panel">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-x-3">
      <h2 class="panel-title">{{ open ? '討論區' : '同學常問的問題' }}</h2>
      <button v-if="all.length" type="button" :aria-expanded="open" class="dot-link" @click="open = !open">{{ open ? '收合' : `全部 ${all.length} 則` }}</button>
    </div>

    <QuestionPanel v-if="open" :course-id="courseId" :can-ask="canAsk" />
    <template v-else>
      <ul v-if="top.length" class="grid gap-3">
        <li v-for="q in top" :key="q.id" class="rounded-[18px] bg-page p-4">
          <p class="font-display text-[15px] leading-[1.6] text-ink">{{ q.text }}</p>
          <p class="mt-2 text-[15px] leading-[1.65] text-body">{{ (q.replies.find((r) => r.isInstructor) || q.replies[0]).text }}</p>
          <p class="mt-3 flex items-center gap-4 text-[13px] text-mute">
            <span v-if="q.replies.some((r) => r.isInstructor)" class="inline-flex items-center gap-1 font-semibold text-ok"><AppIcon name="seal-check-fill" />講師回覆</span>
            <span v-if="q.helpful"><AppIcon name="thumbs-up" class="mr-1" />{{ q.helpful }} 人覺得有幫助</span>
          </p>
        </li>
      </ul>
      <p v-else class="py-4 text-center text-[15px] text-body">{{ all.length ? '有同學發問了，還在等回覆' : '還沒有人發問' }}</p>
      <button v-if="canAsk" type="button" class="btn btn-soft mt-3 w-full" @click="openAll(true)"><AppIcon name="plus" />問一個問題</button>
      <p v-else class="mt-4 text-center text-[14px] text-mute">加入課程後就能發問</p>
    </template>
  </section>
</template>
