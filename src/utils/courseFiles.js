/** 「本章附件」可下載的檔案，都由課程、講義與筆記資料即時產生 */
import { getHandout } from '../data/lessonHandouts.js'
import { notesToMarkdown } from './notesExport.js'

const sizeOf = (text) => {
  const bytes = new TextEncoder().encode(text).length
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`
}

const handoutText = (lesson, h) =>
  [`## ${lesson.label} ${lesson.title}`, h.points.map((p) => `- ${p}`).join('\n'), h.code && '```js\n' + h.code + '\n```', `**練習**：${h.practice}`].filter(Boolean).join('\n\n')

/** 試看的人只拿得到本章講義與大綱；整份講義與筆記要擁有課程 */
export function getCourseFiles({ course, modules, lesson, notes, owned }) {
  const lessons = modules.flatMap((m) => m.lessons)
  const handout = getHandout(course.id, lesson.no)
  const written = lessons.map((l) => [l, getHandout(course.id, l.no)]).filter(([, h]) => h)
  const chapters = [...new Set(notes.map((n) => n.lessonNo))].map((no) => {
    const l = lessons.find((x) => x.no === no)
    return { name: `${l.label} ${l.title}`, notes: notes.filter((n) => n.lessonNo === no) }
  })
  const outline = modules.map((m) => `## 單元 ${m.index}：${m.title}\n\n` + m.lessons.map((l) => `- [${l.status === 'done' ? 'x' : ' '}] ${l.label} ${l.title}（${l.duration}）`).join('\n')).join('\n\n')

  return [
    handout && { icon: 'file-text-duotone', name: `${lesson.label} 講義.md`, desc: '本章重點與練習', content: handoutText(lesson, handout) + '\n' },
    handout?.code && { icon: 'code-duotone', name: `${lesson.label} 範例程式.js`, desc: `${handout.code.split('\n').length} 行程式`, content: handout.code + '\n' },
    owned && written.length && { icon: 'books-duotone', name: '完整講義.md', desc: `${written.length} 章的重點、範例與練習`, content: `# ${course.title} 講義\n\n` + written.map(([l, h]) => handoutText(l, h)).join('\n\n') + '\n' },
    { icon: 'list-bullets-duotone', name: '課程大綱.md', desc: `${modules.length} 個單元、${lessons.length} 章`, content: `# ${course.title}\n\n${outline}\n` },
    owned && notes.length && { icon: 'notebook-duotone', name: '我的筆記.md', desc: `${notes.length} 則筆記`, content: notesToMarkdown([{ title: course.title, chapters }]) }
  ].filter(Boolean).map((f) => ({ ...f, size: sizeOf(f.content) }))
}
