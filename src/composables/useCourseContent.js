import { computed, toValue } from "vue";
import { getCourse } from "../data/courses.js";
import { getCurriculum } from "../data/curriculum.js";
import { getCourseExtras } from "../data/courseExtras.js";
import { useLearningStore } from "../stores/learning.js";

/**
 * 課程內容頁與播放頁共用：依課程 id 組出課程資料、大綱與每一章的狀態。
 * 章節依序解鎖：完成的是 done，第一個未完成的是 current，其餘 locked。
 */
export function useCourseContent(courseId) {
  const learning = useLearningStore();

  const course = computed(() => getCourse(toValue(courseId)));
  const enrolled = computed(() => (course.value ? learning.enrolledCourse(course.value.id) : null));
  const progress = computed(() => enrolled.value?.progress ?? 0);
  const nextLesson = computed(() => (enrolled.value ? learning.nextLesson(course.value.id) : null));
  const extras = computed(() => getCourseExtras(course.value?.id));

  const modules = computed(() => {
    if (!course.value) return [];
    return getCurriculum(course.value.id).map((mod) => {
      const lessons = mod.lessons.map((lesson) => ({
        ...lesson,
        status:
          enrolled.value && learning.isLessonDone(course.value.id, lesson.no)
            ? "done"
            : lesson.no === nextLesson.value?.no
              ? "current"
              : "locked",
      }));
      const completedCount = lessons.filter((l) => l.status === "done").length;
      return {
        ...mod,
        lessons,
        completedCount,
        totalCount: lessons.length,
        status:
          completedCount === lessons.length
            ? "done"
            : lessons.some((l) => l.status === "current")
              ? "current"
              : "locked",
      };
    });
  });

  return { course, enrolled, progress, nextLesson, modules, extras };
}
