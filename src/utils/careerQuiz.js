/**
 * 職涯方向測驗（純資料＋純函式）：六個方向各有一張權重表，
 * 每個答案加多少分都列在表裡，結果頁的「為什麼」就是由得分最高的答案產生。
 */
import { bundles } from '../data/bundles.js'
import { getCourse } from '../data/courses.js'

export const quizQuestions = [
  {
    stage: 0, stageLabel: '背景調查', type: 'grid',
    title: '你目前從事或最接近哪個職業領域？',
    subtitle: '選擇最接近的選項即可，這將幫助我們理解你的起點。',
    tag: '基本資料',
    options: [
      { value: 'tech', label: '科技業', en: 'Technology' },
      { value: 'finance', label: '金融業', en: 'Finance' },
      { value: 'marketing', label: '行銷廣告', en: 'Marketing' },
      { value: 'education', label: '教育業', en: 'Education' },
      { value: 'design', label: '設計創意', en: 'Design' },
      { value: 'medical', label: '醫療業', en: 'Healthcare' },
      { value: 'student', label: '學生', en: 'Student' },
      { value: 'other', label: '其他領域', en: 'Other' }
    ]
  },
  {
    stage: 0, stageLabel: '背景調查', type: 'pill',
    title: '你有多少年的工作經驗？',
    subtitle: '含實習與 Part-time 皆可。',
    tag: '基本資料',
    options: [
      { value: '0', label: '尚未就業' },
      { value: '0-1', label: '不到 1 年' },
      { value: '1-3', label: '1 ~ 3 年' },
      { value: '3-5', label: '3 ~ 5 年' },
      { value: '5-10', label: '5 ~ 10 年' },
      { value: '10+', label: '10 年以上' }
    ]
  },
  {
    stage: 0, stageLabel: '背景調查', type: 'list',
    title: '你目前面臨的最大職涯困擾是？',
    subtitle: '選擇最有共鳴的一個描述。',
    tag: '職涯洞察',
    options: [
      { value: 'stuck', label: '感覺職涯停滯不前', desc: '已經很久沒有成長的感覺，每天都在重複' },
      { value: 'income', label: '想增加額外收入來源', desc: '薪水成長有限，想靠副業提升收入' },
      { value: 'passion', label: '想做真正有熱情的事', desc: '目前的工作不是真正想做的，缺少動力' },
      { value: 'pivot', label: '正在考慮轉換跑道', desc: '想轉到不同領域，但不確定方向' },
      { value: 'skill', label: '想培養新的專業技能', desc: '希望學習新技能，為未來做準備' }
    ]
  },
  {
    stage: 1, stageLabel: '技能盤點', type: 'multi', maxSelect: 3,
    title: '以下哪些是你覺得自己「做起來特別順手」的能力？',
    subtitle: '不需要是專家等級，選擇你相對擅長的即可。最多選 3 項。',
    tag: '能力盤點',
    options: [
      { value: 'writing', label: '文案撰寫' }, { value: 'visual', label: '視覺美感' },
      { value: 'data', label: '數據分析' }, { value: 'coding', label: '程式撰寫' },
      { value: 'communication', label: '溝通表達' }, { value: 'project-mgmt', label: '專案管理' },
      { value: 'research', label: '市場調查' }, { value: 'video', label: '影片製作' },
      { value: 'teaching', label: '教學分享' }, { value: 'sales', label: '銷售談判' },
      { value: 'problem-solving', label: '問題解決' }, { value: 'creativity', label: '創意發想' }
    ]
  },
  {
    stage: 1, stageLabel: '技能盤點', type: 'direction',
    title: '如果可以選一個方向深耕，你最想投入？',
    subtitle: '純粹以興趣為主，先別考慮現實因素。',
    tag: '興趣方向',
    options: [
      { value: 'code', label: '程式與技術', icon: '💻', desc: '寫程式、架網站、自動化工具' },
      { value: 'design', label: '設計與創作', icon: '🎨', desc: '平面設計、UI/UX、插畫動畫' },
      { value: 'content', label: '內容創作', icon: '✍️', desc: '寫文章、拍影片、Podcast' },
      { value: 'data', label: '數據與分析', icon: '📊', desc: '從資料找出趨勢、預測與決策' },
      { value: 'business', label: '商業與產品', icon: '🚀', desc: '產品規劃、行銷策略、經營' },
      { value: 'teaching', label: '教育與諮詢', icon: '🧑‍🏫', desc: '線上教學、職涯顧問、培訓' }
    ]
  },
  {
    stage: 2, stageLabel: '性向測驗', type: 'scale',
    title: '我喜歡把事情規劃得井然有序，勝過隨性發揮。',
    subtitle: '沒有對錯，選擇最接近你真實感受的答案即可。',
    tag: '人格特質',
    options: [
      { value: 'strongly-agree', label: '非常同意', en: 'Strongly Agree', dots: 4 },
      { value: 'slightly-agree', label: '稍微同意', en: 'Slightly Agree', dots: 3 },
      { value: 'slightly-disagree', label: '不太同意', en: 'Slightly Disagree', dots: 2 },
      { value: 'strongly-disagree', label: '完全不同意', en: 'Strongly Disagree', dots: 1 }
    ]
  },
  {
    stage: 2, stageLabel: '性向測驗', type: 'scale',
    title: '面對新技術時，我傾向先動手試做，而非先把文件看完。',
    subtitle: '沒有對錯，選擇最接近你真實感受的答案即可。',
    tag: '情境題',
    options: [
      { value: 'strongly-agree', label: '非常同意', en: 'Strongly Agree', dots: 4 },
      { value: 'slightly-agree', label: '稍微同意', en: 'Slightly Agree', dots: 3 },
      { value: 'slightly-disagree', label: '不太同意', en: 'Slightly Disagree', dots: 2 },
      { value: 'strongly-disagree', label: '完全不同意', en: 'Strongly Disagree', dots: 1 }
    ]
  },
  {
    stage: 2, stageLabel: '性向測驗', type: 'list',
    title: '假設你有一個週末可以做 Side Project，你會選哪種？',
    subtitle: '純粹想像，選一個最讓你興奮的方向。',
    tag: '情境題',
    options: [
      { value: 'portfolio', label: '做一個個人作品集網站', desc: '把自己的經歷用最好看的方式展現出來' },
      { value: 'tool', label: '寫一個解決日常問題的小工具', desc: '例如自動記帳、行事曆整合機器人' },
      { value: 'course', label: '整理一套教學內容並上架', desc: '把自己擅長的知識變成課程或文章' },
      { value: 'startup', label: '驗證一個小型創業 idea', desc: '快速架一個 Landing Page 測試市場反應' },
      { value: 'analysis', label: '分析一份有趣的公開資料', desc: '例如房價、球賽數據，做成圖表說故事' },
      { value: 'brand', label: '幫朋友的店設計品牌', desc: 'Logo、菜單到社群圖，統一整體視覺' }
    ]
  }
]

const AGREE = ['strongly-agree', 'slightly-agree']
const labelOf = (index, value) => quizQuestions[index].options.find((o) => o.value === value)?.label

const concerns = {
  stuck: '突破職涯瓶頸', income: '開拓收入來源', passion: '找到真正的熱情',
  pivot: '順利轉換跑道', skill: '建立新的專業技能'
}

const careers = [
  {
    key: 'frontendDev', title: '前端工程師', titleEn: 'Front-end Developer', icon: 'fa-solid fa-code',
    domain: '前端開發 (Front-end)', bundleId: 'fe-react',
    desc: '把設計變成真正能操作的網頁，成果看得到，回饋也最即時。',
    field: { tech: 12, student: 6, design: 6 },
    skills: { coding: 12, 'problem-solving': 7, visual: 6 },
    direction: { code: 15, design: 5 }, handsOn: 5, side: { tool: 5, portfolio: 8 },
    scores: [
      { label: '邏輯思維', icon: 'fa-solid fa-brain', skills: { coding: 20, 'problem-solving': 14, data: 6 } },
      { label: '視覺實現', icon: 'fa-solid fa-desktop', skills: { visual: 20, creativity: 10, coding: 8 } },
      { label: '技術學習', icon: 'fa-solid fa-graduation-cap', skills: { coding: 16, 'problem-solving': 8 }, handsOn: 10 },
      { label: '協作溝通', icon: 'fa-solid fa-comments', skills: { communication: 20, 'project-mgmt': 10 } }
    ]
  },
  {
    key: 'backendDev', title: '後端工程師', titleEn: 'Back-end Developer', icon: 'fa-solid fa-server',
    domain: '後端開發 (Back-end)', bundleId: 'backend',
    desc: '設計資料與系統如何運作，適合喜歡把複雜問題拆清楚的人。',
    field: { tech: 12, finance: 6, student: 4 },
    skills: { coding: 12, 'problem-solving': 10, data: 6 },
    direction: { code: 14, data: 5 }, plan: 5, side: { tool: 9 },
    scores: [
      { label: '邏輯思維', icon: 'fa-solid fa-brain', skills: { coding: 20, 'problem-solving': 14, data: 6 } },
      { label: '系統規劃', icon: 'fa-solid fa-sitemap', skills: { 'project-mgmt': 14, 'problem-solving': 12 }, plan: 12 },
      { label: '資料處理', icon: 'fa-solid fa-database', skills: { data: 22, coding: 10 } },
      { label: '技術學習', icon: 'fa-solid fa-graduation-cap', skills: { coding: 16, 'problem-solving': 8 }, handsOn: 10 }
    ]
  },
  {
    key: 'dataScience', title: '資料分析師', titleEn: 'Data Analyst', icon: 'fa-solid fa-chart-line',
    domain: '資料科學 (Data Science)', bundleId: 'data',
    desc: '用資料回答問題，產業經驗越深，分析越有價值。',
    field: { finance: 12, medical: 9, marketing: 6, tech: 6 },
    skills: { data: 14, research: 8, 'problem-solving': 6, coding: 5 },
    direction: { data: 16, business: 4 }, plan: 4, side: { analysis: 10 },
    scores: [
      { label: '數據敏感度', icon: 'fa-solid fa-chart-simple', skills: { data: 24, research: 10 } },
      { label: '邏輯思維', icon: 'fa-solid fa-brain', skills: { 'problem-solving': 16, coding: 12 }, plan: 6 },
      { label: '程式能力', icon: 'fa-solid fa-code', skills: { coding: 26 } },
      { label: '說明洞察', icon: 'fa-solid fa-comments', skills: { communication: 16, writing: 10, teaching: 8 } }
    ]
  },
  {
    key: 'uiuxDesign', title: 'UI/UX 設計師', titleEn: 'User Experience Designer', icon: 'fa-solid fa-wand-magic-sparkles',
    domain: 'UI/UX 設計', bundleId: 'uiux',
    desc: '在使用者需求與畫面之間找到最好的做法，需要同理心也需要美感。',
    field: { design: 12, marketing: 6, education: 6, medical: 4 },
    skills: { visual: 9, communication: 6, research: 8, creativity: 6 },
    direction: { design: 15, content: 4 }, plan: 3, side: { portfolio: 6, startup: 6 },
    scores: [
      { label: '使用者同理', icon: 'fa-solid fa-heart', skills: { communication: 16, research: 16, teaching: 6 } },
      { label: '視覺敏銳', icon: 'fa-solid fa-eye', skills: { visual: 24, creativity: 10 } },
      { label: '流程規劃', icon: 'fa-solid fa-diagram-project', skills: { 'project-mgmt': 12, 'problem-solving': 12 }, plan: 10 },
      { label: '創意發想', icon: 'fa-solid fa-lightbulb', skills: { creativity: 24, visual: 8 } }
    ]
  },
  {
    key: 'graphicDesign', title: '平面設計師', titleEn: 'Graphic Designer', icon: 'fa-solid fa-palette',
    domain: '平面設計 (Graphic Design)', bundleId: 'graphic',
    desc: '用畫面傳達訊息與品牌個性，也很適合從接案開始累積。',
    field: { design: 12, marketing: 8, student: 4 },
    skills: { visual: 13, creativity: 10, video: 7, writing: 3 },
    direction: { design: 13, content: 11 }, side: { brand: 12, portfolio: 4 },
    scores: [
      { label: '視覺美感', icon: 'fa-solid fa-eye', skills: { visual: 26, creativity: 8 } },
      { label: '創意發想', icon: 'fa-solid fa-lightbulb', skills: { creativity: 24, video: 8 } },
      { label: '訊息傳達', icon: 'fa-solid fa-bullhorn', skills: { writing: 16, communication: 12 } },
      { label: '客戶溝通', icon: 'fa-solid fa-handshake', skills: { sales: 16, communication: 14 } }
    ]
  },
  {
    key: 'productStrategy', title: '產品經理', titleEn: 'Product Manager', icon: 'fa-solid fa-rocket',
    domain: '產品策略 (Product Strategy)', bundleId: 'product',
    desc: '決定做什麼、為什麼做，再帶著不同專業的人一起完成。',
    field: { marketing: 9, finance: 7, education: 6, tech: 5, medical: 5, other: 4 },
    skills: { 'project-mgmt': 13, communication: 8, research: 7, sales: 7, teaching: 4 },
    direction: { business: 16, teaching: 9 }, plan: 5, side: { startup: 10, course: 6 },
    scores: [
      { label: '專案推動', icon: 'fa-solid fa-list-check', skills: { 'project-mgmt': 24 }, plan: 10 },
      { label: '溝通協調', icon: 'fa-solid fa-comments', skills: { communication: 20, sales: 10, teaching: 8 } },
      { label: '市場洞察', icon: 'fa-solid fa-magnifying-glass-chart', skills: { research: 22, data: 12 } },
      { label: '商業思維', icon: 'fa-solid fa-coins', skills: { sales: 18, research: 6, 'problem-solving': 8 } }
    ]
  }
]

/* 每週投入 5 小時換算週數 */
const HOURS_PER_WEEK = 5

/** 列出每個加分的來源，由高到低 */
function getReasons(career, answers) {
  const [field, , , skills = [], direction, plan, handsOn, side] = Array.from({ length: 8 }, (_, i) => answers[i])
  return [
    { points: career.field[field], text: `你的背景「${labelOf(0, field)}」能直接派上用場` },
    ...skills.map((s) => ({ points: career.skills[s], text: `你擅長「${labelOf(3, s)}」` })),
    { points: career.direction[direction], text: `你最想投入「${labelOf(4, direction)}」` },
    { points: AGREE.includes(plan) ? career.plan : 0, text: '你習慣先規劃再行動' },
    { points: AGREE.includes(handsOn) ? career.handsOn : 0, text: '你喜歡動手試做' },
    { points: career.side[side], text: `空閒時你會想「${labelOf(7, side)}」` }
  ].filter((r) => r.points > 0).sort((a, b) => b.points - a.points)
}

function getScores(career, answers) {
  const skills = answers[3] || []
  return career.scores.map((dim) => ({
    label: dim.label,
    icon: dim.icon,
    value: Math.min(95, 45 + skills.reduce((s, k) => s + (dim.skills[k] || 0), 0)
      + (AGREE.includes(answers[5]) ? dim.plan || 0 : 0) + (AGREE.includes(answers[6]) ? dim.handsOn || 0 : 0))
  }))
}

function buildPath(career, answers) {
  const reasons = getReasons(career, answers)
  const bundle = bundles.find((b) => b.id === career.bundleId)
  const courses = bundle.courses.map(({ id }) => getCourse(id))
  const scores = getScores(career, answers)
  const best = [...scores].sort((a, b) => b.value - a.value)[0]
  const goal = concerns[answers[2]] || '持續精進'
  return {
    ...career,
    match: Math.min(98, 40 + reasons.reduce((s, r) => s + r.points, 0)),
    reasons: reasons.slice(0, 4).map((r) => r.text),
    scores,
    personality: {
      title: `${best.label}型${career.title}`,
      subtitle: career.desc,
      analysis: reasons.length
        ? `這個方向的適配度主要來自：${reasons.slice(0, 3).map((r) => r.text).join('；')}。六個方向都用同一套規則計分，所以可以直接互相比較。`
        : '你的答案和這個方向的關聯較少，可以先從入門課試試看，再決定是否投入。',
      direction: `為了${goal}，建議從「${courses[0].title}」開始，先完成一門基礎課確認自己是否喜歡，再依序往下走，最後用「${courses.at(-1).title}」產出第一個作品。`
    },
    learningPath: courses.map((c, i) => ({
      step: i + 1, title: c.title, desc: c.description, icon: career.icon,
      weeks: Math.max(1, Math.ceil(c.hours / HOURS_PER_WEEK)), hours: c.hours
    })),
    bundle: {
      name: bundle.name, subtitle: `${courses.length} 堂課程 · ${bundle.subtitle}`,
      discountPercent: bundle.discountPercent, originalTotal: bundle.totalOriginalPrice,
      courses: courses.map((c) => ({
        id: c.id, title: c.title, desc: c.description, image: c.image, price: c.priceValue,
        discounted: Math.round(c.priceValue * (1 - bundle.discountPercent / 100))
      }))
    }
  }
}

/** 六個方向依適配度排序 */
export function rankCareers(answers) {
  return careers.map((c) => buildPath(c, answers)).sort((a, b) => b.match - a.match)
}

export const isQuizComplete = (answers = {}) =>
  quizQuestions.every((_, i) => (Array.isArray(answers[i]) ? answers[i].length : answers[i]))
