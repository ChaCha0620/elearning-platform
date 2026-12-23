import { formatDuration } from '../data/curriculum.js'

/** groups：[{ title, chapters: [{ name, notes: [{ seconds, text }] }] }] */
export function notesToMarkdown(groups) {
  return groups.map((g) => [
    `# ${g.title}`,
    ...g.chapters.map((c) => [`## ${c.name}`, ...c.notes.map((n) => `- **${formatDuration(n.seconds)}** ${n.text.replace(/\n/g, '\n  ')}`)].join('\n\n'))
  ].join('\n\n')).join('\n\n---\n\n') + '\n'
}
