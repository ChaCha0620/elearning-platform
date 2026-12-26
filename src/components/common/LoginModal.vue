<script setup>
import { computed, nextTick, reactive, ref } from 'vue'
import CatArt from './CatArt.vue'
import ModalCard from './ModalCard.vue'
import { useLogin } from '../../composables/useLogin.js'
import { useToast } from '../../composables/useToast.js'
import { accountErrors, isDemoLogin, useAuthStore } from '../../stores/auth.js'
import { enterDemo, signIn, signUp } from '../../stores/session.js'
import { EMAIL_MAX, emailProblem, NAME_MAX, PASSWORD_MAX, PASSWORD_MIN } from '../../utils/accountRules.js'
import { api } from '../../utils/api.js'
import { features } from '../../utils/features.js'

const auth = useAuthStore()
const { loginRequest, closeLogin } = useLogin()
const { toast, dismissGroup } = useToast()
dismissGroup('account') // 「登入已經過期」的提示：已經打開登入視窗了

/* forgot 是忘記密碼：輸入 Email，寄出重設連結 */
const mode = ref(loginRequest.value.mode)
const isRegister = computed(() => mode.value === 'register')
const isForgot = computed(() => mode.value === 'forgot')
const form = reactive({ name: '', email: loginRequest.value.email, password: '' })
/* 錯誤寫在各自的欄位下面，改了就消失；form 是和欄位無關的，例如連不上伺服器 */
const errors = ref({})
const isLoading = ref(false)
const showPassword = ref(false)
/* 重設連結寄到哪裡 */
const sentTo = ref('')
const card = ref(null)

/* 打密碼的時候貓會遮住眼睛，填錯了牠會嗆到 */
const onPassword = ref(false)
const wrong = ref(0)
const cat = computed(() => (Object.keys(errors.value).length ? 'cough' : onPassword.value && !showPassword.value ? 'hide' : 'polite'))

function finish(message) {
  const { onSuccess } = loginRequest.value
  closeLogin()
  toast(message)
  onSuccess?.()
}
function tryDemo() {
  enterDemo()
  finish('已用示範帳號登入')
}

function findErrors() {
  if (isForgot.value) return emailProblem(form.email) ? { email: emailProblem(form.email) } : {}
  if (isRegister.value) {
    const found = accountErrors(form)
    if (!found.email && auth.hasAccount(form.email)) found.email = '這個 Email 註冊過了，請改用登入'
    return found
  }
  const found = {}
  if (!form.email.trim()) found.email = '請輸入 Email'
  else if (!features.accounts && !auth.hasAccount(form.email)) found.email = '這個瀏覽器沒有這個帳號'
  if (!form.password) found.password = '請輸入密碼'
  return found
}

async function showErrors(found) {
  errors.value = found
  wrong.value++          // 重新掛上那隻貓，每次填錯都會再咳一次
  await nextTick()
  card.value?.el.querySelector('[aria-invalid="true"]')?.focus()
}

async function submit() {
  const found = findErrors()
  if (Object.keys(found).length) return showErrors(found)
  isLoading.value = true
  try {
    if (isForgot.value) {
      await api('/auth/forgot', { method: 'POST', body: { email: form.email } })
      sentTo.value = form.email.trim()
    } else if (isRegister.value) {
      await signUp({ ...form })
      finish(`歡迎加入，${form.name.trim()}！`)
    } else {
      await signIn({ email: form.email, password: form.password })
      finish(isDemoLogin(form) ? '已用示範帳號登入' : '登入成功，歡迎回來')
    }
  } catch (error) {
    showErrors({ [error.field in form ? error.field : 'form']: error.message })
  } finally {
    isLoading.value = false
  }
}

function switchMode(next) {
  mode.value = next
  errors.value = {}
  sentTo.value = ''
}

const fields = computed(() => [
  isRegister.value && { key: 'name', label: '暱稱', type: 'text', autocomplete: 'nickname', placeholder: '顯示在個人頁與討論區', max: NAME_MAX },
  { key: 'email', label: 'Email', type: isRegister.value ? 'email' : 'text', autocomplete: 'username', placeholder: 'name@example.com', max: EMAIL_MAX },
  !isForgot.value && {
    key: 'password', label: '密碼', type: showPassword.value ? 'text' : 'password', max: PASSWORD_MAX,
    autocomplete: isRegister.value ? 'new-password' : 'current-password', placeholder: isRegister.value ? `至少 ${PASSWORD_MIN} 個字元` : '請輸入密碼'
  }
].filter(Boolean))
const title = computed(() => (isForgot.value ? '忘記密碼' : isRegister.value ? '註冊新帳號' : '登入 / 註冊'))
const action = computed(() => (isForgot.value ? '寄出重設連結' : isRegister.value ? '建立帳號' : '登入'))
</script>

<template>
  <ModalCard ref="card" labelledby="login-title" width="max-w-[440px]" :layer="115" @close="closeLogin">
    <div class="relative flex h-[112px] items-end rounded-t-[28px] bg-brand-soft pl-6 md:pl-8">
      <span aria-hidden="true" class="absolute inset-0 overflow-hidden rounded-t-[28px]"><span class="absolute -right-6 -top-16 size-[220px] rounded-full bg-white/60"></span></span>
      <h2 id="login-title" class="relative pb-5 text-[26px] leading-[1.3] text-ink">{{ title }}</h2>
      <!-- 貓在白卡片後面：禮貌貓的爪子搭在邊緣上，另外兩隻從邊緣後面探出來 -->
      <div class="pointer-events-none absolute inset-0 -top-10 overflow-hidden" aria-hidden="true">
        <CatArt v-for="p in ['hide', 'cough']" :key="p === 'cough' ? wrong : p" :pose="p" class="absolute -bottom-3 right-14 w-[128px] transition-[translate,opacity] duration-200" :class="p !== cat && 'translate-y-6 opacity-0'" />
      </div>
      <CatArt pose="polite" peek class="pointer-events-none absolute -bottom-[9px] right-14 w-[128px] transition-[translate,opacity] duration-200" :class="cat !== 'polite' && 'translate-y-6 opacity-0'" />
    </div>

    <div class="px-6 pb-6 pt-5 md:px-8 md:pb-8">
      <!-- 重設連結寄出後：不管有沒有這個帳號，說法都一樣 -->
      <div v-if="sentTo" role="status">
        <p class="font-display text-[19px] leading-[1.5] text-ink">請到信箱收信</p>
        <p class="mt-2 text-[15px] leading-[1.7] text-body">如果 <b class="break-all font-semibold text-ink">{{ sentTo }}</b> 註冊過，重設密碼的連結已經寄過去，60 分鐘內有效。沒收到的話，看看垃圾信匣，或確認是不是用別的 Email 註冊。</p>
        <button type="button" class="btn btn-primary mt-6 w-full" @click="closeLogin">知道了</button>
        <button type="button" class="btn btn-ghost mt-3 w-full" @click="switchMode('login')">返回登入</button>
      </div>

      <template v-else>
        <p v-if="loginRequest.message && !isForgot" class="mb-4 rounded-[16px] bg-warn-soft px-4 py-3 text-[15px] leading-[1.6] text-ink">{{ loginRequest.message }}</p>
        <p v-if="isForgot" class="mb-4 text-[15px] leading-[1.6] text-body">輸入註冊時的 Email，我們會寄一個連結給你設定新密碼。</p>

        <form class="grid gap-4" novalidate @submit.prevent="submit">
          <div v-for="f in fields" :key="f.key">
            <div class="flex items-baseline justify-between">
              <label :for="`login-${f.key}`" class="text-[14px] font-semibold text-ink">{{ f.label }}</label>
              <button v-if="features.mail && f.key === 'password' && !isRegister" type="button" class="min-h-6 text-[14px] font-semibold text-brand underline-offset-4 hover:underline" @click="switchMode('forgot')">忘記密碼？</button>
            </div>
            <div class="relative mt-1.5">
              <input :id="`login-${f.key}`" v-model="form[f.key]" :type="f.type" :autocomplete="f.autocomplete" :placeholder="f.placeholder" :maxlength="f.max"
                :data-autofocus="f === fields[0] ? '' : null" :aria-invalid="Boolean(errors[f.key])" :aria-describedby="errors[f.key] ? `login-${f.key}-error` : null"
                class="field" :class="[errors[f.key] && 'border-bad!', f.key === 'password' && 'pr-14!']" @input="delete errors[f.key]" @focus="onPassword = f.key === 'password'" @blur="onPassword = false" />
              <button v-if="f.key === 'password'" type="button" :aria-label="showPassword ? '隱藏密碼' : '顯示密碼'" class="icon-btn absolute right-1.5 top-1/2 -mt-5" @click="showPassword = !showPassword"><AppIcon :name="showPassword ? 'eye-slash' : 'eye'" /></button>
            </div>
            <p v-if="errors[f.key]" :id="`login-${f.key}-error`" role="alert" class="mt-1.5 text-[14px] font-medium text-bad">
              {{ errors[f.key] }}
              <button v-if="f.key === 'email' && errors.email.includes('沒有這個帳號')" type="button" class="font-semibold underline underline-offset-4" @click="switchMode('register')">用這個 Email 註冊</button>
              <button v-else-if="f.key === 'email' && errors.email.includes('註冊過')" type="button" class="font-semibold underline underline-offset-4" @click="switchMode('login')">改成登入</button>
            </p>
          </div>

          <p v-if="errors.form" role="alert" class="rounded-[16px] bg-bad-soft px-4 py-3 text-[15px] leading-[1.6] text-ink">{{ errors.form }}</p>
          <button type="submit" :disabled="isLoading" class="btn btn-primary mt-1 w-full disabled:cursor-wait"><AppIcon v-if="isLoading" name="circle-notch" class="animate-spin" />{{ action }}</button>
          <!-- 蒐集個人資料之前要先告知，所以放在按鈕旁邊；另開分頁，填到一半的內容還在 -->
          <p v-if="features.accounts && isRegister" class="text-center text-[13px] leading-[1.6] text-mute">建立帳號代表你同意<router-link :to="{ name: 'info', params: { slug: 'terms' } }" target="_blank" class="mx-0.5 font-semibold text-brand underline-offset-4 hover:underline">使用條款</router-link>，並看過<router-link :to="{ name: 'info', params: { slug: 'privacy' } }" target="_blank" class="mx-0.5 font-semibold text-brand underline-offset-4 hover:underline">隱私說明</router-link>。</p>
          <button type="button" class="btn btn-ghost w-full" @click="switchMode(isRegister || isForgot ? 'login' : 'register')">{{ isForgot ? '返回登入' : isRegister ? '已經有帳號，返回登入' : '註冊新帳號' }}</button>
        </form>

        <template v-if="!isForgot">
          <button type="button" class="group mt-5 flex w-full items-center gap-3.5 rounded-[18px] bg-page p-3.5 text-left transition-colors hover:bg-sunken" @click="tryDemo">
            <span class="grid size-11 shrink-0 place-items-center rounded-full bg-navy font-display text-[17px] text-white">小</span>
            <span class="min-w-0 flex-1"><b class="block font-display text-[16px] font-normal leading-[1.4] text-ink">先用示範帳號逛逛</b><span class="block text-[14px] text-body">小凌，已有學習紀錄</span></span>
            <AppIcon name="arrow-right" class="mr-1 text-brand transition-transform group-hover:translate-x-1" />
          </button>
          <p v-if="!features.accounts" class="mt-3 text-[13px] leading-[1.6] text-mute">帳號與學習紀錄只存在這個瀏覽器，不會上傳。請勿使用你在其他網站的密碼。</p>
        </template>
      </template>
    </div>
  </ModalCard>
</template>
