/**
 * 章節影片來源。目前沒有正式教學影片，所有章節共用同一支 20 秒示範片。
 * 有真影片時：把檔案放進 public/videos/，在 lessonVideos 加一行即可，例如
 *   '5-13': 'videos/redux-create-slice.mp4'   （key 是「課程 id-章節流水號」）
 * 也可以直接填完整網址。
 */
const lessonVideos = {}

const sample = ['videos/sample-lesson.webm', 'videos/sample-lesson.mp4']

const toUrl = (path) => (/^https?:/.test(path) ? path : import.meta.env.BASE_URL + path)

export function getLessonVideo(courseId, no) {
  const own = lessonVideos[`${courseId}-${no}`]
  return { isSample: !own, sources: (own ? [own] : sample).map(toUrl) }
}
