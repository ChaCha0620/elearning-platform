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
  <section ref="root" aria-label="討論區" class="rounded-2xl border border-[#E5E7EB] bg-white p-[22px]">
    <div class="mb-4 flex items-center justify-between gap-3">
      <h2 class="text-[14px] font-bold text-[#111]">{{ open ? '討論區' : '同學常問的問題' }}</h2>
      <button v-if="all.length" type="button" :aria-expanded="open" class="min-h-9 text-[13px] font-medium text-[#1B3A5C] transition-colors hover:text-[#2563EB]" @click="open = !open">{{ open ? '收合 ↑' : `前往討論區（${all.length}）→` }}</button>
    </div>

    <QuestionPanel v-if="open" :course-id="courseId" :can-ask="canAsk" />
    <template v-else>
      <ul v-if="top.length" class="flex flex-col gap-[10px]">
        <li v-for="q in top" :key="q.id" class="rounded-[10px] border border-[#F0F2F5] bg-[#F9FAFB] px-[15px] pb-2.5 pt-3">
          <p class="flex items-start gap-2 text-[13px] font-semibold leading-[20px] text-[#111]"><span class="mt-px shrink-0 rounded bg-[#EEF2F7] px-[6px] text-[12px] font-extrabold leading-[18px] text-[#1B3A5C]">Q</span>{{ q.text }}</p>
          <p class="mt-2 flex items-start gap-2 text-[13px] leading-[20px] text-[#444]"><span class="mt-px shrink-0 rounded bg-[#D4EFE1] px-[6px] text-[12px] font-extrabold leading-[18px] text-[#1A5C3A]">A</span>{{ (q.replies.find((r) => r.isInstructor) || q.replies[0]).text }}</p>
          <p class="mt-2.5 flex items-center justify-between border-t border-[#F0F2F5] pt-2 text-[12px] text-[#666]">
            <span><template v-if="q.helpful"><i class="fa-regular fa-thumbs-up mr-1"></i>{{ q.helpful }} 人覺得有幫助</template></span>
            <span v-if="q.replies.some((r) => r.isInstructor)" class="rounded bg-[#D4EFE1] px-[7px] py-[2px] font-semibold text-[#1A5C3A]">✓ 講師回覆</span>
          </p>
        </li>
      </ul>
      <p v-else class="py-4 text-center text-[13px] text-[#666]">{{ all.length ? '有同學發問了，還在等回覆' : '還沒有人發問' }}</p>
      <button v-if="canAsk" type="button" class="mt-3 flex min-h-11 w-full items-center justify-center gap-[6px] rounded-[10px] border border-dashed border-[#C9CED6] text-[13px] font-medium text-[#444] transition-all duration-200 hover:border-[#1B3A5C] hover:bg-[#F9FAFB] hover:text-[#1B3A5C]" @click="openAll(true)"><i class="fa-solid fa-plus text-[12px]"></i>提問新問題</button>
      <p v-else class="mt-3 text-center text-[12px] text-[#666]">加入課程後就能發問</p>
    </template>
  </section>
</template>
