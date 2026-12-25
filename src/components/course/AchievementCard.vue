<script setup>
/** 和這門課有關、還沒解鎖的成就；資料來自 rewards store 的 badges */
import MedalArt from '../common/MedalArt.vue'

defineProps({ badge: { type: Object, required: true } })
</script>

<template>
  <section aria-label="即將解鎖的成就" class="panel relative overflow-hidden">
    <span aria-hidden="true" class="absolute -right-12 -top-16 size-[200px] rounded-full bg-warn-soft"></span>
    <h2 class="panel-title relative">即將解鎖的成就</h2>
    <div class="relative mt-3 flex items-center gap-4">
      <MedalArt :index="badge.art" locked class="size-[96px] shrink-0" />
      <div class="min-w-0">
        <h3 class="text-[18px] text-ink">{{ badge.name }}</h3>
        <p class="mt-1 text-[14px] leading-[1.6] text-body">{{ badge.description }}，就能解鎖並獲得 <b class="font-semibold text-warn">{{ badge.rewardLabel }}</b></p>
      </div>
    </div>
    <div class="mt-4 flex items-center justify-between text-[14px]"><span class="text-body">解鎖進度</span><b class="font-display font-normal text-ink">{{ badge.progress }}%</b></div>
    <div class="relative mt-2 h-3 rounded-full bg-sunken" :class="badge.goal && 'mb-7'">
      <div class="h-full rounded-full bg-sun transition-all duration-700 ease-(--ease-out)" :style="{ width: badge.progress + '%' }"></div>
      <!-- 解鎖門檻 -->
      <span v-if="badge.goal" class="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink bg-white" :style="{ left: badge.goal + '%' }"><span class="absolute left-1/2 top-[19px] -translate-x-1/2 text-[13px] leading-4 text-mute">{{ badge.goal }}%</span></span>
    </div>
    <p class="mt-2 text-[14px] text-body">{{ badge.remainText }}</p>
  </section>
</template>
