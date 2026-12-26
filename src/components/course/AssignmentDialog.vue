<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import CourseArt from '../common/CourseArt.vue'
import ModalCard from '../common/ModalCard.vue'
import { useToast } from '../../composables/useToast.js'
import { getCourse } from '../../data/courses.js'
import { getDomain } from '../../data/domains.js'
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
const learning = useLearningStore()
const { toast } = useToast()

const saved = computed(() => props.module.submission)
const work = computed(() => props.module.assignment)
const noun = computed(() => (work.value.kind === '作業' ? '作業' : '作品'))
const course = getCourse(props.courseId)
const { theme } = getDomain(course.category)
const goals = course.outcomes

/* 還沒繳交的內容先暫存，不小心關掉視窗也不用重寫 */
const auth = useAuthStore()
const draftKey = `xyd-work-${auth.userId}-${props.courseId}-${props.module.index}`
const draft = readDraft(draftKey)
const form = reactive({
  text: saved.value?.text || '', link: saved.value?.link || '', image: saved.value?.image || '',
  checked: saved.value ? [...goals] : [], ...(draft && JSON.parse(draft))
})
watch(form, (v) => saveDraft(draftKey, JSON.stringify(v)))

const error = ref('')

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
  /* 圖片太多把瀏覽器的空間用完時，退回原本的內容，不要讓使用者以為存好了；雲端帳號的會存在後端 */
  if (form.image && unsaved.size > failed && !auth.cloudId) {
    undo()
    error.value = '瀏覽器的空間不夠放這張圖片。先拿掉圖片，或移除其他作品的圖片再試一次'
    return
  }
  saveDraft(draftKey, '')
  emit('close')
  if (!hadCert && learning.certificate(props.courseId)) {
    return toast('專案成果已繳交，證書核發了', { type: 'award', action: '查看證書', to: { name: 'certificate', params: { id: props.courseId } } })
  }
  const message = `${noun.value}已${isUpdate ? '更新' : '繳交'}`
  if (route.name === 'achievements') toast(message)
  else toast(message, { action: '看我的作品', to: { name: 'achievements', query: { tab: 'works' } } })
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
  <ModalCard labelledby="work-title" tag="form" width="max-w-[600px]" :layer="100" novalidate @close="emit('close')" @submit.prevent="submit">
    <header class="flex items-center gap-4 rounded-t-[28px] py-5 pl-5 pr-16 md:gap-5 md:pl-8" :style="{ background: theme.light }">
      <CourseArt :course="course" kind="thumb" class="h-[72px] w-[112px] shrink-0 rounded-[16px] max-sm:!hidden" />
      <div class="min-w-0">
        <p class="font-display text-[14px]" :style="{ color: theme.ink }">{{ work.kind }}</p>
        <h2 id="work-title" class="text-[21px] leading-[1.35] text-ink">{{ work.title }}</h2>
        <p class="mt-0.5 text-[14px] leading-[1.5] text-body">單元 {{ module.index }}：{{ module.title }}<template v-if="saved">・已於 {{ formatDate(saved.submittedAt) }} 繳交</template></p>
      </div>
    </header>

    <div class="grid gap-5 p-5 md:p-8">
      <fieldset v-if="work.required" class="rounded-[20px] bg-page p-4 md:p-5">
        <legend class="sr-only">驗收清單</legend>
        <p aria-hidden="true" class="flex items-baseline gap-2.5"><span class="font-display text-[17px] text-ink">驗收清單</span><span class="text-[14px] text-mute">自己檢查，都做到了再交</span><span class="ml-auto font-display text-[15px]" :class="form.checked.length === goals.length ? 'text-ok' : 'text-body'">{{ form.checked.length }} / {{ goals.length }}</span></p>
        <label v-for="g in goals" :key="g" class="mt-1 flex cursor-pointer items-start gap-3 rounded-[12px] py-1.5 text-[15px] leading-[1.6] text-ink">
          <input v-model="form.checked" type="checkbox" :value="g" class="peer sr-only" />
          <span class="mt-px grid size-6 shrink-0 place-items-center rounded-full bg-white text-[13px] text-white ring-2 ring-inset ring-line-strong transition-colors peer-checked:bg-ok peer-checked:ring-ok peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand"><AppIcon name="check" /></span>{{ g }}
        </label>
      </fieldset>
      <ul v-else class="grid gap-1.5 rounded-[20px] bg-page p-4 text-[15px] leading-[1.6] text-ink md:p-5">
        <li v-for="t in tips" :key="t" class="flex items-start gap-2.5"><AppIcon name="check" class="mt-1 text-[16px] text-ok" />{{ t }}</li>
      </ul>

      <label class="block text-[15px] font-semibold text-ink">{{ noun }}說明
        <textarea v-model="form.text" :data-autofocus="work.required ? null : ''" rows="5" maxlength="2000" class="field mt-1.5 font-normal" placeholder="解決了什麼問題、怎麼做、學到什麼"></textarea>
      </label>
      <label class="-mt-1 block text-[15px] font-semibold text-ink">成果連結{{ work.required ? '' : '（選填）' }}
        <input v-model="form.link" type="url" class="field mt-1.5 font-normal" placeholder="https://github.com/… 或 Figma、雲端文件連結" />
      </label>
      <div class="flex flex-wrap items-center gap-3 rounded-[20px] border-2 border-dashed border-line-strong p-3">
        <img v-if="form.image" :src="form.image" alt="作品圖片預覽" class="h-[70px] w-28 shrink-0 rounded-[12px] object-cover" />
        <label class="btn btn-ghost cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand">
          <AppIcon name="image" />{{ form.image ? '換一張' : '加上圖片' }}<input type="file" accept="image/*" class="sr-only" @change="pickImage" />
        </label>
        <button v-if="form.image" type="button" class="min-h-11 px-1 text-[15px] font-semibold text-body underline-offset-4 hover:underline" @click="form.image = ''">拿掉圖片</button>
        <span v-else class="min-w-0 flex-1 text-[14px] leading-[1.5] text-mute">{{ work.required ? '連結和圖片至少要有一項' : '選填，會當作品集的封面' }}</span>
      </div>

      <p v-if="draft" class="-my-2 text-[14px] text-mute">已帶回上次還沒繳交的內容</p>
      <p v-if="error" role="alert" class="flex items-start gap-2 rounded-[16px] bg-bad-soft px-4 py-3 text-[15px] font-medium leading-[1.6] text-bad"><AppIcon name="warning-fill" class="mt-0.5 text-[19px]" />{{ error }}</p>
      <div class="flex gap-3">
        <button v-if="saved" type="button" class="btn btn-ghost [--label:var(--color-bad)]" @click="withdraw">撤回</button>
        <button type="button" class="btn btn-ghost ml-auto" @click="emit('close')">取消</button>
        <button class="btn btn-primary">{{ saved ? '更新' : '繳交' }}{{ noun }}</button>
      </div>
    </div>
  </ModalCard>
</template>
