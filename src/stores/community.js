/**
 * 問答與評價。有後端時所有人看到同一份（communityCloud.js），沒有時只存在這個瀏覽器（communityLocal.js）。
 * 兩邊的介面一樣，畫面不用分辨是哪一種：
 *
 *   load(courseId)                讀進最新內容；讀不到時 trouble 是原因
 *   questionsFor(courseId)        [{ id, author, text, lessonNo, createdAt, replies, helpful, voted, sample, removable }]
 *   reviewsFor(courseId)          [{ id, author, stars, text, createdAt, mine, removable }]
 *   ask / reply / toggleVote / saveReview
 *   remove(kind, courseId, id)    kind 是 questions、replies 或 reviews；回傳可以復原的函式，沒有刪掉時是 null
 *
 * 動作都是非同步的，失敗時丟出可以直接顯示的錯誤。
 */
import { features } from '../utils/features.js'
import { useCloudCommunity } from './communityCloud.js'
import { useLocalCommunity } from './communityLocal.js'

export const useCommunityStore = features.accounts ? useCloudCommunity : useLocalCommunity
