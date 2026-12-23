<script setup>
import { computed, nextTick, reactive, ref } from 'vue'
import { useDialog } from '../../composables/useDialog.js'
import { useLogin } from '../../composables/useLogin.js'
import { useToast } from '../../composables/useToast.js'
import { accountErrors, DEMO_ID, useAuthStore } from '../../stores/auth.js'
import { enterAccount } from '../../stores/session.js'

const auth = useAuthStore()
const { loginRequest, closeLogin } = useLogin()
const { toast } = useToast()

const mode = ref(loginRequest.value.mode)
const isRegister = computed(() => mode.value === 'register')
const form = reactive({ name: '', email: '', password: '' })
/* 錯誤寫在各自的欄位下面，改了就消失 */
const errors = ref({})
const isLoading = ref(false)
const showPassword = ref(false)
const root = ref(null)
useDialog(root, closeLogin)

function finish(userId, message) {
  const { onSuccess } = loginRequest.value
  enterAccount(userId)
  closeLogin()
  toast(message)
  onSuccess?.()
}

function findErrors() {
  if (isRegister.value) {
    const found = accountErrors(form)
    if (!found.email && auth.hasAccount(form.email)) found.email = '這個 Email 註冊過了，請改用登入'
    return found
  }
  const found = {}
  if (!form.email.trim()) found.email = '請輸入 Email'
  else if (!auth.hasAccount(form.email)) found.email = '這個瀏覽器沒有這個帳號'
  if (!form.password) found.password = '請輸入密碼'
  return found
}

async function showErrors(found) {
  errors.value = found
  await nextTick()
  root.value?.querySelector('[aria-invalid="true"]')?.focus()
}

async function submit() {
  const found = findErrors()
  if (Object.keys(found).length) return showErrors(found)
  isLoading.value = true
  try {
    if (isRegister.value) return finish(await auth.register(form), `歡迎加入，${form.name.trim()}！`)
    const id = await auth.verify(form.email, form.password)
    if (id) finish(id, '登入成功，歡迎回來')
    else showErrors({ password: '密碼不正確，再試一次' })
  } finally {
    isLoading.value = false
  }
}

function switchMode(next) {
  mode.value = next
  errors.value = {}
}

const fields = computed(() => [
  isRegister.value && { key: 'name', label: '暱稱', type: 'text', autocomplete: 'nickname', placeholder: '顯示在個人頁與討論區', max: 20 },
  { key: 'email', label: 'Email', type: isRegister.value ? 'email' : 'text', autocomplete: 'username', placeholder: 'name@example.com', max: 120 },
  {
    key: 'password', label: '密碼', type: showPassword.value ? 'text' : 'password', max: 120,
    autocomplete: isRegister.value ? 'new-password' : 'current-password', placeholder: isRegister.value ? '至少 8 個字元' : ''
  }
].filter(Boolean))
</script>

<template>
  <div class="fixed inset-0 z-[115] flex items-center justify-center overflow-y-auto bg-black/50 p-4" @mousedown.self="closeLogin">
    <div ref="root" role="dialog" aria-modal="true" :aria-label="isRegister ? '建立帳號' : '登入'"
      class="relative m-auto w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-2xl md:p-8">
      <button aria-label="關閉" class="absolute right-4 top-4 grid size-10 place-items-center rounded-full text-[#5F6673] transition-colors hover:bg-[#F3F4F6]" @click="closeLogin">
        <i class="fa-solid fa-xmark text-[18px]"></i>
      </button>

      <h2 class="mr-10 text-[24px] font-black text-[#111]">{{ isRegister ? '建立帳號' : '登入' }}</h2>
      <p v-if="loginRequest.message" class="mt-1 text-[14px] text-[#555]">{{ loginRequest.message }}</p>

      <form class="mt-6 flex flex-col gap-4" novalidate @submit.prevent="submit">
        <div v-for="f in fields" :key="f.key">
          <label :for="`login-${f.key}`" class="text-[14px] font-bold text-[#333]">{{ f.label }}</label>
          <div class="relative mt-1.5">
            <input :id="`login-${f.key}`" v-model="form[f.key]" :type="f.type" :autocomplete="f.autocomplete" :placeholder="f.placeholder" :maxlength="f.max"
              :data-autofocus="f === fields[0] ? '' : null" :aria-invalid="Boolean(errors[f.key])" :aria-describedby="errors[f.key] ? `login-${f.key}-error` : null"
              class="field" :class="f.key === 'password' && 'pr-12'" @input="delete errors[f.key]" />
            <button v-if="f.key === 'password'" type="button" :aria-label="showPassword ? '隱藏密碼' : '顯示密碼'"
              class="absolute inset-y-0 right-0 grid w-11 place-items-center text-[#5F6673]" @click="showPassword = !showPassword">
              <i class="fa-regular" :class="showPassword ? 'fa-eye-slash' : 'fa-eye'"></i>
            </button>
          </div>
          <p v-if="errors[f.key]" :id="`login-${f.key}-error`" role="alert" class="mt-1.5 text-[13px] font-medium text-[#B42318]">
            {{ errors[f.key] }}
            <button v-if="f.key === 'email' && errors.email.includes('沒有這個帳號')" type="button" class="font-bold underline" @click="switchMode('register')">用這個 Email 註冊</button>
            <button v-else-if="f.key === 'email' && errors.email.includes('註冊過')" type="button" class="font-bold underline" @click="switchMode('login')">改成登入</button>
          </p>
        </div>

        <button type="submit" :disabled="isLoading" class="btn mt-1 w-full !py-3 !text-[15px]">
          <i v-if="isLoading" class="fa-solid fa-spinner fa-spin text-[14px]"></i>{{ isRegister ? '建立帳號' : '登入' }}
        </button>
      </form>
      <p class="mt-4 text-center text-[14px] text-[#444]">
        {{ isRegister ? '已經有帳號？' : '還沒有帳號？' }}
        <button type="button" class="font-bold text-[#3672B5] underline" @click="switchMode(isRegister ? 'login' : 'register')">{{ isRegister ? '登入' : '建立帳號' }}</button>
      </p>

      <div class="mt-5 border-t border-[#E4E6EA] pt-5">
        <button type="button" class="btn btn-ghost w-full !py-3 !text-[14px]" @click="finish(DEMO_ID, '已用示範帳號登入')">使用示範帳號（已有學習紀錄）</button>
        <p class="mt-3 text-[12px] leading-[1.7] text-[#5F6673]">帳號與學習紀錄只存在這個瀏覽器，不會上傳。請不要用你在其他網站的密碼。</p>
      </div>
    </div>
  </div>
</template>
