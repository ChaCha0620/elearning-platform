import { defineStore } from 'pinia'
import { getBadges } from '../data/achievements.js'
import { useLearningStore } from './learning.js'

const DAY = 86400000

/** 成就的解鎖時間與折價券使用紀錄；是否解鎖仍由學習紀錄推算 */
export const useRewardsStore = defineStore('rewards', {
  persist: 'user',
  state: () => ({ unlockedAt: {}, usedBy: {} }),
  getters: {
    badges() {
      return getBadges(useLearningStore()).map((b) => ({ ...b, unlockedAt: this.unlockedAt[b.name] || null }))
    },
    unlockedNames() {
      return this.badges.filter((b) => b.status === 'unlocked').map((b) => b.name)
    },
    coupons() {
      return this.badges
        .filter((b) => b.discount && b.unlockedAt)
        .map((b) => {
          const expiresAt = new Date(Date.parse(b.unlockedAt) + b.discount.days * DAY)
          const status = this.usedBy[b.name] ? 'used' : expiresAt < new Date() ? 'expired' : 'usable'
          return { name: b.name, label: b.rewardLabel, ...b.discount, expiresAt, status }
        })
    },
    hasAvatarFrame() {
      return this.unlockedNames.includes('學習先鋒')
    }
  },
  actions: {
    /** 記下新解鎖的成就，折價券從這一刻開始計算效期；回傳新解鎖的名稱 */
    sync() {
      const fresh = this.unlockedNames.filter((name) => !this.unlockedAt[name])
      const now = new Date().toISOString() // 同一批用同一個時間，成就頁的順序才固定
      fresh.forEach((name) => { this.unlockedAt[name] = now })
      return fresh
    },
    markUsed(name, orderId) {
      this.usedBy[name] = orderId
    }
  }
})
