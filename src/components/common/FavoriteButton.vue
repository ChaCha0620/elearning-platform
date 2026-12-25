<script setup>
import { computed } from 'vue'
import { useToast } from '../../composables/useToast.js'
import { useProfileStore } from '../../stores/profile.js'

const props = defineProps({ courseId: { type: Number, required: true } })
const profile = useProfileStore()
const { toast } = useToast()
const on = computed(() => profile.isFavorite(props.courseId))

function toggle() {
  toast(profile.toggleFavorite(props.courseId) ? '已收藏' : '已取消收藏')
}
</script>

<template>
  <button :aria-pressed="on" :aria-label="on ? '取消收藏' : '收藏課程'"
    class="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[19px] shadow-sm transition-transform duration-200 hover:scale-110 active:scale-90"
    @click.prevent.stop="toggle">
    <AppIcon :key="String(on)" :name="on ? 'heart-fill' : 'heart'" :class="on ? 'beat text-[#E5484D]' : 'text-body'" />
  </button>
</template>

<style scoped>
.beat { animation: beat 0.45s var(--ease-spring); }
@keyframes beat { from { scale: 0.3; } }
</style>
