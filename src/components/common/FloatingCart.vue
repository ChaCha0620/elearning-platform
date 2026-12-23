<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import StationCode from './StationCode.vue'
import { useCart } from '../../composables/useCart.js'

const route = useRoute()
const { cartCourses, cartCount, removeFromCart } = useCart()
const showDetail = ref(false)

const totalPrice = computed(() => cartCourses.value.reduce((sum, c) => sum + c.priceValue, 0).toLocaleString())

/* 只在選課的頁面出現；其他頁面從頁首的購物車進去 */
const visible = computed(() => cartCount.value > 0 && route.name === 'search')
</script>

<template>
  <Teleport to="body">
    <Transition name="page">
      <!-- 選課時看得到目前選了幾門、一共多少 -->
      <div v-if="visible" class="on-ink fixed inset-x-3 bottom-[76px] z-40 rounded-xl bg-ink text-white shadow-float md:inset-x-auto md:bottom-6 md:right-6 md:w-[400px]">
        <ul v-if="showDetail" id="cart-detail" class="max-h-[260px] overflow-y-auto border-b border-white/20 px-4 py-2">
          <li v-for="c in cartCourses" :key="c.id" class="flex items-center gap-3 py-2">
            <StationCode :course-id="c.id" />
            <span class="min-w-0 flex-1 truncate text-ui">{{ c.title }}</span>
            <button type="button" :aria-label="`移除 ${c.title}`" class="grid size-9 shrink-0 place-items-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white" @click="removeFromCart(c.id)"><i class="fa-solid fa-xmark"></i></button>
          </li>
        </ul>
        <div class="flex items-center gap-3 py-3 pl-4 pr-3">
          <button type="button" aria-label="查看已選課程" aria-controls="cart-detail" :aria-expanded="showDetail" class="flex min-h-11 flex-1 items-center gap-2.5 text-left" @click="showDetail = !showDetail">
            <span class="text-ui">{{ cartCount }} 門課</span><b class="font-title text-h3 tabular-nums">NT${{ totalPrice }}</b>
            <i class="fa-solid fa-chevron-up text-note transition-transform duration-150" :class="showDetail && 'rotate-180'"></i>
          </button>
          <router-link :to="{ name: 'checkout' }" class="btn btn-sun">前往結帳</router-link>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
