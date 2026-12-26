import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { z } from 'zod'
import { getSeedQuestions } from '../src/data/courseExtras.js'
import { getCourse } from '../src/data/courses.js'
import { getLessons } from '../src/data/curriculum.js'
import { MIN_REVIEW_PROGRESS, POST_MAX, REVIEW_MAX } from '../src/utils/communityRules.js'
import { currentUser, requireUser } from './auth/sessions.js'
import { Problem, read } from './http.js'
import { enforce, HOUR } from './limits.js'
import { readRecord } from './sync.js'

const post = z.string().max(POST_MAX * 4).transform((text) => text.trim()).refine((text) => text.length > 0, '請輸入內容').refine((text) => text.length <= POST_MAX, `最多 ${POST_MAX} 個字`)
const askBody = z.object({ text: post, lessonNo: z.number().int().positive().nullable().default(null) })
const replyBody = z.object({ text: post })
const reviewBody = z.object({
  stars: z.number().int().min(1).max(5),
  text: z.string().transform((text) => text.trim()).refine((text) => text.length <= REVIEW_MAX, `最多 ${REVIEW_MAX} 個字`)
})

/* 刪除後留一小時可以復原，之後才真的清掉 */
const UNDO = `interval '1 hour'`

/** 討論區與評價：所有人看到同一份。內建的示範問答在 courseExtras.js，這裡只存使用者寫的 */
export function communityRoutes({ db }) {
  const app = new Hono()
  const { query } = db
  const member = requireUser(db)

  const courseOf = (c) => {
    const course = getCourse(c.req.param('id'))
    if (!course) throw new Problem(404, 'not_found', '找不到這門課')
    return course
  }
  const writing = (c) => enforce(query, 'post', c.get('user').id, 30, HOUR, '發言太頻繁了')
  const owns = async (user, course) => ((await readRecord(query, user.id, 'learning.enrolledIds')) || []).includes(course.id)

  /** 某個問題屬於哪一門課；示範問題也算 */
  async function questionIn(id) {
    const [own] = await query('select course_id from questions where id = $1 and deleted_at is null', [id])
    if (own) return own.course_id
    const courseId = Number(id.match(/^s(\d+)-/)?.[1])
    if (getCourse(courseId) && getSeedQuestions(courseId).some((q) => q.id === id)) return courseId
    throw new Problem(404, 'not_found', '這個問題已經被刪除了')
  }

  app.get('/courses/:id', async (c) => {
    const course = courseOf(c)
    const user = await currentUser(c, query)
    const me = user?.id ?? ''
    const admin = user?.role === 'admin'
    const post = (row) => ({ id: row.id, author: row.author, text: row.text, createdAt: row.created_at, mine: row.user_id === me, removable: row.user_id === me || admin })

    const [questions, replies, votes, reviews] = await Promise.all([
      query(`select q.id, q.user_id, q.lesson_no, q.text, q.created_at, u.name as author from questions q join users u on u.id = q.user_id
             where q.course_id = $1 and q.deleted_at is null order by q.created_at desc limit 500`, [course.id]),
      query(`select r.id, r.user_id, r.question_id, r.text, r.created_at, u.name as author from replies r join users u on u.id = r.user_id
             where r.course_id = $1 and r.deleted_at is null
               and not exists (select 1 from questions q where q.id = r.question_id and q.deleted_at is not null)
             order by r.created_at limit 2000`, [course.id]),
      query('select question_id, count(*)::int as total, bool_or(user_id = $2) as voted from votes where course_id = $1 group by question_id', [course.id, me]),
      query(`select v.id, v.user_id, v.stars, v.text, v.created_at, u.name as author from reviews v join users u on u.id = v.user_id
             where v.course_id = $1 and v.deleted_at is null order by v.created_at desc limit 200`, [course.id])
    ])
    return c.json({
      questions: questions.map((q) => ({ ...post(q), lessonNo: q.lesson_no })),
      replies: replies.map((r) => ({ ...post(r), questionId: r.question_id })),
      votes: Object.fromEntries(votes.map((v) => [v.question_id, { total: v.total, voted: v.voted }])),
      reviews: reviews.map((v) => ({ ...post(v), stars: v.stars }))
    })
  })

  app.post('/courses/:id/questions', member, async (c) => {
    const course = courseOf(c)
    const user = c.get('user')
    const { text, lessonNo } = await read(c, askBody)
    if (lessonNo && !getLessons(course.id).some((l) => l.no === lessonNo)) throw new Problem(400, 'bad_request', '找不到這一章')
    if (!(await owns(user, course))) throw new Problem(403, 'not_owned', '加入課程後就能提問')
    await writing(c)
    const id = randomUUID()
    await query('insert into questions (id, course_id, lesson_no, user_id, text) values ($1, $2, $3, $4, $5)', [id, course.id, lessonNo, user.id, text])
    return c.json({ id }, 201)
  })

  app.post('/questions/:question/replies', member, async (c) => {
    const { text } = await read(c, replyBody)
    const question = c.req.param('question')
    const courseId = await questionIn(question)
    await writing(c)
    const id = randomUUID()
    await query('insert into replies (id, question_id, course_id, user_id, text) values ($1, $2, $3, $4, $5)', [id, question, courseId, c.get('user').id, text])
    return c.json({ id }, 201)
  })

  app.put('/questions/:question/vote', member, async (c) => {
    const { on } = await read(c, z.object({ on: z.boolean() }))
    const question = c.req.param('question')
    const user = c.get('user')
    if (on) await query('insert into votes (question_id, course_id, user_id) values ($1, $2, $3) on conflict do nothing', [question, await questionIn(question), user.id])
    else await query('delete from votes where question_id = $1 and user_id = $2', [question, user.id])
    return c.json({ ok: true })
  })

  /* 刪除與復原：自己的，或管理員處理不當的內容。管理員刪掉的，作者不能自己復原 */
  for (const table of ['questions', 'replies', 'reviews']) {
    const change = (set, where) => async (c) => {
      const user = c.get('user')
      const rows = await query(`update ${table} set ${set} where id = $1 and (user_id = $2 or $3) and ${where} returning id`, [c.req.param('item'), user.id, user.role === 'admin'])
      if (!rows.length) throw new Problem(404, 'not_found', '找不到這則內容')
      return c.json({ ok: true })
    }
    app.delete(`/${table}/:item`, member, change('deleted_at = now(), deleted_by = $2', 'deleted_at is null'))
    app.post(`/${table}/:item/restore`, member, change('deleted_at = null, deleted_by = null', `deleted_at > now() - ${UNDO} and (deleted_by = $2 or $3)`))
  }

  app.put('/courses/:id/review', member, async (c) => {
    const course = courseOf(c)
    const user = c.get('user')
    const { stars, text } = await read(c, reviewBody)
    const done = Object.keys((await readRecord(query, user.id, 'learning.completions'))?.[course.id] || {}).length
    if (!(await owns(user, course)) || Math.round((done / course.lessonCount) * 100) < MIN_REVIEW_PROGRESS) {
      throw new Problem(403, 'not_yet', `課程進度達 ${MIN_REVIEW_PROGRESS}% 後可以留下評價`)
    }
    await writing(c)
    await query(`insert into reviews (id, course_id, user_id, stars, text) values ($1, $2, $3, $4, $5)
      on conflict (course_id, user_id) do update set stars = excluded.stars, text = excluded.text, created_at = now(), deleted_at = null, deleted_by = null`, [randomUUID(), course.id, user.id, stars, text])
    return c.json({ ok: true })
  })

  return app
}

/** 過了可以復原的時間，才真的刪掉 */
export async function clearDeleted(query) {
  const gone = `select id from questions where deleted_at < now() - ${UNDO}`
  await query(`delete from replies where deleted_at < now() - ${UNDO} or question_id in (${gone})`)
  await query(`delete from votes where question_id in (${gone})`)
  await query(`delete from questions where deleted_at < now() - ${UNDO}`)
  await query(`delete from reviews where deleted_at < now() - ${UNDO}`)
}
