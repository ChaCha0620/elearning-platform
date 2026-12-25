<script setup>
import { useRouter } from 'vue-router'
import { spaced } from '../../utils/format.js'
import { cameFrom, placeName } from '../../utils/trail.js'

/**
 * 「返回」：回到真正來的那一頁，篩選與捲動位置都還在。
 * 直接打開網址的人，去 to 指定的地方。
 */
const props = defineProps({
  to: { type: Object, required: true },
  /* 除了 to，還可以是從哪些頁面來的 */
  from: { type: Array, default: () => [] }
})

const router = useRouter()
const home = router.resolve(props.to)
const back = cameFrom(router, (r) => r.path === home.path || props.from.includes(r.name))
const place = placeName(back?.to || home)

/* 一般點擊直接退回那一筆紀錄；要開新分頁的還是正常的連結 */
function go(e) {
  if (!back || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  router.go(back.steps)
}
</script>

<template>
  <router-link :to="back?.to || to" class="btn btn-sm" @click.capture="go"><AppIcon name="caret-left" />返回{{ spaced(place) }}</router-link>
</template>
