/**
 * 產生 src/assets/icons.js：只收錄網站用到的圖示，不必載入整套圖示字型。
 *
 * 新增圖示：把名稱加進下面的清單，再執行
 *   npm i --no-save @phosphor-icons/core simple-icons && node tools/icons/build.mjs
 * 名稱與 https://phosphoricons.com 相同；不加結尾是粗線條，-fill 是實心，-duotone 是雙色。
 * 授權：Phosphor Icons（MIT）、Simple Icons（CC0）
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const modules = process.argv[2] || 'node_modules'

const phosphor = `
arrow-right arrow-left arrow-up-right arrow-counter-clockwise arrow-square-out arrows-in-simple arrows-out-simple arrows-down-up
bag bag-fill bell bell-duotone bezier-curve-duotone book-bookmark book-open book-open-user-duotone book-open-text brain-duotone briefcase briefcase-duotone
bank browser-duotone calendar-dots calendar-dots-duotone calendar-check calendar-check-duotone calendar-plus camera
caret-down caret-left caret-right caret-up caret-double-right certificate certificate-duotone certificate-fill
chart-bar chart-bar-duotone chart-line-up chart-line-up-duotone chart-polar chart-polar-duotone chart-pie-slice chart-pie-slice-duotone chart-scatter-duotone
chalkboard-teacher chalkboard-teacher-duotone chats-circle chats-circle-duotone check checks check-circle check-circle-fill check-square circle-fill circle-notch clipboard-text clipboard-text-duotone
clock clock-duotone clock-countdown code code-duotone coins coins-duotone compass compass-duotone compass-tool-duotone copy credit-card credit-card-duotone cube-duotone cursor-click-duotone
crown-simple-fill database-duotone desktop-duotone device-mobile device-mobile-duotone dna dna-duotone dots-six-vertical dots-three dots-three-vertical download-simple
envelope-simple exam exam-duotone exclamation-mark eye eye-slash file-text file-text-duotone fire fire-fill fire-duotone flag-banner-duotone flag-fill floppy-disk flow-arrow-duotone folder-open folder-open-duotone
funnel-simple gauge-duotone gear-six gear-six-duotone gift gift-duotone graduation-cap graduation-cap-duotone google-logo globe-simple
hammer hammer-duotone hand-pointing hand-swipe-left handshake-duotone hard-drives-duotone heart heart-fill headset heartbeat-duotone house-simple hourglass-medium-duotone
image image-duotone info info-fill kanban-duotone laptop-duotone lightbulb lightbulb-duotone lightning lightning-fill lightning-duotone link-simple list list-checks list-checks-duotone lock-simple lock-simple-fill
magic-wand magic-wand-duotone magnifying-glass magnifying-glass-duotone map-trifold map-trifold-duotone squares-four arrows-clockwise book-open-text-duotone flag-checkered-duotone medal medal-duotone medal-fill megaphone-duotone minus moon money-duotone flag paperclip books-duotone list-bullets-duotone hand-pointing-duotone coffee-duotone moon-stars-duotone sun-horizon-duotone shuffle-duotone warning-duotone prohibit clock-counter-clockwise check-circle-duotone footprints-duotone first-aid-kit-duotone backpack-duotone shapes-duotone eye-duotone binoculars-duotone video-camera-duotone heart-duotone
note-pencil note-pencil-duotone notebook notebook-duotone palette-duotone path path-duotone pause-fill paw-print-fill pencil-simple pencil-simple-duotone pencil-ruler-duotone pen-nib-duotone plant plant-duotone play play-fill play-circle-fill plus printer
puzzle-piece puzzle-piece-duotone question question-duotone quotes-fill receipt receipt-duotone repeat rewind-fill fast-forward-fill robot-duotone rocket-launch rocket-launch-duotone rows
seal-check-duotone seal-check-fill seal-percent seal-percent-duotone share-network sign-out skip-forward-fill sliders-horizontal smiley-duotone sparkle sparkle-fill sparkle-duotone speaker-high speaker-x stack stack-duotone star star-fill
storefront-duotone student-duotone sun sun-horizon moon-stars swap swatches-duotone table-duotone tag tag-duotone target target-duotone thumbs-up thumbs-up-fill ticket ticket-duotone timer timer-duotone trash-simple tree-structure-duotone trophy trophy-duotone trophy-fill
upload-simple user user-circle user-circle-duotone user-focus-duotone users-three users-three-duotone warning warning-fill warning-circle warning-circle-fill wrench wrench-duotone x x-circle x-circle-fill
`.split(/\s+/).filter(Boolean)

/* 品牌標誌：名稱加上 brand- 開頭 */
const brands = {
  react: 'react', vue: 'vuedotjs', js: 'javascript', python: 'python', docker: 'docker', figma: 'figma', github: 'github',
  node: 'nodedotjs', typescript: 'typescript', tailwind: 'tailwindcss', next: 'nextdotjs', nuxt: 'nuxt', postgresql: 'postgresql', mongodb: 'mongodb', pytorch: 'pytorch', bootstrap: 'bootstrap'
}

/** [路徑, 透明度]；雙色圖示的淡色塊透明度是 0.2 */
const shapes = (svg) => [...svg.matchAll(/<path ([^>]*)\/?>/g)].map(([, attrs]) => {
  const d = attrs.match(/\bd="([^"]+)"/)[1]
  const opacity = attrs.match(/opacity="([^"]+)"/)
  return opacity ? [d, Number(opacity[1])] : [d]
})

const icons = {}
for (const name of [...new Set(phosphor)].sort()) {
  const weight = name.match(/-(fill|duotone)$/)?.[1] || 'bold'
  const file = weight === 'bold' ? `${name}-bold` : name
  icons[name] = shapes(readFileSync(join(modules, '@phosphor-icons/core/assets', weight, `${file}.svg`), 'utf8'))
}
for (const [name, file] of Object.entries(brands)) {
  icons[`brand-${name}`] = shapes(readFileSync(join(modules, 'simple-icons/icons', `${file}.svg`), 'utf8'))
}

const lines = Object.entries(icons).map(([name, list]) => `  '${name}': ${JSON.stringify(list)}`)
const out = `/* 由 tools/icons/build.mjs 產生，請不要手動修改。Phosphor Icons（MIT）、Simple Icons（CC0） */\nexport const icons = {\n${lines.join(',\n')}\n}\n`
writeFileSync('src/assets/icons.js', out)
console.log(Object.keys(icons).length, 'icons', Math.round(out.length / 1024), 'KB')
