import { h } from 'vue'

const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh-Hant', { granularity: 'word' }) : null

/**
 * 中文標題依詞換行，不會把「管理」拆在兩行（樣式在 style.css 的 .phrase）。
 * 瀏覽器沒有 Intl.Segmenter 時，照一般方式換行。
 */
export default function PhraseText({ text }) {
  if (!segmenter) return h('span', text)
  let before = ''
  const parts = []
  for (const { segment, isWordLike } of segmenter.segment(text)) {
    if (before && isWordLike && !/[（(「/.+-]$/.test(before)) parts.push(h('wbr'))
    parts.push(segment)
    before = segment
  }
  return h('span', { class: 'phrase' }, parts)
}
PhraseText.props = { text: { type: String, default: '' } }
