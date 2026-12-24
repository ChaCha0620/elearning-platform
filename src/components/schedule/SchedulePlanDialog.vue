<script setup>
import { computed, ref, watch } from 'vue'
import PlanConfirmStep from './PlanConfirmStep.vue'
import PlanCourseStep from './PlanCourseStep.vue'
import PlanTimeStep from './PlanTimeStep.vue'
import { useDialog } from '../../composables/useDialog.js'
import { useLearningStore } from '../../stores/learning.js'
import { useProfileStore } from '../../stores/profile.js'
import { emptyWeek, planCourses, withColors } from '../../utils/coursePlan.js'
import { inOrder } from '../../utils/fit.js'
import { shiftBlocked } from '../../utils/scheduler.js'
import { mondayOf, parseDateKey, toDateKey, weeksBetween } from '../../utils/week.js'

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

const saved = props.plan
/* 可排的課程＝已購買而且還沒上完的課程，依學習順序列出 */
const courses = withColors(inOrder(learning.enrolledCourses.filter((c) => c.status !== 'completed')).map((c) => ({
  ...c, hoursLeft: Math.round((c.totalHours - c.doneHours) * 10) / 10, color: saved?.courses.find((x) => x.id === c.id)?.color
})))
const byId = new Map(courses.map((c) => [c.id, c]))
/* 剛買的排在最前面，不用往下捲就看得到已經勾好 */
const isFresh = (c) => props.preselect.includes(c.id)
const listed = [...courses.filter(isFresh), ...courses.filter((c) => !isFresh(c))]

/* 第 1 步：每週可用時間 */
const slots = ref(emptyWeek().map((day, d) => ({ ...day, ...saved?.savedTimeSlots[d] })))
const weeklyHours = computed(() => slots.value.reduce((s, day) => s + Object.values(day).filter(Boolean).length, 0))
const lessonsPerHour = computed(() => {
  const left = courses.reduce((s, c) => s + c.totalChapters - c.completedChapters, 0)
  return left / courses.reduce((s, c) => s + c.hoursLeft, 0) || 0
})

/* 第 2 步：要排的課程，陣列順序就是優先順序。第一次排課先勾好正在上的課 */
const started = courses.some((c) => c.status === 'in-progress')
const weight = (id) => saved.savedCourseWeights?.[id] ?? 0 /* 舊課表的優先順序另外存 */
const initial = saved ? [...saved.savedSelectedCourseIds].sort((a, b) => weight(a) - weight(b))
  : props.preselect.length ? [] : courses.filter((c) => !started || c.status === 'in-progress').map((c) => c.id)
const selected = ref([...new Set([...initial, ...props.preselect])].filter((id) => byId.has(id)))
const chosen = computed(() => selected.value.map((id) => byId.get(id)))
const hoursLeft = computed(() => chosen.value.reduce((s, c) => s + c.hoursLeft, 0).toFixed(1))

/* 自己調過順序之前，都照學習順序排 */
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

/* 第 3 步：自動排課；某個時段有事就封鎖，後面的章節順延 */
const blocked = ref(saved ? shiftBlocked(saved.savedBlockedSlots, weeksBetween(parseDateKey(saved.startDate), startDate)) : [])
const same = (a, b) => a.dayIdx === b.dayIdx && a.hour === b.hour && a.weekOffset === b.weekOffset
function toggleBlock(slot) {
  const rest = blocked.value.filter((s) => !same(s, slot))
  blocked.value = rest.length === blocked.value.length ? [...rest, slot] : rest
}
const result = computed(() => planCourses({
  courseIds: selected.value, isDone: learning.isLessonDone, availability: slots.value, blocked: blocked.value, startDate, now
}))

/* ── 步驟 ── */
const steps = [
  { label: '設定可用時間', title: '設定每週可用時間', desc: '以小時為單位選取有空的時段，系統會依此自動安排課表' },
  { label: '選擇課程', title: '選擇要排入課表的課程', desc: '勾選想排入學習計畫的課程' },
  { label: '確認課表', title: '確認課表', desc: '系統已自動排課，點擊課程方塊可封鎖該時段，排程會自動更新' }
]
const canGo = (n) => n === 1 || (weeklyHours.value > 0 && (n === 2 || selected.value.length > 0))
const step = ref(!saved ? 1 : props.preselect.length || !selected.value.length ? 2 : 3)
const week = ref(0)
/* 進到確認步驟時：拿掉已經不在可用時段裡的封鎖，並翻到第一個有課的週次 */
watch(step, (n) => {
  if (n !== 3) return
  blocked.value = blocked.value.filter((s) => slots.value[s.dayIdx][s.hour])
  week.value = result.value.blocks[0]?.weekOffset ?? 0
}, { immediate: true })

function save() {
  emit('save', {
    startDate: toDateKey(startDate),
    weeklyHours: weeklyHours.value,
    courses: chosen.value.map(({ id, title, color }) => ({ id, title, color })),
    blocks: result.value.blocks,
    savedTimeSlots: slots.value,
    savedSelectedCourseIds: selected.value,
    savedBlockedSlots: blocked.value
  })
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

        <PlanTimeStep v-if="step === 1" v-model="slots" :lessons-per-hour="lessonsPerHour" :weekly-goal="profile.weeklyGoal" />
        <PlanCourseStep v-else-if="step === 2" :courses="listed" :fresh="preselect" :selected="selected" @toggle="toggle" />
        <PlanConfirmStep v-else v-model:week="week" :courses="chosen" :slots="slots" :blocked="blocked" v-bind="result" :start-date="startDate" @toggle-block="toggleBlock" @move="move" />

        <footer class="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#E5E7EB] px-4 py-3 md:px-8 md:py-4">
          <p class="text-[12px] text-[#1B3A5C]" aria-live="polite">
            <template v-if="step === 1">{{ weeklyHours ? `✓ 共選取 ${weeklyHours} 個小時時段` : '先選至少 1 個小時' }}</template>
            <template v-else-if="step === 2">{{ chosen.length ? `✓ 已選 ${chosen.length} 門課程，共 ${hoursLeft} 小時待完成` : '先勾選至少 1 門課' }}</template>
          </p>
          <div class="ml-auto flex items-center gap-2.5 [&>button]:min-h-10 [&>button]:rounded-lg [&>button]:px-5 [&>button]:text-[13px] [&>button]:transition-colors">
            <button type="button" class="border border-[#D9DDE4] bg-white font-semibold text-[#555] hover:bg-[#F3F4F6]" @click="step === 1 ? emit('close') : step--"><template v-if="step === 1">取消</template><template v-else><i class="fa-solid fa-chevron-left mr-1.5 text-[11px]"></i>上一步</template></button>
            <button v-if="step < 3" type="button" :disabled="!canGo(step + 1)" class="bg-[#1B3A5C] font-bold text-white hover:bg-[#17314D] disabled:cursor-not-allowed disabled:opacity-40" @click="step++">下一步：{{ step === 1 ? '選擇課程' : '排入課表' }}<i class="fa-solid fa-chevron-right ml-1.5 text-[11px]"></i></button>
            <button v-else type="button" :disabled="!selected.length || !weeklyHours" class="bg-[#1B3A5C] font-bold text-white hover:bg-[#17314D] disabled:cursor-not-allowed disabled:opacity-40" @click="save"><i class="fa-solid fa-check mr-1.5 text-[11px]"></i>儲存課表</button>
          </div>
        </footer>
      </div>
    </div>
  </Teleport>
</template>
