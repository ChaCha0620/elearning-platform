<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useLogin } from '../../composables/useLogin.js'
import { useToast } from '../../composables/useToast.js'
import { DEMO_ID, useAuthStore } from '../../stores/auth.js'
import { enterAccount } from '../../stores/session.js'

const auth = useAuthStore()
const { loginRequest, closeLogin } = useLogin()
const { toast } = useToast()

const mode = ref(loginRequest.value.mode)
const isRegister = computed(() => mode.value === 'register')
const form = reactive({ name: '', email: '', password: '', confirm: '' })
const errorMsg = ref('')
const isLoading = ref(false)
const showPassword = ref(false)
const firstField = ref(null)

function finish(userId, message) {
  const { onSuccess } = loginRequest.value
  enterAccount(userId)
  closeLogin()
  toast(message)
  onSuccess?.()
}

async function submit() {
  errorMsg.value = ''
  isLoading.value = true
  try {
    if (isRegister.value) {
      if (form.password !== form.confirm) throw new Error('兩次輸入的密碼不一致')
      finish(await auth.register(form), `歡迎加入，${form.name.trim()}！`)
    } else {
      if (!form.email || !form.password) throw new Error('請輸入帳號與密碼')
      const id = await auth.verify(form.email, form.password)
      if (!id) throw new Error('帳號或密碼錯誤')
      finish(id, '登入成功，歡迎回來')
    }
  } catch (e) {
    errorMsg.value = e.message
  } finally {
    isLoading.value = false
  }
}

function switchMode(next) {
  mode.value = next
  errorMsg.value = ''
}

onMounted(() => firstField.value?.focus())

const inputClass = 'w-full rounded-lg border border-[#D9DDE4] bg-white px-4 py-2.5 text-sm text-[#111] outline-none transition-all placeholder:text-[#8A919C] focus:border-[#3672B5] focus:ring-2 focus:ring-[#3672B5]/20'
</script>

<template>
  <div class="fixed inset-0 z-[115] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
    @mousedown.self="closeLogin" @keydown.esc="closeLogin">
    <div role="dialog" aria-modal="true" aria-label="登入或註冊"
      class="relative m-auto w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-2xl md:p-8">
      <button aria-label="關閉"
        class="absolute right-4 top-4 flex size-8 items-center justify-center rounded-full text-[#5F6673] transition-colors hover:bg-[#F3F4F6] hover:text-[#333]"
        @click="closeLogin">
        <i class="fa-solid fa-xmark text-[18px]"></i>
      </button>

      <div class="mb-5 mr-8 inline-flex rounded-lg bg-[#F0F2F5] p-1">
        <button v-for="m in [{ v: 'login', l: '登入' }, { v: 'register', l: '註冊' }]" :key="m.v"
          class="rounded-md px-5 py-1.5 text-sm font-semibold transition-all duration-200"
          :class="mode === m.v ? 'bg-white text-[#1B3A5C] shadow-sm' : 'text-[#666]'" @click="switchMode(m.v)">
          {{ m.l }}
        </button>
      </div>
      <p v-if="loginRequest.message" class="mb-4 rounded-lg bg-[#EEF2F7] px-4 py-2.5 text-[13px] text-[#1B3A5C]">
        {{ loginRequest.message }}
      </p>

      <form class="flex flex-col gap-4" novalidate @submit.prevent="submit">
        <label v-if="isRegister" class="flex flex-col gap-1.5 text-sm font-medium text-[#555]">
          暱稱
          <input v-model="form.name" type="text" maxlength="20" autocomplete="nickname" placeholder="顯示在個人頁與討論區"
            :class="inputClass" />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium text-[#555]">
          {{ isRegister ? 'Email' : 'Email / 帳號' }}
          <input ref="firstField" v-model="form.email" :type="isRegister ? 'email' : 'text'" autocomplete="username"
            placeholder="name@example.com" :class="inputClass" />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-medium text-[#555]">
          密碼
          <span class="relative">
            <input v-model="form.password" :type="showPassword ? 'text' : 'password'"
              :autocomplete="isRegister ? 'new-password' : 'current-password'"
              :placeholder="isRegister ? '至少 8 個字元' : '請輸入密碼'" :class="inputClass" />
            <button type="button" :aria-label="showPassword ? '隱藏密碼' : '顯示密碼'"
              class="absolute inset-y-0 right-0 grid w-11 place-items-center text-[#5F6673]"
              @click="showPassword = !showPassword">
              <i class="fa-regular" :class="showPassword ? 'fa-eye-slash' : 'fa-eye'"></i>
            </button>
          </span>
        </label>
        <label v-if="isRegister" class="flex flex-col gap-1.5 text-sm font-medium text-[#555]">
          再輸入一次密碼
          <input v-model="form.confirm" :type="showPassword ? 'text' : 'password'" autocomplete="new-password"
            :class="inputClass" />
        </label>

        <p v-if="errorMsg" role="alert" class="text-sm font-medium text-[#C0392B]">{{ errorMsg }}</p>

        <button type="submit" :disabled="isLoading"
          class="mt-1 flex w-full items-center justify-center gap-2 rounded-lg bg-[#3672B5] py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#2d5f97] disabled:cursor-wait disabled:opacity-70">
          <i v-if="isLoading" class="fa-solid fa-spinner fa-spin text-[14px]"></i>
          {{ isRegister ? '建立帳號' : '登入' }}
        </button>
      </form>

      <div class="my-5 flex items-center gap-3 text-[12px] text-[#5F6673]">
        <span class="h-px flex-1 bg-[#E4E6EA]"></span>或<span class="h-px flex-1 bg-[#E4E6EA]"></span>
      </div>
      <button
        class="w-full rounded-lg border border-[#D9DDE4] py-2.5 text-sm font-semibold text-[#444] transition-all duration-200 hover:bg-[#F8F9FA]"
        @click="finish(DEMO_ID, '已用示範帳號登入')">
        使用示範帳號（已有學習紀錄）
      </button>
      <p class="mt-4 text-center text-[12px] leading-[18px] text-[#5F6673]">
        帳號與學習紀錄只存在這個瀏覽器，不會上傳。請勿使用你在其他網站的密碼。
      </p>
    </div>
  </div>
</template>
