<script setup>
import { computed, ref, watch } from 'vue'
import { useAuth } from '../../composables/useAuth.js'
import { useLogin } from '../../composables/useLogin.js'
import { useToast } from '../../composables/useToast.js'
import { getLessons } from '../../data/curriculum.js'
import { useCommunityStore } from '../../stores/community.js'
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
const community = useCommunityStore()
const { isLoggedIn } = useAuth()
const { openLogin } = useLogin()
const { toast } = useToast()

const draft = ref('')
const keyword = ref('')
const sort = ref('new')
const page = ref(1)
const replyingTo = ref(null)
const replyText = ref('')

const all = computed(() => community.questionsFor(props.courseId))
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

function ask() {
  if (!community.ask({ courseId: props.courseId, lessonNo: props.lessonNo, text: draft.value })) return
  draft.value = ''
  keyword.value = ''
  sort.value = 'new'
  toast('問題已發表')
}
function vote(id) {
  if (!isLoggedIn.value) return openLogin({ message: '登入後即可標記有幫助', onSuccess: () => community.toggleVote(id) })
  community.toggleVote(id)
}
function reply(id) {
  if (!replyText.value.trim()) return
  community.reply(id, replyText.value)
  replyText.value = ''
  replyingTo.value = null
  toast('回覆已送出')
}
function startReply(id) {
  if (!isLoggedIn.value) return openLogin({ message: '登入後即可回覆' })
  replyText.value = ''
  replyingTo.value = replyingTo.value === id ? null : id
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <form v-if="canAsk" @submit.prevent="ask">
      <textarea v-model="draft" rows="2" maxlength="500" placeholder="輸入你的問題…描述越具體，越容易得到幫助" aria-label="輸入問題" class="field"
        @keydown.ctrl.enter="ask" @keydown.meta.enter="ask"></textarea>
      <div class="mt-2 flex items-center justify-between gap-3">
        <span class="text-[12px] text-[#666]">示範環境：問題只存在這個瀏覽器，沒有真人講師回覆</span>
        <button class="btn !py-2" :disabled="!draft.trim()">發表問題</button>
      </div>
    </form>
    <p v-else class="rounded-xl bg-[#F8F9FA] px-4 py-3 text-[13px] text-[#555]">加入課程後就能提問，現有的討論都能先看。</p>

    <div v-if="all.length" class="flex flex-wrap gap-2">
      <input v-model="keyword" type="search" placeholder="搜尋問題" aria-label="搜尋問題" class="field min-w-[160px] flex-1 !py-2 !text-[13px]" />
      <select v-model="sort" aria-label="問題排序" class="field !w-auto !py-2 !text-[13px]">
        <option value="new">新到舊</option>
        <option value="old">舊到新</option>
        <option value="helpful">最有幫助</option>
        <option value="unanswered">待回答</option>
      </select>
    </div>

    <TransitionGroup name="list" tag="ul" class="relative flex flex-col gap-3">
      <li v-for="q in visible" :key="q.id" class="rounded-xl border border-[#EBEDF1] bg-[#FAFBFC] p-4">
        <div class="flex items-start gap-3">
          <span class="grid size-8 shrink-0 place-items-center rounded-full bg-[#DDE6F0] text-[12px] font-bold text-[#1B3A5C]">{{ q.author.charAt(0) }}</span>
          <div class="min-w-0 flex-1">
            <p class="text-[12px] text-[#666]"><b class="text-[13px] text-[#222]">{{ q.author }}</b> · {{ timeAgo(q.createdAt) }}<template v-if="q.lessonNo"> · 章節 {{ lessonLabel(q.lessonNo) }}</template></p>
            <p class="mt-1 whitespace-pre-line break-words text-[13px] leading-5 text-[#222]">{{ q.text }}</p>
            <div class="mt-1 flex flex-wrap items-center gap-x-4 text-[13px]">
              <button :aria-pressed="q.voted" class="min-h-9 font-medium" :class="q.voted ? 'text-[#3672B5]' : 'text-[#666] hover:text-[#3672B5]'" @click="vote(q.id)">
                <i class="fa-thumbs-up mr-1" :class="q.voted ? 'fa-solid' : 'fa-regular'"></i>有幫助 {{ q.helpful || '' }}
              </button>
              <button class="min-h-9 font-medium text-[#666] hover:text-[#3672B5]" @click="startReply(q.id)">回覆</button>
              <button v-if="q.mine" class="min-h-9 font-medium text-[#666] hover:text-[#C0392B]" @click="community.removeQuestion(q.id); toast('問題已刪除')">刪除</button>
              <span v-if="!q.replies.length" class="rounded-full bg-[#FFF3E0] px-2.5 py-0.5 text-[12px] font-semibold text-[#9A4B00]"><i class="fa-solid fa-circle-exclamation mr-1 text-[10px]"></i>待講師回答</span>
            </div>
          </div>
        </div>

        <ul v-if="q.replies.length" class="mt-3 flex flex-col gap-3 border-t border-[#EBEDF1] pl-11 pt-3">
          <li v-for="r in q.replies" :key="r.id">
            <p class="text-[12px] text-[#666]"><b class="text-[#222]">{{ r.author }}</b>
              <span v-if="r.isInstructor" class="ml-1 rounded bg-[#1B3A5C] px-1.5 py-px text-[11px] font-semibold text-white">講師</span> · {{ timeAgo(r.createdAt) }}</p>
            <p class="mt-0.5 whitespace-pre-line break-words text-[13px] leading-5 text-[#444]">{{ r.text }}</p>
          </li>
        </ul>
        <form v-if="replyingTo === q.id" class="mt-3 flex gap-2 pl-11" @submit.prevent="reply(q.id)">
          <input v-model="replyText" maxlength="500" placeholder="寫下你的回覆" aria-label="回覆內容" class="field !py-2 !text-[13px]" />
          <button class="btn shrink-0 !py-2" :disabled="!replyText.trim()">送出</button>
        </form>
      </li>
    </TransitionGroup>

    <p v-if="!filtered.length" class="py-6 text-center text-[13px] text-[#666]">{{ all.length ? '沒有符合的問題' : '還沒有討論，成為第一個發問的人' }}</p>
    <button v-if="visible.length < filtered.length" class="btn btn-ghost" @click="page++">顯示更多（還有 {{ filtered.length - visible.length }} 則）</button>
  </div>
</template>
