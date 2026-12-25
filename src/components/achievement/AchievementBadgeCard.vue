<script setup>
import { computed } from 'vue'
import MedalArt from '../common/MedalArt.vue'
import { formatDate, keepUnits } from '../../utils/format.js'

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
  <!-- 已解鎖：滑過去獎牌會轉一圈 -->
  <article v-if="badge.status === 'unlocked'" class="badge flex h-full flex-col items-center rounded-[24px] bg-white p-3 text-center shadow-sm transition-[transform,box-shadow] duration-300 ease-(--ease-out) hover:-translate-y-1.5 hover:shadow-lg md:p-5">
    <div class="grid w-full place-items-center rounded-[18px] bg-[radial-gradient(circle_at_50%_40%,#FFF3D1,#FFE3A0)] py-3"><MedalArt :index="badge.art" class="medal size-[128px] max-sm:size-[96px]" /></div>
    <h3 class="mt-4 text-[18px] leading-[1.4] text-ink max-sm:text-[16px]">{{ badge.name }}</h3>
    <p class="mb-4 mt-1 text-balance text-[14px] leading-[1.55] text-body">{{ keepUnits(badge.description) }}<span v-if="badge.unlockedAt" class="block text-mute">{{ formatDate(badge.unlockedAt) }} 解鎖</span></p>

    <!-- 獎勵票券：折價券可以直接帶去結帳 -->
    <component :is="usable ? 'router-link' : 'div'" v-bind="usable ? { to: { name: 'checkout', query: { coupon: badge.name } }, title: '結帳時使用這張折價券' } : {}"
      class="ticket mt-auto w-full pl-3.5! [--cut:42px] max-sm:pl-3! max-sm:[--cut:36px]" :class="[spent ? 'bg-sunken text-mute' : 'bg-sun text-ink', usable && 'transition-transform duration-300 ease-(--ease-spring) hover:scale-104']">
      <span class="min-w-0 flex-1 pr-1 max-sm:pr-0.5">
        <b class="block font-display text-[15px] font-normal leading-[1.35] max-sm:text-[14px]">{{ badge.rewardLabel }}</b>
        <span class="block text-[13px] leading-[1.4]">{{ rewardNote }}</span>
      </span>
      <span><AppIcon :name="usable ? 'arrow-right' : spent ? 'ticket' : 'gift-duotone'" class="text-[20px]" /></span>
    </component>
  </article>

  <!-- 待達成：只有獎牌褪色，文字維持看得清楚 -->
  <article v-else class="flex h-full items-start gap-4 rounded-[24px] bg-white p-4 shadow-sm md:p-5">
    <MedalArt :index="badge.art" locked class="size-[104px] shrink-0 max-sm:size-[84px]" />
    <div class="flex min-w-0 flex-1 flex-col self-stretch">
      <h3 class="text-[18px] leading-[1.4] text-ink">{{ badge.name }}</h3>
      <p class="mt-0.5 text-[14px] leading-[1.55] text-body">{{ keepUnits(badge.description) }}</p>
      <div class="mt-auto pt-3">
        <div class="relative h-2.5 rounded-full bg-sunken" role="progressbar" :aria-valuenow="badge.progress" aria-valuemin="0" aria-valuemax="100" :aria-label="`${badge.name}的完成度`">
          <span class="block h-full rounded-full bg-sun transition-all duration-700 ease-(--ease-out)" :style="{ width: badge.progress + '%' }"></span>
          <span v-if="badge.goal" class="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink bg-white" :style="{ left: badge.goal + '%' }" :title="`${badge.goal}% 解鎖`"></span>
        </div>
        <p class="mt-2 text-[14px] leading-[1.5] text-mute">{{ badge.remainText }}</p>
        <p class="mt-1.5 flex items-center gap-1.5 text-[14px] font-semibold leading-[1.5] text-warn"><AppIcon name="ticket" class="shrink-0 text-[17px]" />{{ badge.rewardLabel }}</p>
        <router-link v-if="next" :to="next.to" class="dot-link -mb-1 mt-0.5" :aria-label="`${next.label}：${badge.name}`">{{ next.label }}</router-link>
      </div>
    </div>
  </article>
</template>

<style scoped>
.medal { transition: scale 0.4s var(--ease-spring); }
.badge:hover .medal { scale: 1.06; animation: spin 0.9s var(--ease-out); }
@keyframes spin { from { transform: perspective(600px) rotateY(0); } to { transform: perspective(600px) rotateY(360deg); } }
</style>
