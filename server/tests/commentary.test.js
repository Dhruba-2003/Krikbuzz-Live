import test from 'node:test'
import assert from 'node:assert/strict'
import { once, EventEmitter } from 'node:events'
import { fresh, deliver } from '@krikbuzz/shared/cricketEngine.js'

// No live provider calls in tests.
process.env.GEMINI_API_KEY = 'mock-only'
const { fixture } = await import('./matchFixture.js')
const { compose, worker, queueJobs } = await import('../src/workers/ai.js')
const { Ball } = await import('../src/models/Ball.js')
const { Job } = await import('../src/models/Job.js')
const { highlights } = await import('../src/services/highlights.js')

test('model work is asynchronous, persisted and limited to recorded facts', async t => {
  const { game, request } = await fixture(t)
  const original = globalThis.fetch
  const events = new EventEmitter()
  let result = { open: 0, close: 0, commentary: 'Invented 999 runs' }
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (!url.startsWith('https://generativelanguage.googleapis.com/')) return original(url, options)
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(result) }] } }] })
  })
  const event = await game.tick()
  assert.equal(await Job.countDocuments(), 1)
  assert.equal(event.type, 'ball')
  const ready = once(events, 'commentary', { signal: AbortSignal.timeout(8000) })
  const stop = worker(e => events.emit(e.type, e))
  t.after(stop)
  const [update] = await ready
  stop()
  assert.equal(update.seq, event.seq)
  assert.doesNotMatch(update.commentary, /999/)
  assert.equal((await Ball.findOne({ seq: event.seq }).lean()).commentary, update.commentary)
  const patterns = new Map()
  const first = await compose({ kind: 'ball', data: event }, patterns)
  assert.equal(first.reusedPattern, false)
  result = { open: 999, close: 0 }
  const later = await compose({ kind: 'ball', data: { ...event, batter: 'New batter' } }, patterns)
  assert.equal(later.reusedPattern, true)
  assert.match(later.commentary, /New batter/)
  await assert.rejects(compose({ kind: 'ball', data: event }), /Invalid fragments/)

  let state = fresh(100)
  for (let i = 0; i < 10; i++) {
    const delivery = deliver(state, 'W')
    state = delivery.state
    if (state.frames[0].done) await queueJobs(state, delivery.event)
  }
  const { summaries } = await (await request('summaries')).json()
  assert.equal(summaries[0].highlights.length, 3)
  const job = { kind: 'summary', data: highlights(state) }
  result = { order: [1, 1, 2], lead: 1 }
  await assert.rejects(compose(job), /Invalid facts/)
  result = { order: [1, 0, 3], lead: 2 }
  const recap = await compose(job)
  assert.equal(new Set(recap.highlights).size, 3)
  assert.ok(recap.highlights.every(h => job.data.highlights.includes(h)))
})
