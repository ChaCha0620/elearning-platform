<script>
/* 每一頁都有自己的標題列，換頁會重新建立；記住點停在哪裡，新的一頁才能從那裡滑過去 */
let last = null
</script>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

/** 主選單：一個點停在目前的頁面下面，滑鼠移到哪裡就跟到哪裡 */
const props = defineProps({ links: { type: Array, required: true } })
const route = useRoute()
const root = ref(null)
/* slide：已經看得到才用滑的；第一次出現就在原地彈出來 */
const dot = ref({ x: last ?? 0, on: last != null, slide: false })

/* paths：這個連結底下的頁面，路徑開頭符合其中一個就算 */
const isActive = (link) => !link.passive && (link.paths ? link.paths.some((p) => route.path.startsWith(p)) : route.name === link.to.name)

function moveTo(el) {
  dot.value = { x: el ? el.offsetLeft + el.offsetWidth / 2 : dot.value.x, on: Boolean(el), slide: dot.value.on }
  last = el ? dot.value.x : null
}
const rest = () => moveTo(root.value?.querySelector('[aria-current]'))

let observer = null
onMounted(() => {
  rest()
  /* 字型載入後寬度會變 */
  observer = new ResizeObserver(rest)
  observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())
watch(() => [route.fullPath, props.links.length], () => nextTick(rest))
</script>

<template>
  <nav ref="root" aria-label="主選單" class="relative flex shrink-0 items-center xl:gap-1" @pointerleave="rest">
    <router-link v-for="link in links" :key="link.label" :to="link.to" :aria-current="isActive(link) ? 'page' : undefined"
      class="grid h-11 place-items-center whitespace-nowrap rounded-xl px-3 font-display xl:px-3.5 text-[15px] transition-colors" :class="isActive(link) ? 'text-ink' : 'text-body hover:text-ink'"
      @pointerenter="moveTo($event.currentTarget)" @focus="moveTo($event.currentTarget)">{{ link.label }}</router-link>
    <span aria-hidden="true" class="pointer-events-none absolute bottom-1 left-0 -ml-[3px] size-1.5 rounded-full bg-brand duration-300 ease-(--ease-spring)"
      :class="dot.slide ? 'transition-[translate,scale,opacity]' : 'transition-[scale,opacity]'"
      :style="{ translate: `${dot.x}px`, scale: dot.on ? 1 : 0, opacity: dot.on ? 1 : 0 }"></span>
  </nav>
</template>
