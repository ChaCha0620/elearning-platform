<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import UserAvatar from './UserAvatar.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useToast } from '../../composables/useToast.js'
import { dashboardNav } from '../../data/dashboardNav.js'
import { useLearningStore } from '../../stores/learning.js'

const router = useRouter()
const { userName, logout } = useAuth()
const { toast } = useToast()
const learning = useLearningStore()
const open = ref(false)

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
    <button aria-haspopup="menu" :aria-expanded="open" aria-label="個人選單"
      class="flex items-center gap-2 rounded-full p-1 transition-all duration-200 hover:bg-[#EDF2F7] md:pr-3"
      @click="open = !open">
      <UserAvatar />
      <span class="hidden max-w-[100px] truncate text-sm font-medium text-[#333] md:inline">{{ userName }}</span>
      <i class="fa-solid fa-chevron-down text-[11px] text-[#5F6673] transition-transform duration-200"
        :class="{ 'rotate-180': open }"></i>
    </button>

    <Transition enter-active-class="transition duration-150 ease-out" enter-from-class="scale-95 opacity-0"
      leave-active-class="transition duration-100 ease-in" leave-to-class="scale-95 opacity-0">
      <div v-if="open"
        class="absolute right-0 top-full mt-2 w-[240px] origin-top-right overflow-hidden rounded-xl border border-[#E4E6EA] bg-white shadow-xl">
        <div class="border-b border-[#E4E6EA] p-5">
          <div class="flex items-center gap-3">
            <UserAvatar :size="44" />
            <div class="min-w-0">
              <p class="text-[13px] text-[#5F6673]">Hi,</p>
              <p class="truncate text-[16px] font-bold tracking-[-0.32px] text-[#111]">{{ userName }}</p>
            </div>
          </div>
          <p v-if="learning.currentStreak"
            class="mt-3 inline-flex rounded-md border border-[#F5D87A] bg-[#FFF9EC] px-[11px] py-[5px] text-[11px] font-semibold text-[#92600A]">
            連續學習 {{ learning.currentStreak }} 天
          </p>
        </div>
        <nav class="flex flex-col gap-[2px] px-3 py-2">
          <router-link v-for="item in dashboardNav" :key="item.route" :to="{ name: item.route }"
            class="flex items-center gap-2 rounded-[10px] px-[14px] py-[10px] text-[14px] text-[#555] transition-colors hover:bg-[#F8F9FA] hover:text-[#333]"
            @click="open = false">
            <i :class="item.icon" class="w-4 text-center text-[14px]"></i>
            {{ item.label }}
          </router-link>
        </nav>
        <div class="border-t border-[#E4E6EA] px-3 py-2">
          <button
            class="flex w-full items-center gap-2 rounded-[10px] px-[14px] py-[10px] text-[14px] text-[#C0392B] transition-colors hover:bg-[#FEF2F2]"
            @click="handleLogout">
            <i class="fa-solid fa-right-from-bracket w-4 text-center text-[14px]"></i>
            登出
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>
