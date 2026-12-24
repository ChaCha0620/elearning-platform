/**
 * 結業測驗題庫（基礎與進階課；實戰課用專案成果驗收）。只有測驗頁會用到，所以跟著測驗頁一起載入。
 * 每題：[題目, [正解, 其他三個選項], 解析]；出題時再打散選項。
 */
import { shuffleOptions } from '../utils/quizOptions.js'
import backend from './quizzes/backend.js'
import data from './quizzes/data.js'
import frontend from './quizzes/frontend.js'
import graphic from './quizzes/graphic.js'
import product from './quizzes/product.js'
import uiux from './quizzes/uiux.js'

export const PASS_RATIO = 0.8

export const quizBank = { ...frontend, ...uiux, ...backend, ...data, ...graphic, ...product }

/** attempt 是第幾次作答：重考時選項會換位置，不能只記得上次按哪一個 */
export const getQuiz = (courseId, attempt = 0) =>
  quizBank[courseId]?.map(([question, options, explain], i) =>
    ({ question, explain, ...shuffleOptions(options, `${courseId}-${i}-${attempt}`) })) || null

export const passScore = (total) => Math.ceil(total * PASS_RATIO)
