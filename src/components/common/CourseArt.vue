<script setup>
import { computed } from 'vue'
import { coverInfo, coverUrl } from '../../utils/courseArt.js'

/** 課程封面。kind：cover 有標題（8:5 的外框）、photo 沒有字、thumb 縮圖；外框加上 group 時，滑鼠移過去照片會稍微放大 */
const props = defineProps({
  course: { type: Object, required: true },
  kind: { type: String, default: 'cover' },
  /* 螢幕窄於 mobileAt 時外框比例不同，換成另一種圖 */
  mobile: { type: String, default: '' },
  mobileAt: { type: Number, default: 639 },
  large: { type: Boolean, default: false },
  eager: { type: Boolean, default: false }
})
const info = computed(() => coverInfo(props.course.id))
const src = computed(() => coverUrl(props.course.id, props.kind === 'cover' && props.large ? 'large' : props.kind))
</script>

<template>
  <div class="art" :style="{ background: info.color }">
    <picture>
      <source v-if="mobile" :media="`(max-width: ${mobileAt}px)`" :srcset="coverUrl(course.id, mobile)" />
      <img :src="src" alt="" width="1040" height="650" :loading="eager ? 'eager' : 'lazy'" decoding="async" :style="{ objectPosition: `${info.focus}% 50%` }" />
    </picture>
  </div>
</template>

<style scoped>
.art { position: relative; overflow: hidden; }
img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 0.6s var(--ease-out); }
.group:hover img { transform: scale(1.045); }
</style>
