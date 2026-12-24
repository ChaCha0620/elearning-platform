<script setup>
/** 和這門課有關、還沒解鎖的成就；資料來自 rewards store 的 badges */
defineProps({ badge: { type: Object, required: true } })
</script>

<template>
  <section aria-label="即將解鎖的成就" class="relative overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-[22px]">
    <span class="pointer-events-none absolute -right-5 -top-5 size-[120px] rounded-full" style="background: radial-gradient(circle, rgba(27,58,92,0.08) 0%, transparent 70%)"></span>
    <h2 class="text-[14px] font-bold tracking-[0.8px] text-[#1B3A5C]">✦ 即將解鎖的成就</h2>

    <div class="mt-4 flex items-start gap-4">
      <span class="relative grid size-[60px] shrink-0 place-items-center rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.08)]" style="background: radial-gradient(circle at 35% 30%, #C5CDD6 0%, #8F99A5 100%)">
        <span class="text-[22px] font-bold leading-none text-white" aria-hidden="true">{{ badge.symbol }}</span>
        <span class="absolute -left-[6px] top-[10px] size-[5px] rounded-full bg-[#BBB] opacity-40"></span>
        <span class="absolute -top-1 right-[10px] size-1 rounded-full bg-[#BBB] opacity-40"></span>
        <span class="absolute -bottom-1 -right-0.5 grid size-5 place-items-center rounded-full border-2 border-white bg-white"><i class="fa-solid fa-lock text-[10px] text-[#666]"></i></span>
      </span>
      <div>
        <h3 class="text-[14px] font-bold text-[#111]">{{ badge.name }}</h3>
        <p class="mt-1 text-[13px] leading-[20px] text-[#666]">{{ badge.description }}，就能解鎖這枚徽章並獲得 <b class="rounded bg-[#FFF9EC] px-[5px] font-bold text-[#92600A]">{{ badge.rewardLabel }}</b></p>
      </div>
    </div>

    <div class="mt-5 flex items-center justify-between text-[12px]"><span class="text-[#666]">解鎖進度</span><b class="text-[#1B3A5C]">{{ badge.progress }}%</b></div>
    <div class="relative mt-1.5 h-[6px] rounded-[3px] bg-[#F0F2F5]" :class="badge.goal && 'mb-6'">
      <div class="h-full rounded-[3px] bg-gradient-to-r from-[#1B3A5C] to-[#3B82F6] transition-all duration-700" :style="{ width: badge.progress + '%' }"></div>
      <!-- 解鎖門檻 -->
      <span v-if="badge.goal" class="absolute top-1/2 size-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-[#8A929C] bg-white" :style="{ left: badge.goal + '%' }"><span class="absolute left-1/2 top-[11px] -translate-x-1/2 text-[11px] leading-4 text-[#666]">{{ badge.goal }}%</span></span>
    </div>
    <p class="mt-2 text-[12px] text-[#666]">{{ badge.remainText }}</p>
  </section>
</template>
