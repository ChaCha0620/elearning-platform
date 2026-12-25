import { computed } from 'vue'
import { courses } from '../data/courses.js'
import { useLearningStore } from '../stores/learning.js'
import { useScheduleStore } from '../stores/schedule.js'
import { getAgenda } from '../utils/agenda.js'
import { spaced } from '../utils/format.js'
import { getCoursesForGap } from '../utils/skillAnalysis.js'
import { useDirection } from './useDirection.js'
import { useFinalStep } from './useFinalStep.js'
import { useFit } from './useFit.js'
import { useUpNext } from './useUpNext.js'

const link = (name, id, label) => ({ label, to: { name, params: { id } } })

/** 課表上方的「下一步」：依目前的狀態，只挑一件最該做的事。course 是正在上的課，art 是要介紹的課，都沒有就放一隻貓（cat） */
export function useNextStep() {
  const learning = useLearningStore()
  const schedule = useScheduleStore()
  const { decided, path, domain } = useDirection()
  const { user, rank } = useFit()
  const { finalStep } = useFinalStep()
  const upNext = useUpNext()

  const watchLesson = (course, no, label) => ({ label, to: { name: 'coursePlayer', params: { id: course.id }, query: { lesson: no } } })

  return computed(() => {
    const owned = learning.enrolledCourses

    if (!owned.length && !decided.value) {
      return {
        kicker: '先決定方向', cat: 'which', title: '你適合往哪個方向發展？', text: '回答 8 題，比對六個領域跟你的背景、興趣合不合；已經知道想學什麼，可以直接選課。',
        actions: [{ label: '開始測驗', to: { name: 'home', query: { quiz: 1 } } }, { label: '直接選課', to: { name: 'search' } }]
      }
    }
    if (!owned.length) {
      const best = rank(courses).items.find((i) => i.fit && !i.fit.missing.length)
      return {
        kicker: '選第一門課', cat: 'clap', art: best?.course, title: best ? best.course.title : `從${spaced(domain.value.label)}開始`,
        text: best ? `依你的條件，適配度 ${best.fit.percent}%。${best.course.description}` : '每門課的第一章都能免費試看。',
        actions: [...(best ? [link('courseDetail', best.course.id, '看這門課')] : []), { label: '比較其他課程', to: { name: 'search', query: { domain: domain.value.name } } }]
      }
    }

    const agenda = getAgenda(schedule.plan, learning)
    const session = agenda.isToday && agenda.items.find((i) => !i.done)
    const current = session ? learning.enrolledCourse(session.courseId) : upNext.value
    if (current) {
      const lesson = learning.nextLesson(current.id)
      const kicker = session ? `${session.tonight ? '今晚' : '今天'} ${session.timeRange}`
        : agenda.isToday ? '今天的課上完了，想多學一點就上這章'
        : schedule.plan ? '今天沒有排課，有空的話上一章就好'
        : current.completedChapters ? '繼續學習' : '開始學習'
      return {
        kicker, title: current.title, text: `下一章：${lesson.label} ${lesson.title}（${lesson.duration}）`, course: current,
        actions: [watchLesson(current, lesson.no, '上課')]
      }
    }

    const last = owned.find((c) => finalStep(c.id))
    if (last) {
      const { name, label, hint, to } = finalStep(last.id)
      return { kicker: '課都上完了', cat: 'happy', title: `「${last.title}」的${name}`, text: hint, actions: [{ label, to }] }
    }
    const next = getCoursesForGap(path.value, { enrolled: owned, user: user.value, count: 1 })[0]
    return next
      ? { kicker: '補下一個缺口', art: next.course, title: next.course.title, text: `手上的課都完成了。這門課能讓「${next.gains[0].label}」再增加約 ${next.gains[0].gain} 分。`, actions: [link('courseDetail', next.course.id, '看這門課'), { label: '依缺口選課', to: { name: 'search', query: { by: 'gap' } } }] }
      : { kicker: '課都上完了', cat: 'happy', title: `${domain.value.label}的能力都達標了`, text: '可以換個領域，看看還有什麼想學的。', actions: [{ label: '探索課程', to: { name: 'search' } }] }
  })
}
