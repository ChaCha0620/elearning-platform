<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDialog } from '../../composables/useDialog.js'
import { useToast } from '../../composables/useToast.js'
import { getCourse } from '../../data/courses.js'
import { useAuthStore } from '../../stores/auth.js'
import { useLearningStore } from '../../stores/learning.js'
import { unsaved } from '../../stores/persist.js'
import { readDraft, saveDraft } from '../../utils/draft.js'
import { formatDate } from '../../utils/format.js'
import { shrinkImage } from '../../utils/image.js'

/** 繳交作業或作品。實戰課的專案成果要對照「學完你能做到」逐項檢查，並附上看得到的成果 */
const props = defineProps({
  courseId: { type: Number, required: true },
  /** 單元資料加上 submission */
  module: { type: Object, required: true }
})
const emit = defineEmits(['close'])
const route = useRoute()
const router = useRouter()
const learning = useLearningStore()
const { toast } = useToast()

const saved = computed(() => props.module.submission)
const work = computed(() => props.module.assignment)
const noun = computed(() => (work.value.kind === '作業' ? '作業' : '作品'))
const goals = getCourse(props.courseId).outcomes

/* 還沒繳交的內容先暫存，不小心關掉視窗也不用重寫 */
const draftKey = `xyd-work-${useAuthStore().userId}-${props.courseId}-${props.module.index}`
const draft = readDraft(draftKey)
const form = reactive({
  text: saved.value?.text || '', link: saved.value?.link || '', image: saved.value?.image || '',
  checked: saved.value ? [...goals] : [], ...(draft && JSON.parse(draft))
})
watch(form, (v) => saveDraft(draftKey, JSON.stringify(v)))

const error = ref('')
const root = ref(null)
useDialog(root, () => emit('close'))

const tips = ['能說明你解決了什麼問題', '附上可以打開的成果連結', '寫下一個遇到的困難與解法']

async function pickImage(e) {
  const [file] = e.target.files
  e.target.value = ''
  if (!file) return
  error.value = ''
  try {
    form.image = await shrinkImage(file)
  } catch {
    error.value = '這個檔案打不開，請換一張 JPG 或 PNG 圖片'
  }
}

function problem() {
  const link = form.link.trim()
  if (link && !/^https?:\/\/\S+\.\S+/.test(link)) return '連結需以 http:// 或 https:// 開頭'
  if (form.text.trim().length < 20) return '說明至少需要 20 個字'
  if (!work.value.required) return ''
  const left = goals.length - form.checked.length
  if (left) return `驗收清單還有 ${left} 項沒有勾選；還沒做到也沒關係，內容會先幫你留著`
  return link || form.image ? '' : '請附上成果連結或圖片，讓別人看得到你做了什麼'
}

function submit() {
  error.value = problem()
  if (error.value) return
  const isUpdate = Boolean(saved.value)
  const hadCert = learning.certificate(props.courseId)
  const failed = unsaved.size
  const undo = learning.submitAssignment(props.courseId, props.module.index, form)
  /* 圖片太多把瀏覽器的空間用完時，退回原本的內容，不要讓使用者以為存好了 */
  if (form.image && unsaved.size > failed) {
    undo()
    error.value = '瀏覽器的空間不夠放這張圖片。先拿掉圖片，或移除其他作品的圖片再試一次'
    return
  }
  saveDraft(draftKey, '')
  emit('close')
  if (!hadCert && learning.certificate(props.courseId)) {
    return toast('專案成果已繳交，證書核發了', { type: 'award', group: 'certificate', action: '查看證書', onAction: () => router.push({ name: 'certificate', params: { id: props.courseId } }) })
  }
  const message = `${noun.value}已${isUpdate ? '更新' : '繳交'}`
  if (route.name === 'achievements') toast(message)
  else toast(message, { action: '看我的作品', onAction: () => router.push({ name: 'achievements', query: { tab: 'works' } }) })
}

function withdraw() {
  const hadCert = learning.certificate(props.courseId)
  const undo = learning.withdrawAssignment(props.courseId, props.module.index)
  saveDraft(draftKey, '')
  toast(hadCert && !learning.certificate(props.courseId) ? '已撤回專案成果，證書也一併收回' : `已撤回${noun.value}`, { action: '復原', onAction: undo })
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm" @mousedown.self="emit('close')">
      <form ref="root" role="dialog" aria-modal="true" aria-labelledby="work-title" novalidate class="m-auto w-full max-w-[540px] rounded-2xl bg-white p-5 shadow-2xl outline-none sm:p-6" @submit.prevent="submit">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-[12px] font-semibold text-[#3672B5]">{{ work.kind }}</p>
            <h2 id="work-title" class="mt-0.5 text-[18px] font-bold leading-[26px] text-[#111]">{{ work.title }}</h2>
          </div>
          <button type="button" aria-label="關閉" class="-mr-2 -mt-1 grid size-10 shrink-0 place-items-center rounded-full text-[#666] hover:bg-[#F3F4F6]" @click="emit('close')"><i class="fa-solid fa-xmark text-[16px]"></i></button>
        </div>
        <p class="mt-1 text-[13px] text-[#666]">單元 {{ module.index }}：{{ module.title }}<template v-if="saved"> · 已於 {{ formatDate(saved.submittedAt) }} 繳交</template></p>

        <fieldset v-if="work.required" class="mt-4 rounded-xl bg-[#F8F9FA] p-4">
          <legend class="sr-only">驗收清單</legend>
          <p aria-hidden="true" class="text-[13px] font-bold text-[#111]">驗收清單<span class="ml-2 font-normal text-[#666]">自己檢查，都做到了再交</span></p>
          <label v-for="g in goals" :key="g" class="mt-1.5 flex cursor-pointer items-start gap-2.5 py-1 text-[13px] leading-5 text-[#333]">
            <input v-model="form.checked" type="checkbox" :value="g" class="mt-0.5 size-4 shrink-0 accent-[#1A5C3A]" />{{ g }}
          </label>
        </fieldset>
        <ul v-else class="mt-4 rounded-xl bg-[#F8F9FA] p-4 text-[13px] leading-6 text-[#444]">
          <li v-for="t in tips" :key="t"><i class="fa-regular fa-square-check mr-2 text-[#3672B5]"></i>{{ t }}</li>
        </ul>

        <label class="mt-4 block text-[13px] font-medium text-[#555]">{{ noun }}說明
          <textarea v-model="form.text" :data-autofocus="work.required ? null : ''" rows="5" maxlength="2000" class="field mt-1.5" placeholder="解決了什麼問題、怎麼做、學到什麼"></textarea>
        </label>
        <label class="mt-3 block text-[13px] font-medium text-[#555]">成果連結{{ work.required ? '' : '（選填）' }}
          <input v-model="form.link" type="url" class="field mt-1.5" placeholder="https://github.com/… 或 Figma、雲端文件連結" />
        </label>
        <div class="mt-3 flex items-center gap-3">
          <img v-if="form.image" :src="form.image" alt="作品圖片預覽" class="h-[60px] w-24 shrink-0 rounded-lg border border-[#E4E6EA] object-cover" />
          <label class="btn btn-ghost cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#3672B5]">
            <i class="fa-regular fa-image"></i>{{ form.image ? '換一張' : '加上圖片' }}<input type="file" accept="image/*" class="sr-only" @change="pickImage" />
          </label>
          <button v-if="form.image" type="button" class="min-h-9 text-[13px] font-semibold text-[#666] hover:underline" @click="form.image = ''">拿掉圖片</button>
          <span v-else class="text-[12px] leading-[18px] text-[#666]">{{ work.required ? '連結和圖片至少要有一項' : '選填，會當作品集的封面' }}</span>
        </div>

        <p v-if="draft" class="mt-3 text-[12px] text-[#666]">已帶回上次還沒繳交的內容</p>
        <p v-if="error" role="alert" class="mt-3 text-[13px] font-medium text-[#C0392B]">{{ error }}</p>
        <div class="mt-5 flex gap-3">
          <button v-if="saved" type="button" class="btn btn-ghost !text-[#C0392B]" @click="withdraw">撤回</button>
          <button type="button" class="btn btn-ghost ml-auto" @click="emit('close')">取消</button>
          <button class="btn">{{ saved ? '更新' : '繳交' }}{{ noun }}</button>
        </div>
      </form>
    </div>
  </Teleport>
</template>
