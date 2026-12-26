import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'

const TIMEOUT = 30_000

/** 用 Claude 寫說明。寫出來的內容還要經過 check.js；換成其他 AI 時，只要重寫這個檔案 */
export function createWriter({ apiKey, baseURL, model }) {
  const client = new Anthropic({ apiKey, baseURL, timeout: TIMEOUT, maxRetries: 1 })
  /* 被安全機制誤擋時，由 API 改用另一個模型回答；Haiku 沒有這個功能 */
  const fallback = model.includes('haiku') ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }

  return {
    model,
    /** 回傳符合 schema 的資料；拒答、寫到一半或格式不對時是 null，連不上或金鑰有問題時丟出錯誤 */
    async write({ system, message, schema, signal }) {
      try {
        const response = await client.beta.messages.parse({
          model, max_tokens: 4000, ...fallback,
          output_config: { effort: 'low', format: betaZodOutputFormat(schema) },
          system, messages: [{ role: 'user', content: message }]
        }, { signal })
        const { input_tokens: input, output_tokens: output } = response.usage
        console.info(`AI 用量：讀 ${input}、寫 ${output} tokens（${response.stop_reason}）`)
        return response.stop_reason === 'end_turn' ? response.parsed_output : null
      } catch (error) {
        /* 內容被截斷時，SDK 解不開 JSON 也會丟錯誤，但不是 API 的錯誤 */
        if (error instanceof Anthropic.AnthropicError && !(error instanceof Anthropic.APIError)) return null
        throw error
      }
    }
  }
}
