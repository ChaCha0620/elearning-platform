let last = 0
/** 依時間遞增、不重複的 id */
export function createId(prefix = '') {
  last = Math.max(Date.now(), last + 1)
  return prefix + last.toString(36)
}
