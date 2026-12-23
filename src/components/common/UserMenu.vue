<script setup>
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import UserAvatar from './UserAvatar.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useToast } from '../../composables/useToast.js'
import { dashboardNav } from '../../data/dashboardNav.js'

const router = useRouter()
const { userName, logout } = useAuth()
const { toast } = useToast()
const open = ref(false)
/* 用上一頁離開時也要收起來 */
watch(router.currentRoute, () => { open.value = false })

function handleLogout() {
  open.value = false
  router.push({ name: 'home' }).then(() => {
    logout()
    toast('已登出')
  })
}

function onFocusOut(e) {
  if (!e.currentTarget.contains(e.relatedTarget)) open.value = false
}
</script>

<template>
  <div class="relative" @focusout="onFocusOut" @keydown.esc="open = false">
    <button type="button" aria-haspopup="menu" :aria-expanded="open" aria-label="個人選單"
      class="flex h-11 items-center gap-2 rounded-lg px-1.5 transition-colors hover:bg-paper" @click="open = !open">
      <UserAvatar />
      <i class="fa-solid fa-chevron-down text-note text-ink-2 transition-transform duration-150 max-md:hidden" :class="{ 'rotate-180': open }"></i>
    </button>

    <Transition name="page">
      <div v-if="open" class="absolute right-0 top-full mt-2 w-[232px] overflow-hidden rounded-xl bg-white py-2 shadow-float">
        <p class="truncate border-b border-line px-5 pb-3 pt-2 font-title text-lead font-bold">{{ userName }}</p>
        <nav aria-label="個人選單" class="py-2">
          <router-link v-for="item in dashboardNav" :key="item.route" :to="{ name: item.route }" class="block px-5 py-2.5 text-ui hover:bg-paper"
            @click="open = false">{{ item.label }}</router-link>
        </nav>
        <button type="button" class="block w-full border-t border-line px-5 pb-2 pt-3.5 text-left text-ui text-ink-2 hover:text-ink" @click="handleLogout">登出</button>
      </div>
    </Transition>
  </div>
</template>
