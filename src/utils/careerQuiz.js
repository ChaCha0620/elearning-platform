/** 斜槓潛力測驗的計分（純函式）；題目與權重在 data/careerQuiz.js */
import { careers, quizQuestions } from '../data/careerQuiz.js'
import { getDomain } from '../data/domains.js'
import { spaced } from './format.js'

const AGREE = ['strongly-agree', 'slightly-agree']
const labelOf = (index, value) => quizQuestions[index].options.find((o) => o.value === value)?.label
const agrees = (value) => AGREE.includes(value)

const concerns = {
  stuck: '突破職涯瓶頸', income: '開拓多元收入來源', passion: '找到真正的熱情所在',
  pivot: '順利轉換跑道', skill: '建立新的專業技能'
}

/** 列出每個加分的來源，由高到低 */
function getReasons(career, answers) {
  const [field, , , skills = [], direction, plan, handsOn, side] = Array.from({ length: 8 }, (_, i) => answers[i])
  return [
    { points: career.field[field], text: `你的背景「${labelOf(0, field)}」能直接派上用場` },
    ...skills.map((s) => ({ points: career.skills[s], text: `你擅長「${labelOf(3, s)}」` })),
    { points: career.direction[direction], text: `你最想投入「${labelOf(4, direction)}」` },
    { points: agrees(plan) ? career.plan : 0, text: '你習慣先規劃再行動' },
    { points: agrees(handsOn) ? career.handsOn : 0, text: '你喜歡動手試做' },
    { points: career.side[side], text: `空閒時你會想「${labelOf(7, side)}」` }
  ].filter((r) => r.points > 0).sort((a, b) => b.points - a.points)
}

function getScores(career, answers) {
  const skills = answers[3] || []
  return career.scores.map((dim) => ({
    label: dim.label,
    icon: dim.icon,
    value: Math.min(95, 45 + skills.reduce((s, k) => s + (dim.skills[k] || 0), 0)
      + (agrees(answers[5]) ? dim.plan || 0 : 0) + (agrees(answers[6]) ? dim.handsOn || 0 : 0))
  }))
}

function getPersonality(career, answers, reasons) {
  const skills = answers[3] || []
  const type = career.types.find((t) => t.skills.every((s) => skills.includes(s)))
  const strengths = skills.map((s) => labelOf(3, s))
  const goal = concerns[answers[2]] || '持續精進職涯發展'
  return {
    title: type.title,
    titleEn: type.en,
    subtitle: type.desc,
    analysis: `根據你的測驗回答，你自評擅長「${strengths.join('、')}」。`
      + (reasons.length
        ? `這個方向的適配度主要來自：${reasons.slice(0, 3).map((r) => r.text).join('；')}。六個方向都用同一套規則計分，所以可以直接互相比較。`
        : '你的答案和這個方向的關聯較少，可以先用一門基礎課試試看，再決定要不要投入。'),
    direction: `以${spaced(career.title)}為主軸，善用你擅長的「${strengths[0] || '學習力'}」，朝「${goal}」前進。先挑一門基礎課確認自己喜歡，再依需要加選進階與實戰；每門課都能單獨選，已經會的可以跳過。`
  }
}

/** 六個方向依適配度排序；第一個是最佳配對，第二個是潛力方向 */
export function rankCareers(answers) {
  return careers
    .map((career) => {
      const reasons = getReasons(career, answers)
      const { key, title, titleEn, desc } = career
      return {
        key, title, titleEn, desc,
        match: Math.min(98, 40 + reasons.reduce((s, r) => s + r.points, 0)),
        reasons: reasons.slice(0, 4).map((r) => r.text),
        scores: getScores(career, answers),
        personality: getPersonality(career, answers, reasons)
      }
    })
    .sort((a, b) => b.match - a.match)
    .map((c, i) => ({ ...c, tag: i === 0 ? '最佳配對 #1' : i === 1 ? '潛力方向 #2' : '' }))
}

/** 選定方向後的選課條件。背景相符或本來就擅長時，先假設懂基礎；結果頁可以自己改 */
export function prefsFromCareer(answers, key) {
  const skills = answers[3] || []
  const field = answers[0]
  const hasBasics = {
    工程技術: field === 'tech' && skills.includes('coding'),
    設計創意: key === 'productStrategy' ? skills.includes('project-mgmt') && field !== 'student' : field === 'design' && skills.includes('visual')
  }[getDomain(key).group]
  return { domains: [key], level: hasBasics ? 1 : 0, skills: [], interests: [], source: 'quiz' }
}

/** 答了幾題；複選題至少選一個才算 */
export const answeredCount = (answers) => quizQuestions.filter((_, i) => answers?.[i]?.length).length
export const isQuizComplete = (answers) => answeredCount(answers) === quizQuestions.length

/** 進入測驗的按鈕寫什麼：還沒開始用 fresh，答到一半說還剩幾題，做完就看結果。首頁三個入口共用 */
export function quizCta(quiz, fresh) {
  if (quiz?.done) return '查看測驗結果'
  const left = quizQuestions.length - answeredCount(quiz?.answers)
  return left < quizQuestions.length ? `接著答，還有 ${left} 題` : fresh
}
