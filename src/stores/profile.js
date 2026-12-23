import { defineStore } from 'pinia'

export const AVATAR_COLORS = ['#1B3A5C', '#3672B5', '#1A5C3A', '#7C3AED', '#B45309', '#BE185D']

/** 個人偏好：學習目標、頭像、收藏、職涯測驗作答 */
export const useProfileStore = defineStore('profile', {
  persist: 'user',
  state: () => ({
    weeklyGoal: 5,
    avatarColor: AVATAR_COLORS[0],
    favorites: [],
    /* { answers, done, at } */
    quiz: null,
    playbackSpeed: 1
  }),
  getters: {
    isFavorite: (state) => (id) => state.favorites.includes(Number(id))
  },
  actions: {
    /** 回傳切換後是否為收藏 */
    toggleFavorite(id) {
      const n = Number(id)
      if (this.isFavorite(n)) {
        this.favorites = this.favorites.filter((x) => x !== n)
        return false
      }
      this.favorites.push(n)
      return true
    }
  }
})
