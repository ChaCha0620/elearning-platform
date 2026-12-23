<script setup>
import { computed } from 'vue'
import { formatDate } from '../../utils/format.js'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  /** 'unlocked' | 'locked' */
  status: { type: String, default: 'locked' },
  name: { type: String, default: '' },
  description: { type: String, default: '' },
  icon: { type: String, default: '' },
  /** 0–100，未解鎖時顯示 */
  progress: { type: Number, default: 0 },
  remainText: { type: String, default: '' },
  rewardLabel: { type: String, default: '' },
  rewardNote: { type: String, default: '' },
  unlockedAt: { type: String, default: '' },
  /** 折價券：{ status: 'usable'|'used'|'expired', expiresAt } */
  coupon: { type: Object, default: null }
})
const unlocked = computed(() => props.status === 'unlocked')
const rewardState = computed(() => {
  if (!props.coupon) return props.rewardNote
  return { used: '已使用', expired: '已過期' }[props.coupon.status] || `${formatDate(props.coupon.expiresAt)} 前有效`
})
</script>

<template>
  <article class="flex gap-4 py-5">
    <span class="grid size-14 shrink-0 place-items-center rounded-full border-4 text-h3" aria-hidden="true"
      :class="unlocked ? 'border-ink bg-sun' : 'border-line-2 text-ink-3'"><i :class="icon"></i></span>
    <div class="min-w-0 flex-1">
      <h3 class="text-lead">{{ name }}</h3>
      <p class="text-ink-2">{{ description }}</p>
      <template v-if="unlocked">
        <p v-if="unlockedAt" class="text-note text-ink-3">{{ formatDate(unlockedAt) }} 解鎖</p>
        <p v-if="rewardLabel" class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <b>{{ rewardLabel }}</b><span class="text-note text-ink-3">{{ rewardState }}</span>
          <router-link v-if="coupon?.status === 'usable'" :to="{ name: 'checkout', query: { coupon: name } }" class="link">使用</router-link>
        </p>
      </template>
      <template v-else>
        <div class="bar mt-2.5"><span :style="{ width: progress + '%' }"></span></div>
        <p class="mt-1.5 text-note text-ink-3">{{ remainText }}<template v-if="rewardLabel">・獎勵 {{ rewardLabel }}</template></p>
      </template>
    </div>
  </article>
</template>
