<script setup>
import { computed, ref, watch } from 'vue'
import { useBusy } from '../../composables/useBusy.js'
import { useCommunity } from '../../composables/useCommunity.js'
import { useToast } from '../../composables/useToast.js'
import { getLessons } from '../../data/curriculum.js'
import { POST_MAX } from '../../utils/communityRules.js'
import { timeAgo } from '../../utils/format.js'

const props = defineProps({
  courseId: { type: Number, required: true },
  /** 播放頁提問時會標記是哪一章 */
  lessonNo: { type: Number, default: null },
  canAsk: { type: Boolean, default: false }
})
/** 由外部帶進輸入框的開頭文字（播放頁的「回報問題」） */
const prefill = defineModel('prefill', { type: String, default: '' })

const PAGE_SIZE = 5
const { community, questions: all, shared, demoOnly, speak } = useCommunity(() => props.courseId)
const { toast } = useToast()
const { busy, run } = useBusy()

const draft = ref('')
const keyword = ref('')
const sort = ref('new')
const page = ref(1)
const replyingTo = ref(null)
const replyText = ref('')

const filtered = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  const list = all.value.filter((i) => !q || [i.text, i.author, ...i.replies.map((r) => r.text)].some((t) => t.toLowerCase().includes(q)))
  if (sort.value === 'helpful') return list.sort((a, b) => b.helpful - a.helpful)
  if (sort.value === 'unanswered') return list.filter((i) => !i.replies.length)
  if (sort.value === 'old') return list.reverse()
  return list
})
const visible = computed(() => filtered.value.slice(0, page.value * PAGE_SIZE))
watch([keyword, sort], () => { page.value = 1 })

watch(prefill, (text) => {
  if (!text) return
  draft.value = text + draft.value
  prefill.value = ''
}, { immediate: true })

const lessonLabel = (no) => getLessons(props.courseId).find((l) => l.no === no)?.label

async function ask() {
  if (!draft.value.trim() || !(await run(() => community.ask({ courseId: props.courseId, lessonNo: props.lessonNo, text: draft.value })))) return
  draft.value = ''
  keyword.value = ''
  sort.value = 'new'
  toast('問題已發表')
}
const vote = (id) => speak(() => run(() => community.toggleVote(props.courseId, id)), '登入後即可標記有幫助')
const remove = (kind, id) => run(async () => {
  const undo = await community.remove(kind, props.courseId, id)
  toast(kind === 'questions' ? '問題已刪除' : '回覆已刪除', { action: '復原', onAction: () => run(undo) })
})
async function reply(id) {
  if (!replyText.value.trim() || !(await run(() => community.reply(props.courseId, id, replyText.value)))) return
  replyText.value = ''
  replyingTo.value = null
  toast('回覆已送出')
}
const startReply = (id) => speak(() => {
  replyText.value = ''
  replyingTo.value = replyingTo.value === id ? null : id
}, '登入後即可回覆')
</script>

<template>
  <div class="flex flex-col gap-4">
    <form v-if="canAsk && !demoOnly" @submit.prevent="ask">
      <textarea v-model="draft" rows="2" :maxlength="POST_MAX" placeholder="輸入你的問題…描述越具體，越容易得到幫助" aria-label="輸入問題" class="field"
        @keydown.ctrl.enter="ask" @keydown.meta.enter="ask"></textarea>
      <div class="mt-2 flex items-center justify-between gap-3">
        <span class="text-[14px] leading-[1.5] text-mute">{{ shared ? '所有人都看得到。這裡沒有真人講師，由同學互相回答' : '示範環境：問題只存在這個瀏覽器，沒有真人講師回覆' }}</span>
        <button class="btn btn-primary btn-sm shrink-0" :disabled="!draft.trim() || busy">發表問題</button>
      </div>
    </form>
    <p v-else-if="canAsk" class="flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-page px-5 py-4 text-[15px] text-body">示範帳號只能看，不能發問。<button type="button" class="btn btn-sm btn-soft" @click="speak(() => {})">註冊自己的帳號</button></p>
    <p v-else class="rounded-[18px] bg-page px-5 py-4 text-[15px] text-body">加入課程後就能提問，現有的討論都能先看。</p>

    <p v-if="community.trouble" role="status" class="flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-warn-soft px-5 py-3 text-[15px] text-ink">最新的討論讀不到，先顯示示範內容。<button type="button" class="btn btn-sm btn-light" @click="community.load(courseId, { again: true })">再試一次</button></p>

    <div v-if="all.length" class="flex flex-wrap gap-2">
      <input v-model="keyword" type="search" placeholder="搜尋問題" aria-label="搜尋問題" class="field min-w-[160px] flex-1 !py-2 !text-[15px]" />
      <select v-model="sort" aria-label="問題排序" class="field w-auto! py-2! text-[15px]!">
        <option value="new">新到舊</option>
        <option value="old">舊到新</option>
        <option value="helpful">最有幫助</option>
        <option value="unanswered">待回答</option>
      </select>
    </div>

    <TransitionGroup name="list" tag="ul" class="relative flex flex-col gap-3">
      <li v-for="q in visible" :key="q.id" class="rounded-[20px] bg-page p-4 md:p-5">
        <div class="flex items-start gap-3">
          <span class="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft font-display text-[16px] text-brand-deep">{{ q.author.charAt(0) }}</span>
          <div class="min-w-0 flex-1">
            <p class="text-[13px] text-mute"><b class="text-[15px] font-semibold text-ink">{{ q.author }}</b><span v-if="shared && q.sample" class="ml-1.5 rounded-full bg-white px-2 py-0.5 text-[12px]">示範</span> · {{ timeAgo(q.createdAt) }}<template v-if="q.lessonNo"> · 章節 {{ lessonLabel(q.lessonNo) }}</template></p>
            <p class="mt-1 whitespace-pre-line break-words text-[15px] leading-[1.65] text-ink">{{ q.text }}</p>
            <div class="mt-1 flex flex-wrap items-center gap-x-4 text-[14px]">
              <button :aria-pressed="q.voted" class="min-h-9 font-medium" :class="q.voted ? 'text-brand' : 'text-mute hover:text-brand'" @click="vote(q.id)">
                <AppIcon :name="q.voted ? 'thumbs-up-fill' : 'thumbs-up'" class="mr-1" />有幫助 {{ q.helpful || '' }}
              </button>
              <button class="min-h-9 font-medium text-mute hover:text-brand" @click="startReply(q.id)">回覆</button>
              <button v-if="q.removable" class="min-h-9 font-medium text-mute hover:text-bad" @click="remove('questions', q.id)">刪除</button>
              <span v-if="!q.replies.length" class="rounded-full bg-warn-soft px-2.5 py-0.5 text-[13px] font-semibold text-warn"><AppIcon name="warning-circle-fill" class="mr-1" />{{ shared && !q.sample ? '等同學回答' : '待講師回答' }}</span>
            </div>
          </div>
        </div>

        <ul v-if="q.replies.length" class="mt-3 flex flex-col gap-3 border-t-2 border-dotted border-line pl-13 pt-4 max-sm:pl-4">
          <li v-for="r in q.replies" :key="r.id">
            <p class="text-[13px] text-mute"><b class="text-ink">{{ r.author }}</b>
              <span v-if="r.isInstructor" class="ml-1 rounded-full bg-brand px-2 py-0.5 text-[12px] font-semibold text-white">講師</span> · {{ timeAgo(r.createdAt) }}<button v-if="r.removable" class="ml-3 min-h-6 font-medium hover:text-bad" @click="remove('replies', r.id)">刪除</button></p>
            <p class="mt-0.5 whitespace-pre-line break-words text-[15px] leading-[1.65] text-body">{{ r.text }}</p>
          </li>
        </ul>
        <form v-if="replyingTo === q.id" class="mt-3 flex gap-2 pl-11" @submit.prevent="reply(q.id)">
          <input v-model="replyText" :maxlength="POST_MAX" placeholder="寫下你的回覆" aria-label="回覆內容" class="field !py-2 !text-[15px]" />
          <button class="btn btn-primary btn-sm shrink-0" :disabled="!replyText.trim() || busy">送出</button>
        </form>
      </li>
    </TransitionGroup>

    <p v-if="!filtered.length" class="py-6 text-center text-[15px] text-mute">{{ all.length ? '沒有符合的問題' : '還沒有討論，成為第一個發問的人' }}</p>
    <button v-if="visible.length < filtered.length" class="btn btn-ghost" @click="page++">顯示更多（還有 {{ filtered.length - visible.length }} 則）</button>
  </div>
</template>
