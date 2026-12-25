/** 課程封面（public/covers，由 tools/covers 產生）：cover 有標題、photo 沒有字、thumb 只取主體的縮圖 */
import { coverMeta } from '../data/coverMeta.js'

const FILE = { cover: '', large: '-l', photo: '-p', thumb: '-s' }
export const coverUrl = (id, kind = 'cover') => `${import.meta.env.BASE_URL}covers/${id}${FILE[kind]}.webp`

/** 圖還沒載入時的底色、主體在橫向的位置（%）；裁切時要留住主體 */
export function coverInfo(id) {
  const [color, focus] = coverMeta[id] || ['#DCE6F4', 50]
  return { color, focus }
}
