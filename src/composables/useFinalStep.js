import { finalWorkUnit } from '../data/curriculum.js'
import { useLearningStore } from '../stores/learning.js'

/**
 * 課程的驗收：基礎與進階考結業測驗，實戰交專案成果。
 * finalOf(id)   { type, label, hint, to }  這門課怎麼驗收
 * finalStep(id) 章節都上完、但還沒拿到證書時才有值
 */
export function useFinalStep() {
  const learning = useLearningStore()

  function finalOf(courseId) {
    const params = { id: Number(courseId) }
    const unit = finalWorkUnit(courseId)
    return unit
      ? { type: 'work', name: '專案成果', label: '繳交專案成果', hint: `把「${unit.assignment.title}」交上來，就能領取證書`, to: { name: 'courseDetail', params, query: { work: unit.index } } }
      : { type: 'quiz', name: '結業測驗', label: '參加結業測驗', hint: '5 題選擇題，答對 4 題就能領取證書，可以重考', to: { name: 'courseQuiz', params } }
  }
  function finalStep(courseId) {
    const course = learning.enrolledCourse(courseId)
    return course?.status === 'completed' && !learning.certificate(courseId) ? finalOf(courseId) : null
  }
  return { finalOf, finalStep }
}
