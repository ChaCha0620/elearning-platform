<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CatArt from '../components/common/CatArt.vue'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import { useBusy } from '../composables/useBusy.js'
import { useLogin } from '../composables/useLogin.js'
import { PASSWORD_MAX, PASSWORD_MIN, passwordProblem } from '../utils/accountRules.js'
import { api } from '../utils/api.js'

/** 從重設密碼的信過來：設定新密碼，完成後用新密碼登入 */
const route = useRoute()
const router = useRouter()
const { openLogin, closeLogin } = useLogin()
const { busy, run } = useBusy()

const token = computed(() => String(route.query.token || ''))
const password = ref('')
const show = ref(false)
const error = ref('')
/* 連結過期、用過，或沒有複製完整 */
const expired = ref(!token.value)
const input = ref(null)
onMounted(() => {
  closeLogin() // 在同一個分頁打開連結時，「請到信箱收信」的視窗還開著
  input.value?.focus()
})

async function submit() {
  error.value = passwordProblem(password.value)
  if (error.value) return input.value.focus()
  let email = ''
  const done = await run(async () => {
    email = (await api('/auth/reset', { method: 'POST', body: { token: token.value, password: password.value } })).email
  }, (e) => {
    if (e.code === 'bad_token') expired.value = true
    else error.value = e.message
  })
  if (!done) return
  await router.replace({ name: 'home' })
  openLogin({ email, message: '密碼已更新，請用新密碼登入。為了安全，其他裝置也要重新登入。' })
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-page pt-20">
    <Header />
    <main class="grid flex-1 place-items-center px-4 pt-14">
      <div class="relative w-full max-w-[460px]">
        <CatArt :pose="expired ? 'void' : show ? 'polite' : 'hide'" class="mx-auto -mb-3 w-[150px]" />
        <section class="relative rounded-[28px] bg-white p-6 shadow-sm md:p-9">
          <template v-if="expired">
            <h1 class="text-[26px] leading-[1.4] text-ink">這個連結不能用了</h1>
            <p class="mt-2 text-[16px] leading-[1.7] text-body">重設連結 60 分鐘內有效，而且只能用一次。重新申請一個，馬上就會寄出。</p>
            <button type="button" class="btn btn-primary mt-6 w-full" @click="openLogin({ mode: 'forgot' })">重新寄一封</button>
          </template>
          <form v-else novalidate @submit.prevent="submit">
            <h1 class="text-[26px] leading-[1.4] text-ink">設定新密碼</h1>
            <label for="new-password" class="mt-5 block text-[14px] font-semibold text-ink">新密碼</label>
            <div class="relative mt-1.5">
              <input id="new-password" ref="input" v-model="password" :type="show ? 'text' : 'password'" autocomplete="new-password" :placeholder="`至少 ${PASSWORD_MIN} 個字元`" :maxlength="PASSWORD_MAX"
                class="field pr-14!" :class="error && 'border-bad!'" :aria-invalid="Boolean(error)" :aria-describedby="error ? 'new-password-error' : null" @input="error = ''" />
              <button type="button" :aria-label="show ? '隱藏密碼' : '顯示密碼'" class="icon-btn absolute right-1.5 top-1/2 -mt-5" @click="show = !show"><AppIcon :name="show ? 'eye-slash' : 'eye'" /></button>
            </div>
            <p v-if="error" id="new-password-error" role="alert" class="mt-1.5 text-[14px] font-medium text-bad">{{ error }}</p>
            <button class="btn btn-primary mt-5 w-full" :disabled="busy"><AppIcon v-if="busy" name="circle-notch" class="animate-spin" />更新密碼</button>
          </form>
        </section>
      </div>
    </main>
    <Footer />
  </div>
</template>
