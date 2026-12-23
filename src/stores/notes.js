import { defineStore } from 'pinia'
import { createDemoNotes } from '../data/demoLearning.js'
import { createId } from '../utils/id.js'
import { DEMO_ID } from './auth.js'

export const NOTE_MAX = 1000

export const useNotesStore = defineStore('notes', {
  persist: 'user',
  /* items: { id, courseId, lessonNo, seconds, text, createdAt } */
  state: () => ({ items: [] }),
  seed: (userId) => (userId === DEMO_ID ? { items: createDemoNotes() } : null),
  getters: {
    /** 依章節、時間點排序 */
    forCourse: (state) => (courseId) =>
      state.items
        .filter((n) => n.courseId === Number(courseId))
        .sort((a, b) => a.lessonNo - b.lessonNo || a.seconds - b.seconds)
  },
  actions: {
    add({ courseId, lessonNo, seconds, text }) {
      const value = text.trim().slice(0, NOTE_MAX)
      if (!value) return null
      const note = {
        id: createId('n'), courseId: Number(courseId), lessonNo,
        seconds: Math.floor(seconds || 0), text: value, createdAt: new Date().toISOString()
      }
      this.items.push(note)
      return note
    },
    update(id, text) {
      const note = this.items.find((n) => n.id === id)
      const value = text.trim().slice(0, NOTE_MAX)
      if (note && value) note.text = value
    },
    /** 回傳被刪除的筆記，供「復原」使用 */
    remove(id) {
      const note = this.items.find((n) => n.id === id)
      this.items = this.items.filter((n) => n.id !== id)
      return note
    },
    restore(note) {
      if (note && !this.items.some((n) => n.id === note.id)) this.items.push(note)
    }
  }
})
