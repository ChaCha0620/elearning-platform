import { computed, toValue } from 'vue'
import { getCourse } from '../data/courses.js'
import { getCurriculum } from '../data/curriculum.js'
import { useLearningStore } from '../stores/learning.js'

/**
 * 課程內容頁與播放頁共用：依課程 id 組出課程資料、大綱與每一章的狀態。
 * 已購買：依序解鎖，完成的是 done，第一個未完成的是 current，其餘 locked。
 * 未購買：第一章是 preview（免費試看），其餘 locked。
 */
export function useCourseContent(courseId) {
  const learning = useLearningStore()

  const course = computed(() => getCourse(toValue(courseId)))
  const enrolled = computed(() => (course.value ? learning.enrolledCourse(course.value.id) : null))
  const progress = computed(() => enrolled.value?.progress ?? 0)
  const nextLesson = computed(() => (enrolled.value ? learning.nextLesson(course.value.id) : null))

  function lessonStatus(no) {
    if (!enrolled.value) return no === 1 ? 'preview' : 'locked'
    if (learning.isLessonDone(course.value.id, no)) return 'done'
    return no === nextLesson.value?.no ? 'current' : 'locked'
  }

  const modules = computed(() => {
    if (!course.value) return []
    return getCurriculum(course.value.id).map((mod) => {
      const lessons = mod.lessons.map((lesson) => ({ ...lesson, status: lessonStatus(lesson.no) }))
      const completedCount = lessons.filter((l) => l.status === 'done').length
      return {
        ...mod,
        lessons,
        completedCount,
        totalCount: lessons.length,
        submission: learning.assignments[`${course.value.id}-${mod.index}`] || null,
        quizResult: learning.quizzes[`${course.value.id}-${mod.index}`] || null,
        status:
          completedCount === lessons.length ? 'done' : lessons.some((l) => l.status === 'current') ? 'current' : 'locked'
      }
    })
  })

  return { course, enrolled, progress, nextLesson, modules }
}
