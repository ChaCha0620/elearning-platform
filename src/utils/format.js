export const money = (n) => 'NT$' + n.toLocaleString('en-US')

/** 2.5 小時；不到一小時就說幾分鐘 */
export const duration = (hours) => (hours < 1 ? `${Math.max(1, Math.round(hours * 60))} 分鐘` : `${Math.round(hours * 10) / 10} 小時`)

export function formatDate(value) {
  const d = new Date(value)
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`
}

export function timeAgo(value, now = Date.now()) {
  const minutes = Math.floor((now - Date.parse(value)) / 60000)
  if (minutes < 1) return '剛剛'
  if (minutes < 60) return `${minutes} 分鐘前`
  if (minutes < 1440) return `${Math.floor(minutes / 60)} 小時前`
  if (minutes < 43200) return `${Math.floor(minutes / 1440)} 天前`
  return formatDate(value)
}

export function downloadFile(name, content, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
