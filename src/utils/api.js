/** 呼叫自己的後端（server/）。失敗時丟出 ApiError，message 可以直接顯示給使用者 */
export class ApiError extends Error {
  /** code 是後端給的錯誤種類；連不上伺服器時是 offline */
  constructor(message, status = 0, { code = 'offline', ...detail } = {}) {
    super(message)
    Object.assign(this, detail, { status, code })
  }
}

const TIMEOUT = 20_000

export async function api(path, { method = 'GET', body, keepalive = false, timeout = TIMEOUT } = {}) {
  let response
  let data
  try {
    response = await fetch(`/api${path}`, {
      method, keepalive, signal: AbortSignal.timeout(timeout),
      ...(method !== 'GET' && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) })
    })
    data = await response.json()
  } catch {
    throw new ApiError('目前連不上伺服器，請檢查網路後再試一次')
  }
  if (!response.ok) throw new ApiError(data?.error?.message || '伺服器暫時沒有回應，請稍後再試', response.status, data?.error)
  return data
}
