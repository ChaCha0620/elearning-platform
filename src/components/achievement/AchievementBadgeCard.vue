<script setup>
import { computed } from 'vue'
import { formatDate } from '../../utils/format.js'

const props = defineProps({
  /** rewards store 的一筆成就 */
  badge: { type: Object, required: true },
  /** 折價券：{ status: 'usable'|'used'|'expired', expiresAt } */
  coupon: { type: Object, default: null },
  /** 還沒解鎖時，接下來可以做的事：{ label, to } */
  next: { type: Object, default: null }
})

const usable = computed(() => props.coupon?.status === 'usable')
const spent = computed(() => props.coupon && !usable.value)
const rewardNote = computed(() => {
  if (!props.coupon) return props.badge.rewardNote
  return { used: '已使用', expired: '已過期' }[props.coupon.status] || `${formatDate(props.coupon.expiresAt)} 前有效`
})
</script>

<template>
  <!-- 已解鎖 -->
  <article v-if="badge.status === 'unlocked'" class="flex h-full flex-col items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 text-center transition-shadow duration-200 hover:shadow-md md:p-[21px]">
    <div class="relative size-[72px] shrink-0">
      <div class="grid size-[72px] place-items-center rounded-full border-2 border-[#2C5280] shadow-[0_4px_20px_rgba(27,58,92,0.2)]" style="background: radial-gradient(circle at 35% 30%, rgba(27,58,92,0.8), rgba(27,58,92,1));">
        <span class="text-[26px] leading-[26px] text-white/90" aria-hidden="true">{{ badge.symbol }}</span>
        <span class="pointer-events-none absolute left-3 top-1 h-3 w-5 -rotate-[20deg] bg-white/20"></span>
      </div>
      <span class="absolute -top-1 right-0 size-[5px] rounded-full bg-[#F5C842] opacity-80"></span>
      <span class="absolute -left-[6px] top-2 size-[3px] rounded-full bg-[#F5C842] opacity-60"></span>
      <span class="absolute bottom-0 right-0 size-1 rounded-full bg-[#A8D8C4] opacity-70"></span>
    </div>
    <h3 class="text-[14px] font-bold leading-[21px] tracking-[-0.14px] text-[#111]">{{ badge.name }}</h3>
    <p class="text-balance text-[12px] leading-[18px] text-[#666]">{{ badge.description }}<span v-if="badge.unlockedAt" class="block">{{ formatDate(badge.unlockedAt) }} 解鎖</span></p>

    <!-- 獎勵票券：折價券可以直接帶去結帳 -->
    <component :is="usable ? 'router-link' : 'div'" v-bind="usable ? { to: { name: 'checkout', query: { coupon: badge.name } }, title: '結帳時使用這張折價券' } : {}"
      class="mt-auto flex w-full items-center gap-2 rounded-lg border border-dashed px-3 py-[9px] text-left"
      :class="[spent ? 'border-[#D0D5DB] bg-[#F5F6F8] text-[#666]' : 'border-[#F5C842] bg-[#FFFBEC] text-[#7A5008]', usable && 'transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm']">
      <span class="min-w-0 flex-1">
        <b class="block text-[12px] leading-[18px]">{{ badge.rewardLabel }}</b>
        <span class="block text-[11px] leading-[16px]">{{ rewardNote }}</span>
      </span>
      <i class="fa-solid fa-ticket shrink-0 text-[20px] max-sm:!hidden" :class="spent ? 'text-[#A3A9B2]' : 'text-[#D4A017]'"></i>
    </component>
  </article>

  <!-- 待達成：只有徽章褪色，文字維持看得清楚 -->
  <article v-else class="flex h-full flex-col items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-4 pb-3 pt-5 text-center md:px-[21px] md:pt-[25px]">
    <div class="relative size-[72px] shrink-0">
      <div class="grid size-[72px] place-items-center rounded-full border-2 border-[#D0D5DB]" style="background: radial-gradient(circle at 35% 30%, #D8DCE0, #BEC4CB);">
        <span class="text-[26px] leading-[26px] text-[#7D858E] opacity-80 grayscale" aria-hidden="true">{{ badge.symbol }}</span>
      </div>
      <span class="absolute bottom-0 right-0 grid size-5 place-items-center rounded-full border-2 border-white bg-[#E5E7EB]"><i class="fa-solid fa-lock text-[9px] text-[#666]"></i></span>
    </div>
    <h3 class="text-[14px] font-bold leading-[21px] tracking-[-0.14px] text-[#444]">{{ badge.name }}</h3>
    <p class="text-balance text-[12px] leading-[18px] text-[#666]">{{ badge.description }}</p>

    <div class="mt-auto w-full">
      <p class="flex items-center justify-between text-[12px] text-[#666]">完成度<b class="font-semibold text-[#333]">{{ badge.progress }}%</b></p>
      <div class="relative mt-1.5 h-1 rounded-sm bg-[#E3E7EB]">
        <span class="block h-full rounded-sm bg-[#8FA3B8] transition-all duration-500" :style="{ width: badge.progress + '%' }"></span>
        <span v-if="badge.goal" class="absolute -top-1 h-3 w-0.5 bg-[#1B3A5C]" :style="{ left: badge.goal + '%' }" :title="`${badge.goal}% 解鎖`"></span>
      </div>
      <p class="mt-1.5 text-[12px] leading-[18px] text-[#666]">{{ badge.remainText }}</p>
      <p class="mt-1.5 text-[12px] font-semibold leading-[18px] text-[#7A5008]"><i class="fa-solid fa-ticket mr-1 text-[11px]"></i>{{ badge.rewardLabel }}</p>
      <router-link v-if="next" :to="next.to" class="mt-1 inline-flex min-h-9 items-center text-[13px] font-semibold text-[#3672B5] hover:underline" :aria-label="`${next.label}：${badge.name}`">{{ next.label }} →</router-link>
    </div>
  </article>
</template>
