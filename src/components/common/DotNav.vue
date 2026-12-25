<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

/** 主選單：一個點停在目前的頁面下面，滑鼠移到哪裡就跟到哪裡 */
const props = defineProps({ links: { type: Array, required: true } })
const route = useRoute()
const root = ref(null)
const x = ref(null)

const isActive = (link) => !link.passive && (link.group ? route.path.startsWith(link.group) || route.path === '/all-notes' : route.name === link.to.name)

function moveTo(el) {
  x.value = el ? el.offsetLeft + el.offsetWidth / 2 : null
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
    <span aria-hidden="true" class="pointer-events-none absolute bottom-1 left-0 size-1.5 rounded-full bg-brand transition-[transform,opacity] duration-300 ease-(--ease-spring)"
      :style="{ transform: `translateX(${(x ?? 0) - 3}px) scale(${x == null ? 0 : 1})`, opacity: x == null ? 0 : 1 }"></span>
  </nav>
</template>
