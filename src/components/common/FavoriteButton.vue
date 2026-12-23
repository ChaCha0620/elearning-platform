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
    class="grid size-9 shrink-0 place-items-center rounded-full bg-white text-[15px] shadow-sm ring-1 ring-[#E4E6EA] transition-transform duration-200 hover:scale-110 active:scale-90"
    @click.prevent.stop="toggle">
    <i class="fa-heart transition-colors" :class="on ? 'fa-solid text-[#E11D48]' : 'fa-regular text-[#555]'"></i>
  </button>
</template>
