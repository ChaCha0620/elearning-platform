<script setup>
import { computed } from 'vue'
import AchievementBadgeCard from './AchievementBadgeCard.vue'

const props = defineProps({
  badges: { type: Array, default: () => [] },
  coupons: { type: Array, default: () => [] }
})

const couponOf = (name) => props.coupons.find((c) => c.name === name) || null

const unlocked = computed(() => props.badges.filter(b => b.status === 'unlocked'))
/* 最接近解鎖的排前面 */
const locked = computed(() => props.badges.filter(b => b.status === 'locked').sort((a, b) => b.progress - a.progress))
const groups = computed(() => [{ title: '已解鎖', list: unlocked.value }, { title: '還沒解鎖', list: locked.value }].filter((g) => g.list.length))
</script>

<template>
  <div class="space-y-12">
    <section v-for="g in groups" :key="g.title">
      <h2 class="section-title">{{ g.title }} <span class="font-sans text-ui font-normal text-ink-2">{{ g.list.length }}</span></h2>
      <ul class="mt-2 grid gap-x-12 border-t border-line md:grid-cols-2">
        <li v-for="badge in g.list" :key="badge.name" class="border-b border-line">
          <AchievementBadgeCard v-bind="badge" :unlockedAt="badge.unlockedAt || ''" :coupon="couponOf(badge.name)" />
        </li>
      </ul>
    </section>
  </div>
</template>
