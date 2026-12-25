<script setup>
import { computed, ref, watch } from 'vue'
import ModalCard from '../common/ModalCard.vue'
import PlanConfirmStep from './PlanConfirmStep.vue'
import PlanCourseStep from './PlanCourseStep.vue'
import PlanTimeStep from './PlanTimeStep.vue'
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
  preselect: { type: Array, default: () => [] },
  /** 上次還沒儲存就關掉的安排：從那裡接著排 */
  draft: { type: Object, default: null }
})
const emit = defineEmits(['close', 'save'])

const learning = useLearningStore()
const profile = useProfileStore()

/* 課表一律從本週開始排；重新編輯舊課表時也換算到本週 */
const now = new Date()
const startDate = mondayOf(now)
const isDone = (id, no) => learning.isLessonDone(id, no)
const saved = props.draft || (props.plan && settingsOf(props.plan, now))

/* 可排的課程＝已購買而且還沒上完的課程：上到一半的排前面，其餘由基礎到實戰 */
const courses = withColors(studyOrder(learning.enrolledCourses).map((c) => ({
  ...c, color: props.plan?.courses.find((x) => x.id === c.id)?.color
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
const selected = ref([...new Set([...initial, ...(props.draft ? [] : props.preselect)])].filter((id) => byId.has(id)))
const chosen = computed(() => selected.value.map((id) => byId.get(id)))

/* 自己調過順序之前，都照建議的順序排 */
let moved = props.draft?.moved ?? Boolean(saved)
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
const step = ref(props.draft?.step ?? (!saved ? 1 : props.preselect.length || !selected.value.length ? 2 : 3))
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

/* 還沒儲存就關掉：把目前的安排交出去，讓人可以接著排 */
const snapshot = () => ({ span: span.value, availability: slots.value, courseIds: selected.value, blocked: blocked.value, pins: pins.value })
const untouched = props.draft ? '' : JSON.stringify(snapshot())
function close() {
  const current = snapshot()
  emit('close', JSON.stringify(current) === untouched ? null : { ...current, moved, step: step.value })
}

function save() {
  emit('save', makePlan(
    { startDate, span: span.value, courseIds: selected.value, availability: slots.value, blocked: blocked.value, blocks: result.value.blocks },
    { previous: props.plan, colorOf: (id) => byId.get(id)?.color, isDone, now }
  ))
}
</script>

<template>
  <!-- 排到一半不會因為點到外面而關掉 -->
  <ModalCard labelledby="plan-title" fixed stay class="transition-[max-width] duration-500 ease-(--ease-out)" :width="step === 3 ? 'max-w-[1040px]' : 'max-w-[840px]'" @close="close">
    <header class="shrink-0 px-5 pb-4 pt-5 md:px-8 md:pt-7">
      <!-- 三步是一條連起來的線 -->
      <ol class="flex items-center pr-12">
        <li v-for="(s, i) in steps" :key="s.label" class="flex items-center">
          <span v-if="i" class="h-1.5 w-6 transition-colors duration-500 max-sm:w-3.5 md:w-12" :class="step > i ? 'bg-brand' : 'bg-track'"></span>
          <button type="button" :disabled="!canGo(i + 1)" :aria-current="step === i + 1 ? 'step' : undefined" class="group relative flex min-h-10 items-center gap-2 disabled:cursor-not-allowed" @click="step = i + 1">
            <span class="grid size-8 shrink-0 place-items-center rounded-full font-display text-[15px] transition-colors duration-500" :class="step > i ? 'bg-brand text-white' : 'bg-track text-body'"><AppIcon v-if="step > i + 1" name="check" /><template v-else>{{ i + 1 }}</template></span>
            <span class="whitespace-nowrap pr-2 text-[15px]" :class="step === i + 1 ? 'font-semibold text-ink' : 'text-body group-enabled:group-hover:text-ink max-sm:sr-only'">{{ s.label }}</span>
          </button>
        </li>
      </ol>
      <h2 id="plan-title" class="mt-4 text-[24px] leading-[1.35] text-ink">{{ steps[step - 1].title }}</h2>
      <p class="mt-1 text-[15px] leading-[1.6] text-mute">{{ steps[step - 1].desc }}</p>
    </header>

    <PlanTimeStep v-if="step === 1" ref="panel" role="group" aria-labelledby="plan-title" v-model="slots" v-model:span="span" :lessons-per-hour="lessonsPerHour" :weekly-goal="profile.weeklyGoal" />
    <PlanCourseStep v-else-if="step === 2" ref="panel" role="group" aria-labelledby="plan-title" :courses="listed" :fresh="preselect" :selected="selected" @toggle="toggle" />
    <PlanConfirmStep v-else ref="panel" role="group" aria-labelledby="plan-title" v-model:week="week" :courses="chosen" :slots="slots" :span="span" :blocked="blocked" v-bind="result" :start-date="startDate" @toggle-block="toggleBlock" @move="move" />

    <footer class="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line px-5 pb-3 pt-4 md:px-8">
      <p class="text-[15px] text-ink" aria-live="polite">
        <template v-if="step === 1"><span v-if="sessions" class="flex items-center gap-1.5"><AppIcon name="check-circle-fill" class="text-[19px] text-ok" />每週 {{ sessions }} 次，共 {{ sessions * span }} 小時</span><template v-else>先選至少 1 個時段</template></template>
        <template v-else-if="step === 2"><span v-if="chosen.length" class="flex items-center gap-1.5"><AppIcon name="check-circle-fill" class="text-[19px] text-ok" />已選 {{ chosen.length }} 門，從「{{ chosen[0].title }}」開始</span><template v-else>先勾選至少 1 門課</template></template>
      </p>
      <div class="ml-auto flex items-center gap-2.5 max-sm:w-full max-sm:*:flex-1 max-sm:*:px-3!">
        <button type="button" class="btn btn-ghost" @click="step === 1 ? close() : step--"><template v-if="step === 1">取消</template><template v-else><AppIcon name="arrow-left" />上一步</template></button>
        <button v-if="step < 3" type="button" :disabled="!canGo(step + 1)" class="btn btn-primary" @click="step++">下一步：{{ step === 1 ? '選擇課程' : '排入課表' }}<AppIcon name="arrow-right" class="max-sm:!hidden" /></button>
        <button v-else type="button" :disabled="!selected.length || !sessions" class="btn btn-primary" @click="save"><AppIcon name="check" />儲存課表</button>
      </div>
    </footer>
  </ModalCard>
</template>
