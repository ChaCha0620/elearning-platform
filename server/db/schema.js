/**
 * 資料表。每個項目是一次改版，照順序執行，做過的不會再做；上線之後只能往後加，不能改前面的。
 *
 * 分成兩種存法：
 *   多人共用、要查詢與統計的（帳號、問答、評價）  一般的資料表
 *   只有本人讀寫的學習紀錄                      records，一個欄位一列，內容是 JSON，格式跟著前端的 store
 */
export const migrations = [
  [
    `create table users (
      id          text primary key,
      email       text not null unique,
      name        text not null,
      password    text not null,
      role        text not null default 'user' check (role in ('user', 'admin')),
      revision    integer not null default 0,
      created_at  timestamptz not null default now()
    )`,

    /* 只存代碼的雜湊值：資料庫外流也沒辦法拿來登入 */
    `create table sessions (
      token_hash  text primary key,
      user_id     text not null references users on delete cascade,
      created_at  timestamptz not null default now(),
      seen_at     timestamptz not null default now(),
      expires_at  timestamptz not null
    )`,
    'create index sessions_user on sessions (user_id)',

    `create table password_resets (
      token_hash  text primary key,
      user_id     text not null references users on delete cascade,
      expires_at  timestamptz not null
    )`,

    /* data 是 null 表示已經刪除；rev 是寫入時 users.revision 的值，其他裝置靠它知道哪些有更新 */
    `create table records (
      user_id     text not null references users on delete cascade,
      key         text not null,
      data        jsonb,
      size        integer not null,
      rev         integer not null,
      edited_at   timestamptz not null,
      primary key (user_id, key)
    )`,
    'create index records_rev on records (user_id, rev)',

    `create table questions (
      id          text primary key,
      course_id   integer not null,
      lesson_no   integer,
      user_id     text not null references users on delete cascade,
      text        text not null,
      created_at  timestamptz not null default now(),
      deleted_at  timestamptz
    )`,
    'create index questions_course on questions (course_id)',

    /* question_id 也可能是內建的示範問題，所以不設外鍵 */
    `create table replies (
      id          text primary key,
      question_id text not null,
      course_id   integer not null,
      user_id     text not null references users on delete cascade,
      text        text not null,
      created_at  timestamptz not null default now(),
      deleted_at  timestamptz
    )`,
    'create index replies_course on replies (course_id)',

    `create table votes (
      question_id text not null,
      course_id   integer not null,
      user_id     text not null references users on delete cascade,
      primary key (question_id, user_id)
    )`,
    'create index votes_course on votes (course_id)',

    /* 每人每門課一則 */
    `create table reviews (
      id          text primary key,
      course_id   integer not null,
      user_id     text not null references users on delete cascade,
      stars       integer not null check (stars between 1 and 5),
      text        text not null,
      created_at  timestamptz not null default now(),
      deleted_at  timestamptz,
      unique (course_id, user_id)
    )`,

    /* AI 寫過的文字：id 是那份計分結果的雜湊值，同樣的結果不用再寫一次 */
    `create table ai_texts (
      id          text primary key,
      kind        text not null,
      data        jsonb not null,
      created_at  timestamptz not null default now()
    )`,

    /* 次數限制；key 裡的 IP 與 Email 都先雜湊過 */
    `create table limits (
      key         text primary key,
      hits        integer not null,
      resets_at   timestamptz not null
    )`
  ],

  /* 是誰刪的：管理員刪掉的內容，作者不能自己復原 */
  ['questions', 'replies', 'reviews'].map((table) => `alter table ${table} add column deleted_by text`)
]
