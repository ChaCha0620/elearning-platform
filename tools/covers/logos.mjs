/** 工具標誌：Simple Icons（CC0）的單色圖形；Adobe 的工具用字母方塊表示 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const SLUG = {
  html5: 'html5', css: 'css', js: 'javascript', ts: 'typescript', react: 'react', vue: 'vuedotjs', tailwind: 'tailwindcss', bootstrap: 'bootstrap',
  pinia: 'pinia', nextjs: 'nextdotjs', nuxt: 'nuxt', lighthouse: 'lighthouse', githubactions: 'githubactions', git: 'git', nodejs: 'nodedotjs', mongodb: 'mongodb',
  socketio: 'socketdotio', supabase: 'supabase', firebase: 'firebase', figma: 'figma', apple: 'apple', android: 'android', postgresql: 'postgresql', postman: 'postman',
  jwt: 'jsonwebtokens', google: 'google', docker: 'docker', stripe: 'stripe', redis: 'redis', rabbitmq: 'rabbitmq', python: 'python', pandas: 'pandas',
  scikitlearn: 'scikitlearn', pytorch: 'pytorch', streamlit: 'streamlit', jira: 'jira', notion: 'notion', ga4: 'googleanalytics', trello: 'trello'
}
/* 官方色太淺或太花的，換成看得清楚的顏色 */
const COLOR = { js: ['#F7DF1E', '#1F1F1F'], pinia: ['#FFD859', '#33302A'], figma: ['#fff', '#F24E1E'], jwt: ['#fff', '#1F1F1F'], pandas: ['#fff', '#150458'], google: ['#fff', '#4285F4'] }
const LETTER = { illustrator: ['Ai', '#330000', '#FF9A00'], photoshop: ['Ps', '#001E36', '#31A8FF'], indesign: ['Id', '#49021F', '#FF3366'], aftereffects: ['Ae', '#00005B', '#9999FF'] }

export function logoLoader(modules) {
  const dir = join(modules, 'simple-icons')
  const data = JSON.parse(readFileSync(join(dir, 'data/simple-icons.json'), 'utf8'))
  const list = Array.isArray(data) ? data : data.icons
  return (name) => {
    if (LETTER[name]) { const [t, bg, fg] = LETTER[name]; return `<span class="logo letter" style="background:${bg};color:${fg}">${t}</span>` }
    const slug = SLUG[name], svg = readFileSync(join(dir, `icons/${slug}.svg`), 'utf8')
    const title = svg.match(/<title>(.*?)<\/title>/)[1], hex = '#' + (list.find((i) => i.title === title || i.slug === slug)?.hex || '10233D')
    const [bg, fg] = COLOR[name] || ['#fff', hex]
    return `<span class="logo" style="background:${bg}"><svg viewBox="0 0 24 24" fill="${fg}"><path d="${svg.match(/ d="([^"]+)"/)[1]}"/></svg></span>`
  }
}
