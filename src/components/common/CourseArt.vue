<script setup>
import { computed } from 'vue'
import { artOf, coverUrl } from '../../utils/courseArt.js'

/** 課程封面。填滿外框；外框加上 group 時，滑鼠移過去物件會浮起來 */
const props = defineProps({
  course: { type: Object, required: true },
  large: { type: Boolean, default: false },
  eager: { type: Boolean, default: false }
})
const art = computed(() => artOf(props.course))
</script>

<template>
  <div class="art" :style="{ background: art.background }">
    <span class="disc" :style="{ background: art.disc }"></span>
    <img :src="coverUrl(course.id, large)" alt="" width="1040" height="650" :loading="eager ? 'eager' : 'lazy'" decoding="async" />
  </div>
</template>

<style scoped>
.art { position: relative; overflow: hidden; }
.disc { position: absolute; left: 50%; top: 52%; width: 66%; aspect-ratio: 1; border-radius: 999px; translate: -50% -50%; transition: scale 0.6s var(--ease-out); }
img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 0.6s var(--ease-out); }
.group:hover .disc { scale: 1.14; }
.group:hover img { transform: scale(1.06) translateY(-2%); }
</style>
