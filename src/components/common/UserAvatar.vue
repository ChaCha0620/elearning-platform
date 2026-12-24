<script setup>
import { useAuth } from '../../composables/useAuth.js'
import { useProfileStore } from '../../stores/profile.js'
import { useRewardsStore } from '../../stores/rewards.js'

defineProps({ size: { type: Number, default: 32 } })
const { userName } = useAuth()
const profile = useProfileStore()
const rewards = useRewardsStore()
</script>

<template>
  <!-- 解鎖「學習先鋒」後會套用金色頭像框 -->
  <span class="grid shrink-0 place-items-center rounded-full font-bold text-white"
    :class="{ 'ring-2 ring-[#F5C842] ring-offset-2': rewards.hasAvatarFrame }"
    :style="{ width: size + 'px', height: size + 'px', fontSize: size * 0.42 + 'px', backgroundColor: profile.avatarColor }">
    {{ userName.charAt(0) }}
  </span>
</template>
