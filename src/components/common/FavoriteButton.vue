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
    class="grid size-10 shrink-0 place-items-center rounded-full bg-white text-ui"
    @click.prevent.stop="toggle">
    <i class="fa-heart transition-colors" :class="on ? 'fa-solid text-bad' : 'fa-regular text-ink'"></i>
  </button>
</template>
