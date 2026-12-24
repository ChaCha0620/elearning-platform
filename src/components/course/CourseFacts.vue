<script setup>
import { computed } from 'vue'
import { usePrefsDialog } from '../../composables/usePrefsDialog.js'
import { topicOf } from '../../data/domains.js'
import { useProfileStore } from '../../stores/profile.js'
import { weeksFor } from '../../utils/fit.js'

/** 決定前會問的幾件事：要多久、怎麼上、要準備什麼、對應哪些職務 */
const props = defineProps({ course: { type: Object, required: true } })
const profile = useProfileStore()
const { openPrefs } = usePrefsDialog()
const hours = computed(() => profile.prefs?.hours || profile.weeklyGoal)
const topic = computed(() => topicOf(props.course))
</script>

<template>
  <section aria-label="上課資訊" class="rounded-2xl border border-[#E4E6EA] bg-white p-5 md:p-[22px]">
    <h2 class="text-[15px] font-extrabold text-[#111]">上課資訊</h2>
    <dl class="mt-4 space-y-4 text-[14px] leading-[21px]">
      <div class="flex gap-3">
        <dt class="grid size-9 shrink-0 place-items-center rounded-lg bg-[#EEF2F7] text-[13px] text-[#1B3A5C]"><i class="fa-regular fa-clock" aria-hidden="true"></i><span class="sr-only">時間</span></dt>
        <dd class="text-[#333]"><b class="font-bold text-[#111]">每週 {{ hours }} 小時，約 {{ weeksFor(course.hours, hours) }} 週</b><span class="block text-[13px] text-[#666]">{{ course.lessonCount }} 章，每章約 {{ course.lessonMinutes }} 分鐘 · <button type="button" class="-my-2 py-2 font-semibold text-[#3672B5] hover:underline" @click="openPrefs()">改我的時間</button></span></dd>
      </div>
      <div class="flex gap-3">
        <dt class="grid size-9 shrink-0 place-items-center rounded-lg bg-[#EEF2F7] text-[13px] text-[#1B3A5C]"><i class="fa-solid fa-hammer" aria-hidden="true"></i><span class="sr-only">上課方式</span></dt>
        <dd class="min-w-0 flex-1 text-[#333]">
          <b class="font-bold text-[#111]">實作 {{ course.practice }}%</b>、觀念 {{ 100 - course.practice }}%
          <span class="mt-1.5 flex h-2 overflow-hidden rounded-full bg-[#C9D6E4]" aria-hidden="true"><span class="bg-[#3672B5]" :style="{ width: course.practice + '%' }"></span></span>
        </dd>
      </div>
      <div class="flex gap-3">
        <dt class="grid size-9 shrink-0 place-items-center rounded-lg bg-[#EEF2F7] text-[13px] text-[#1B3A5C]"><i class="fa-solid fa-laptop" aria-hidden="true"></i><span class="sr-only">需要準備</span></dt>
        <dd class="text-[#333]"><span class="block text-[13px] text-[#666]">需要準備</span>{{ course.tools }}</dd>
      </div>
      <div class="flex gap-3">
        <dt class="grid size-9 shrink-0 place-items-center rounded-lg bg-[#EEF2F7] text-[13px] text-[#1B3A5C]"><i class="fa-solid fa-briefcase" aria-hidden="true"></i><span class="sr-only">對應職務</span></dt>
        <dd class="text-[#333]"><span class="block text-[13px] text-[#666]">對應職務</span>{{ topic.jobs.join('、') }}</dd>
      </div>
    </dl>
  </section>
</template>
