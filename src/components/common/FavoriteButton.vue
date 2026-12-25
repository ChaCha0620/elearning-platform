<script setup>
import { computed } from 'vue'
import { useCompare } from '../../composables/useCompare.js'
import { useToast } from '../../composables/useToast.js'
import { useProfileStore } from '../../stores/profile.js'

const props = defineProps({ courseId: { type: Number, required: true } })
const profile = useProfileStore()
const { toast } = useToast()
const { openCompare } = useCompare()
const on = computed(() => profile.isFavorite(props.courseId))

/* 收藏之後要找得到：從提示、頁首的愛心或已購課程都能打開 */
function toggle() {
  const added = profile.toggleFavorite(props.courseId)
  toast(added ? '已收藏' : '已取消收藏', {
    group: 'favorite',
    action: !added ? '復原' : profile.favorites.length > 1 ? '並排比較' : '看收藏',
    onAction: added ? () => openCompare() : () => profile.toggleFavorite(props.courseId)
  })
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
