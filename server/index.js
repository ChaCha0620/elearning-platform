import { createApp } from './app.js'
import { createWriter } from './ai/claude.js'
import { readConfig } from './config.js'
import { openPostgres } from './db/postgres.js'
import { createMailer } from './mail.js'

/** 依環境變數組出正式環境的後端 */
export function createServer(env = process.env) {
  const config = readConfig(env)
  return createApp({
    config,
    db: config.databaseUrl ? openPostgres(config.databaseUrl) : null,
    mail: config.mail ? createMailer(config.mail) : null,
    ai: config.ai ? createWriter(config.ai) : null
  })
}
