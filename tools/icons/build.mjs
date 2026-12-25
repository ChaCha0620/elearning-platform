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
arrow-counter-clockwise arrow-left arrow-right arrow-square-out arrows-clockwise arrows-in-simple arrows-out-simple backpack-duotone bag bank
binoculars-duotone book-open-text-duotone books-duotone brain-duotone briefcase-duotone browser-duotone calendar-dots-duotone calendar-plus caret-down
caret-left caret-right caret-up certificate certificate-duotone chalkboard-teacher chalkboard-teacher-duotone chart-bar-duotone chart-line-up chart-line-up-duotone
chart-scatter-duotone chats-circle chats-circle-duotone check check-circle-duotone check-circle-fill circle-notch clipboard-text-duotone clock
clock-counter-clockwise clock-duotone code code-duotone coffee-duotone coins-duotone compass compass-duotone compass-tool-duotone credit-card
cube-duotone cursor-click-duotone database-duotone desktop-duotone device-mobile-duotone dna dots-three dots-three-vertical download-simple
exam-duotone exclamation-mark eye eye-duotone eye-slash fast-forward-fill file-text file-text-duotone fire-duotone fire-fill first-aid-kit-duotone
flag flag-checkered-duotone flow-arrow-duotone footprints-duotone gear-six-duotone gift gift-duotone graduation-cap-duotone hammer-duotone
hand-pointing hand-pointing-duotone handshake-duotone hard-drives-duotone heart heart-duotone heart-fill house-simple image info kanban-duotone
laptop-duotone lightbulb-duotone lightning-duotone lightning-fill list list-bullets-duotone list-checks-duotone lock-simple-fill magnifying-glass
map-trifold map-trifold-duotone medal medal-duotone megaphone-duotone moon moon-duotone moon-stars-duotone note-pencil-duotone notebook notebook-duotone
palette-duotone paperclip path pause-fill pen-nib-duotone pencil-ruler-duotone pencil-simple pencil-simple-duotone plant-duotone play play-circle-fill
play-fill plus printer prohibit puzzle-piece-duotone question rewind-fill robot-duotone rocket-launch-duotone seal-check-duotone seal-check-fill
shapes-duotone shuffle-duotone sign-out skip-forward-fill sliders-horizontal sparkle-fill speaker-high speaker-x squares-four stack-duotone star star-duotone
star-fill sun sun-horizon sun-horizon-duotone swatches-duotone tag tag-duotone target target-duotone thumbs-up thumbs-up-fill ticket trash-simple
tree-structure-duotone trophy-duotone trophy-fill user user-circle users-three-duotone video-camera-duotone warning-circle-fill warning-duotone
warning-fill wrench-duotone x x-circle-fill
`.split(/\s+/).filter(Boolean)

/* 品牌標誌：名稱加上 brand- 開頭 */
const brands = {
  react: 'react', vue: 'vuedotjs', js: 'javascript', python: 'python', docker: 'docker', figma: 'figma', github: 'github'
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
