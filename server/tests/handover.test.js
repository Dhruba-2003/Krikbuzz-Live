import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './matchFixture.js'
import { simulator } from '../src/simulator/simulator.js'

test('a replacement simulator replays the retiring writer and then advances once', async t => {
  const { game } = await fixture(t)
  const replacement = await simulator()
  const received = []
  replacement.onBall(event => {
    if (event.type === 'ball') received.push(event.seq)
  })
  await game.tick()
  await game.tick()
  await replacement.tick()
  assert.equal(replacement.getState().seq, 2)
  assert.equal(replacement.getState().frames[0].runs, game.getState().frames[0].runs)
  await replacement.tick()
  assert.deepEqual(received, [1, 2, 3])
})
