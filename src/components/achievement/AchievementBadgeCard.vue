<script setup>
defineOptions({ inheritAttrs: false })
import { formatDate } from '../../utils/format.js'

const couponNote = (c) => ({ used: '已使用', expired: '已過期' })[c.status] || `${formatDate(c.expiresAt)} 前有效`

defineProps({
  /** 'unlocked' | 'locked' */
  status: { type: String, default: 'locked' },
  name: { type: String, default: '' },
  description: { type: String, default: '' },
  /** Symbol shown in the badge circle */
  symbol: { type: String, default: '⬡' },
  /** Progress 0-100, only used when locked */
  progress: { type: Number, default: 0 },
  /** Remaining % text, e.g. "再完成 15% 即可解鎖" */
  remainText: { type: String, default: '' },
  /** Reward label for unlocked cards */
  rewardLabel: { type: String, default: '' },
  rewardNote: { type: String, default: '' },
  unlockedAt: { type: String, default: '' },
  /** 折價券：{ status: 'usable'|'used'|'expired', expiresAt } */
  coupon: { type: Object, default: null }
})
</script>

<template>
  <!-- Unlocked card -->
  <div v-if="status === 'unlocked'"
    class="flex h-full flex-col items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-[21px] transition-shadow duration-200 hover:shadow-md">
    <!-- Badge circle – unlocked (dark blue) -->
    <div class="relative size-[72px] shrink-0">
      <div
        class="grid size-[72px] place-items-center rounded-full border-2 border-[#2C5280] shadow-[0_4px_20px_rgba(27,58,92,0.2)]"
        style="background: radial-gradient(circle at 35% 30%, rgba(27,58,92,0.8), rgba(27,58,92,1));">
        <span class="text-[26px] leading-[26px] text-[rgba(255,255,255,0.9)]">{{ symbol }}</span>
        <!-- Shine accent -->
        <div class="pointer-events-none absolute left-3 top-1 h-3 w-5 -rotate-[20deg] bg-[rgba(255,255,255,0.22)]" />
      </div>
      <!-- Sparkle dots -->
      <div class="absolute -top-1 right-0 size-[5px] rounded-full bg-[#F5C842] opacity-80" />
      <div class="absolute -left-[6px] top-2 size-[3px] rounded-full bg-[#F5C842] opacity-60" />
      <div class="absolute bottom-0 right-0 size-1 rounded-full bg-[#A8D8C4] opacity-70" />
    </div>

    <!-- Title -->
    <span class="text-center text-[14px] font-bold leading-[21px] tracking-[-0.14px] text-[#111]">
      {{ name }}
    </span>

    <!-- Description -->
    <span class="text-center text-[11px] leading-[16.5px] text-[#666]">
      {{ description }}
    </span>

    <p v-if="unlockedAt" class="text-[11px] text-[#666]">{{ formatDate(unlockedAt) }} 解鎖</p>

    <!-- 獎勵：折價券可以直接帶去結帳 -->
    <component :is="coupon?.status === 'usable' ? 'router-link' : 'div'" v-if="rewardLabel"
      v-bind="coupon?.status === 'usable' ? { to: { name: 'checkout', query: { coupon: name } } } : {}"
      class="mt-auto flex w-full items-center gap-3 rounded-lg border border-dashed px-[13px] py-[9px]"
      :class="coupon && coupon.status !== 'usable' ? 'border-[#D0D5DB] bg-[#F5F6F8] text-[#5F6673]' : 'border-[#F5C842] bg-[#FFFBEC] text-[#7A5500] transition-transform hover:-translate-y-0.5'">
      <span class="flex flex-col">
        <span class="text-[12px] font-bold">{{ rewardLabel }}</span>
        <span class="text-[11px]">{{ coupon ? couponNote(coupon) : rewardNote }}</span>
      </span>
      <span v-if="coupon?.status === 'usable'" class="ml-auto shrink-0 text-[12px] font-bold">使用 →</span>
      <i v-else class="fa-solid ml-auto shrink-0 text-[16px]" :class="coupon ? 'fa-ticket' : 'fa-medal'"></i>
    </component>
  </div>

  <!-- Locked card -->
  <div v-else
    class="flex h-full flex-col items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-[21px] py-[25px] opacity-90 transition-opacity duration-200 hover:opacity-100">
    <!-- Badge circle – locked (grey) -->
    <div class="relative size-[72px] shrink-0">
      <div class="grid size-[72px] place-items-center rounded-full border-2 border-[#D0D5DB]"
        style="background: radial-gradient(circle at 35% 30%, #D8DCE0, #BEC4CB);">
        <span class="text-[26px] leading-[26px] text-[rgba(150,155,160,0.9)]">{{ symbol }}</span>
      </div>
      <!-- Lock badge -->
      <div
        class="absolute bottom-0 right-0 grid size-5 place-items-center rounded-[10px] border-2 border-white bg-[#E5E7EB]">
        <i class="fa-solid fa-lock text-[8px] text-[#5F6673]"></i>
      </div>
    </div>

    <!-- Title -->
    <span class="text-center text-[14px] font-bold leading-[21px] tracking-[-0.14px] text-[#5F6673]">
      {{ name }}
    </span>

    <!-- Description -->
    <span class="text-center text-[11px] leading-[16.5px] text-[#666]">
      {{ description }}
    </span>

    <!-- Progress area -->
    <div class="w-full">
      <div class="flex items-center justify-between">
        <span class="text-[11px] leading-[15px] text-[#666]">完成度</span>
        <span class="text-[11px] font-semibold leading-[15px] text-[#444]">{{ progress }}%</span>
      </div>
      <div class="mt-[5px] h-1 w-full overflow-hidden rounded-sm bg-[#ECEEF1]">
        <div class="h-full rounded-sm bg-[#C5CDD6] transition-all duration-500" :style="{ width: progress + '%' }" />
      </div>
      <p class="mt-[5px] text-center text-[11px] leading-[15px] text-[#666]">
        {{ remainText }}
      </p>
      <p v-if="rewardLabel" class="mt-2 text-center text-[11px] font-semibold text-[#7A5500]">獎勵：{{ rewardLabel }}</p>
    </div>
  </div>
</template>
