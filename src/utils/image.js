/** 把使用者選的圖片縮小成存得進瀏覽器的大小，回傳 JPEG 的 data URL；不是圖片時會拋出錯誤 */
export async function shrinkImage(file, maxSide = 960) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff' // 透明背景轉成 JPEG 會變黑
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.82, 0.65, 0.5]) {
      const data = canvas.toDataURL('image/jpeg', quality)
      if (data.length < 200000 || quality === 0.5) return data
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}
