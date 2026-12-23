/** 密碼只存 PBKDF2 雜湊與隨機鹽值，不存原文 */
const toHex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
const fromHex = (hex) => new Uint8Array(hex.match(/../g).map((h) => parseInt(h, 16)))

async function derive(password, salt) {
  const { subtle } = globalThis.crypto
  if (!subtle) throw new Error('這個連線不支援加密，請改用 https 網址開啟')
  const key = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  return toHex(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations: 210000 }, key, 256))
}

export async function hashPassword(password) {
  const salt = toHex(globalThis.crypto.getRandomValues(new Uint8Array(16)))
  return { salt, hash: await derive(password, salt) }
}

export async function verifyPassword(password, { salt, hash }) {
  return (await derive(password, salt)) === hash
}
