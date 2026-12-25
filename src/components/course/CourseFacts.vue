<script setup>
import { computed, ref } from 'vue'
import { topicOf } from '../../data/domains.js'
import { useProfileStore } from '../../stores/profile.js'
import { weeksFor } from '../../utils/fit.js'
import { hourlyRates } from '../../utils/pricing.js'

/** 決定前會問的幾件事：要多久、怎麼上、要準備什麼、對應哪些職務、價格怎麼來 */
const props = defineProps({ course: { type: Object, required: true } })
const profile = useProfileStore()
const hours = computed(() => profile.prefs?.hours || profile.weeklyGoal)
const editing = ref(false)
const hourOptions = computed(() => [...new Set([3, 5, 8, 12, hours.value])].sort((a, b) => a - b))
const topic = computed(() => topicOf(props.course))
const rate = computed(() => hourlyRates[props.course.level])
</script>

<template>
  <section aria-label="上課資訊" class="panel">
    <h2 class="panel-title">上課資訊</h2>
    <dl class="mt-5 grid gap-5 text-[15px] leading-[1.6]">
      <div class="flex gap-4">
        <dt><AppIcon name="calendar-dots-duotone" class="text-[28px] text-brand" /><span class="sr-only">時間</span></dt>
        <dd class="min-w-0 flex-1 text-body"><b class="font-display font-normal text-ink">每週 {{ hours }} 小時，約 {{ weeksFor(course.hours, hours) }} 週</b><span class="block text-[14px]">{{ course.lessonCount }} 章，每章約 {{ course.lessonMinutes }} 分鐘</span><button type="button" class="dot-link text-[14px]!" :aria-expanded="editing" @click="editing = !editing">{{ editing ? '收起' : '改我的時間' }}</button>
          <span v-if="editing" role="radiogroup" aria-label="每週能上課幾小時" class="mt-1.5 flex w-fit items-center rounded-full bg-sunken p-1 pr-4">
            <button v-for="h in hourOptions" :key="h" type="button" role="radio" :aria-checked="hours === h" :aria-label="`每週 ${h} 小時`" class="min-h-9 min-w-10 rounded-full px-2 font-display text-[15px] transition-colors" :class="hours === h ? 'bg-brand text-white' : 'text-body hover:text-ink'" @click="profile.setWeeklyHours(h)">{{ h }}</button>
            <span class="ml-1.5 text-[14px]" aria-hidden="true">小時</span>
          </span>
        </dd>
      </div>
      <div class="flex gap-4">
        <dt><AppIcon name="hammer-duotone" class="text-[28px] text-brand" /><span class="sr-only">上課方式</span></dt>
        <dd class="min-w-0 flex-1 text-body">
          <b class="font-display font-normal text-ink">實作 {{ course.practice }}%</b>、觀念 {{ 100 - course.practice }}%
          <span class="mt-2 flex h-3 gap-0.5" aria-hidden="true"><span class="rounded-full bg-brand" :style="{ width: course.practice + '%' }"></span><span class="flex-1 rounded-full bg-line-strong"></span></span>
        </dd>
      </div>
      <div class="flex gap-4">
        <dt><AppIcon name="laptop-duotone" class="text-[28px] text-brand" /><span class="sr-only">需要準備</span></dt>
        <dd class="min-w-0 flex-1 text-ink"><span class="block text-[14px] text-mute">需要準備</span>{{ course.tools }}</dd>
      </div>
      <div class="flex gap-4">
        <dt><AppIcon name="briefcase-duotone" class="text-[28px] text-brand" /><span class="sr-only">對應職務</span></dt>
        <dd class="min-w-0 flex-1 text-ink"><span class="block text-[14px] text-mute">對應職務</span>{{ topic.jobs.join('、') }}</dd>
      </div>
      <div class="flex gap-4">
        <dt><AppIcon name="tag-duotone" class="text-[28px] text-brand" /><span class="sr-only">價格怎麼算</span></dt>
        <dd class="min-w-0 flex-1 text-ink"><span class="block text-[14px] text-mute">價格怎麼算</span>{{ course.level }}課每小時約 NT${{ rate.rate }}<span class="block text-[14px] text-body">{{ rate.why }}。同一種程度，每門課算法都一樣</span></dd>
      </div>
    </dl>
  </section>
</template>
