import test from 'node:test'
import assert from 'node:assert/strict'
import { once, EventEmitter } from 'node:events'
import { deliver, fresh } from '@krikbuzz/shared/cricketEngine.js'
import { upcoming, buckets, points } from '@krikbuzz/shared/predictions.js'
import { fixture } from './matchFixture.js'

test('bucket edges, adjacent scores and first-delivery locking', () => {
  for (const [runs, scores] of [[0,[10,3,0]], [5,[10,3,0]], [6,[3,10,3]], [10,[3,10,3]], [11,[0,3,10]]]) {
    assert.deepEqual(buckets.map(bucket => points(bucket, runs)), scores)
  }
  for (const outcome of ['Wd', 'Nb', 0]) {
    assert.equal(upcoming(deliver(fresh(), outcome).state).over, 2)
  }
})

test('concurrent picks, late entries and live leaderboard', async t => {
  const { game, request, signup } = await fixture(t)
  const events = new EventEmitter()
  game.onBall(event => events.emit(event.type, event))
  const a = await signup('alice')
  const b = await signup('bob')
  const pick = { innings: 1, over: 1, bucket: '0-5' }
  assert.equal((await request('predictions', pick)).status, 401)
  assert.equal((await request('predictions', { ...pick, bucket: '12' }, a)).status, 400)
  const race = await Promise.all([request('predictions', pick, a), request('predictions', pick, a)])
  assert.deepEqual(race.map(r => r.status).sort(), [200, 409])
  const updated = once(events, 'leaderboard', { signal: AbortSignal.timeout(10000) })
  await game.tick()
  assert.equal((await request('predictions', pick, b)).status, 409)
  while (game.getState().frames[0].legal < 6) await game.tick()
  const [event] = await updated
  const board = await (await request('leaderboard')).json()
  assert.deepEqual(board.leaderboard, event.leaderboard)
  assert.equal(board.leaderboard.length, 1)
  assert.equal(board.leaderboard[0].points, points(pick.bucket, game.getState().frames[0].runs))
  const mine = await (await request('predictions/me', undefined, a)).json()
  assert.equal(mine.predictions[0].status, 'settled')
})
