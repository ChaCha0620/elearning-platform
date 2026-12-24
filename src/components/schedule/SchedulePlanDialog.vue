<script setup>
import { computed, ref, watch } from 'vue'
import PlanConfirmStep from './PlanConfirmStep.vue'
import PlanCourseStep from './PlanCourseStep.vue'
import PlanTimeStep from './PlanTimeStep.vue'
import { useDialog } from '../../composables/useDialog.js'
import { useLearningStore } from '../../stores/learning.js'
import { useProfileStore } from '../../stores/profile.js'
import { HOURS, emptyWeek, makePlan, planCourses, settingsOf, studyOrder, withColors } from '../../utils/coursePlan.js'
import { focusOn } from '../../utils/focus.js'
import { sameSlot } from '../../utils/planEdit.js'
import { overlaps } from '../../utils/scheduler.js'
import { mondayOf } from '../../utils/week.js'

const props = defineProps({
  /** 目前的課表，編輯時用來還原 */
  plan: { type: Object, default: null },
  /** 剛買的課：直接勾好 */
  preselect: { type: Array, default: () => [] }
})
const emit = defineEmits(['close', 'save'])
const root = ref(null)
useDialog(root, () => emit('close'))

const learning = useLearningStore()
const profile = useProfileStore()

/* 課表一律從本週開始排；重新編輯舊課表時也換算到本週 */
const now = new Date()
const startDate = mondayOf(now)
const isDone = (id, no) => learning.isLessonDone(id, no)
const saved = props.plan && settingsOf(props.plan, now)

/* 可排的課程＝已購買而且還沒上完的課程：上到一半的排前面，其餘由基礎到實戰 */
const courses = withColors(studyOrder(learning.enrolledCourses).map((c) => ({
  ...c, hoursLeft: Math.round((c.totalHours - c.doneHours) * 10) / 10, color: props.plan?.courses.find((x) => x.id === c.id)?.color
})))
const byId = new Map(courses.map((c) => [c.id, c]))
/* 剛買的排在最前面，不用往下捲就看得到已經勾好 */
const isFresh = (c) => props.preselect.includes(c.id)
const listed = [...courses.filter(isFresh), ...courses.filter((c) => !isFresh(c))]

/* 第 1 步：每次上多久、每週可用時間 */
const span = ref(saved?.span ?? 1)
const slots = ref(saved?.availability ?? emptyWeek())
const sessions = computed(() => slots.value.reduce((s, day) => s + Object.values(day).filter(Boolean).length, 0))
const lessonsPerHour = computed(() => {
  const left = courses.reduce((s, c) => s + c.totalChapters - c.completedChapters, 0)
  return left / courses.reduce((s, c) => s + c.hoursLeft, 0) || 0
})

/* 第 2 步：要排的課程，陣列順序就是優先順序。第一次排課先勾好正在上的課 */
const started = courses.some((c) => c.status === 'in-progress')
const initial = saved ? saved.courseIds : props.preselect.length ? [] : courses.filter((c) => !started || c.status === 'in-progress').map((c) => c.id)
const selected = ref([...new Set([...initial, ...props.preselect])].filter((id) => byId.has(id)))
const chosen = computed(() => selected.value.map((id) => byId.get(id)))

/* 自己調過順序之前，都照建議的順序排 */
let moved = Boolean(saved)
function toggle(id) {
  const next = selected.value.includes(id) ? selected.value.filter((x) => x !== id) : [...selected.value, id]
  selected.value = moved ? next : courses.map((c) => c.id).filter((x) => next.includes(x))
}
function move(id, by) {
  moved = true
  const next = [...selected.value]
  const i = next.indexOf(id)
  ;[next[i], next[i + by]] = [next[i + by], next[i]]
  selected.value = next
}

/*
 * 第 3 步：自動排課；某個時段有事就封鎖，後面的章節順延。
 * 在行事曆上挪過的時段（pins）會照舊；封鎖它時記著是哪門課的，恢復後才放得回去
 */
const blocked = ref(saved?.blocked ?? [])
const pins = ref(saved?.pins ?? [])
function toggleBlock(slot) {
  const same = (s) => sameSlot(s, slot)
  const closed = blocked.value.find(same)
  const pin = pins.value.find(same)
  blocked.value = closed ? blocked.value.filter((s) => !same(s)) : [...blocked.value, pin || slot]
  if (closed?.courseId) pins.value = [...pins.value, closed]
  else if (pin) pins.value = pins.value.filter((s) => !same(s))
}
/* 換了每次的長度，原本挪過的位置不一定放得下，改為重新安排 */
watch(span, () => {
  pins.value = []
  blocked.value = blocked.value.map(({ courseId, ...s }) => s)
})
const result = computed(() => planCourses({
  courseIds: selected.value, isDone, availability: slots.value, blocked: blocked.value, pins: pins.value, span: span.value, startDate, now
}))

/* ── 步驟 ── */
const steps = [
  { label: '設定可用時間', title: '設定每週可用時間', desc: '選好每次上多久、每週哪些時段有空，系統會依此自動安排課表' },
  { label: '選擇課程', title: '選擇要排入課表的課程', desc: '勾選想排入學習計畫的課程' },
  { label: '確認課表', title: '確認課表', desc: '系統已自動排課，點擊課程方塊可封鎖該時段，排程會自動更新' }
]
const canGo = (n) => n === 1 || (sessions.value > 0 && (n === 2 || selected.value.length > 0))
const step = ref(!saved ? 1 : props.preselect.length || !selected.value.length ? 2 : 3)
/* 換步驟後從這一步的內容開始，不停在頁尾的按鈕上 */
const panel = ref(null)
watch(step, () => focusOn(panel.value?.$el), { flush: 'post' })
const week = ref(0)
/* 進到確認步驟時：拿掉已經不在可用時段裡的封鎖，並翻到第一個有課的週次 */
watch(step, (n) => {
  if (n !== 3) return
  const isUsable = (s) => HOURS.some((h) => slots.value[s.dayIdx][h] && overlaps({ ...s, startHour: h, span: span.value }, { span: span.value, ...s }))
  blocked.value = blocked.value.filter((s) => s.courseId || isUsable(s))
  week.value = result.value.blocks[0]?.weekOffset ?? 0
}, { immediate: true })

function save() {
  emit('save', makePlan(
    { startDate, span: span.value, courseIds: selected.value, availability: slots.value, blocked: blocked.value, blocks: result.value.blocks },
    { previous: props.plan, colorOf: (id) => byId.get(id)?.color, isDone, now }
  ))
}
</script>

<template>
  <Teleport to="body">
    <!-- 排到一半不會因為點到外面而關掉 -->
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 backdrop-blur-sm md:p-4">
      <div ref="root" role="dialog" aria-modal="true" aria-labelledby="plan-title" class="relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-[20px] border border-[#E5E7EB] bg-white shadow-[0_40px_120px_rgba(0,0,0,0.3)] outline-none md:max-h-[90dvh]"
        :class="step === 3 ? 'max-w-[980px]' : 'max-w-[780px]'">
        <header class="shrink-0 border-b border-[#E5E7EB] px-4 py-4 md:px-8 md:pt-5">
          <p class="text-[11px] font-bold tracking-[1px] text-[#1B3A5C]">✦ 步驟 {{ step }} / 3</p>
          <h2 id="plan-title" class="mt-1.5 pr-10 text-[20px] font-extrabold leading-[30px] tracking-[-0.6px] text-[#111]">{{ steps[step - 1].title }}</h2>
          <p class="text-[13px] text-[#666]">{{ steps[step - 1].desc }}</p>
          <ol class="mt-3 flex items-center">
            <li v-for="(s, i) in steps" :key="s.label" class="flex items-center">
              <span v-if="i" class="mx-1.5 h-[1.5px] w-3 transition-colors md:mx-2.5 md:w-7" :class="step > i ? 'bg-[#1B3A5C]' : 'bg-[#E5E7EB]'"></span>
              <button type="button" :disabled="!canGo(i + 1)" :aria-current="step === i + 1 ? 'step' : undefined" class="flex min-h-9 items-center gap-[7px] text-[12px] disabled:cursor-not-allowed" :class="step === i + 1 ? 'font-bold text-[#111]' : 'text-[#555] enabled:hover:text-[#111]'" @click="step = i + 1">
                <span class="grid size-[22px] shrink-0 place-items-center rounded-full text-[11px] font-extrabold transition-colors" :class="step > i ? 'bg-[#1B3A5C] text-white' : 'bg-[#E5E7EB] text-[#666]'"><i v-if="step > i + 1" class="fa-solid fa-check text-[10px]"></i><template v-else>{{ i + 1 }}</template></span>
                <span :class="step !== i + 1 && 'max-sm:sr-only'">{{ s.label }}</span>
              </button>
            </li>
          </ol>
          <button type="button" aria-label="關閉" class="absolute right-4 top-4 grid size-9 place-items-center rounded-lg bg-[#F3F4F6] text-[#666] transition-colors hover:bg-[#E5E7EB] hover:text-[#333]" @click="emit('close')"><i class="fa-solid fa-xmark text-[13px]"></i></button>
        </header>

        <PlanTimeStep v-if="step === 1" ref="panel" role="group" aria-labelledby="plan-title" v-model="slots" v-model:span="span" :lessons-per-hour="lessonsPerHour" :weekly-goal="profile.weeklyGoal" />
        <PlanCourseStep v-else-if="step === 2" ref="panel" role="group" aria-labelledby="plan-title" :courses="listed" :fresh="preselect" :selected="selected" @toggle="toggle" />
        <PlanConfirmStep v-else ref="panel" role="group" aria-labelledby="plan-title" v-model:week="week" :courses="chosen" :slots="slots" :span="span" :blocked="blocked" v-bind="result" :start-date="startDate" @toggle-block="toggleBlock" @move="move" />

        <footer class="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#E5E7EB] px-4 py-3 md:px-8 md:py-4">
          <p class="text-[12px] text-[#1B3A5C]" aria-live="polite">
            <template v-if="step === 1">{{ sessions ? `✓ 每週 ${sessions} 次，共 ${sessions * span} 小時` : '先選至少 1 個時段' }}</template>
            <template v-else-if="step === 2">{{ chosen.length ? `✓ 已選 ${chosen.length} 門課程，從「${chosen[0].title}」開始` : '先勾選至少 1 門課' }}</template>
          </p>
          <div class="ml-auto flex items-center gap-2.5 [&>button]:min-h-10 [&>button]:rounded-lg [&>button]:px-5 [&>button]:text-[13px] [&>button]:transition-colors">
            <button type="button" class="border border-[#D9DDE4] bg-white font-semibold text-[#555] hover:bg-[#F3F4F6]" @click="step === 1 ? emit('close') : step--"><template v-if="step === 1">取消</template><template v-else><i class="fa-solid fa-chevron-left mr-1.5 text-[11px]"></i>上一步</template></button>
            <button v-if="step < 3" type="button" :disabled="!canGo(step + 1)" class="bg-[#1B3A5C] font-bold text-white hover:bg-[#17314D] disabled:cursor-not-allowed disabled:opacity-40" @click="step++">下一步：{{ step === 1 ? '選擇課程' : '排入課表' }}<i class="fa-solid fa-chevron-right ml-1.5 text-[11px]"></i></button>
            <button v-else type="button" :disabled="!selected.length || !sessions" class="bg-[#1B3A5C] font-bold text-white hover:bg-[#17314D] disabled:cursor-not-allowed disabled:opacity-40" @click="save"><i class="fa-solid fa-check mr-1.5 text-[11px]"></i>儲存課表</button>
          </div>
        </footer>
      </div>
    </div>
  </Teleport>
</template>
