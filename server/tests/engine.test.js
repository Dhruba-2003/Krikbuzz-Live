import test from 'node:test'
import assert from 'node:assert/strict'
import { deliver, fresh, overs, rate } from '@krikbuzz/shared/cricketEngine.js'
function play(outcomes, s = fresh()) {
  return outcomes.reduce((st, b) => deliver(st, b).state, s)
}
test('extras, free hit, strike and over figures', () => {
  const f = play(['Nb', 'Wd', 'W', 1, 4, 6, 2, 0]).frames[0]
  assert.deepEqual(
    [f.runs, f.wickets, f.extras, overs(f.legal), rate(f.runs, f.legal)],
    [15, 0, 2, '1.0', '15.00']
  )
  assert.equal(f.bat[1].r, 12)
  assert.equal(f.bowl[0].r, 15)
  assert.equal(f.bowler, 1)
  assert.equal(f.pair[0], 0)
})
test('all out, chase and sequence across cycles', () => {
  const s = play([...Array(10).fill('W'), 'Wd'])
  assert.match(s.result, /Australia win/)
  const next = deliver(s, 4)
  assert.equal(next.event.seq, 12)
  assert.equal(next.state.cycle, 2)
  assert.equal(next.state.frames[0].runs, 4)
})
test('full innings and tie', () => assert.equal(play(Array(240).fill(0)).result, 'Match tied'))

test('illegal deliveries do not end an over or advance its legal strike count', () => {
  const frame = play([0, 0, 0, 0, 0, 'Wd', 'Nb']).frames[0]
  assert.equal(frame.legal, 5)
  assert.equal(frame.extras, 2)
  assert.equal(frame.overs[0], 2)
  assert.equal(frame.freeHit, true)
})
test('late chase ends immediately and the new game keeps its sequence', () => {
  const result = play([...Array(120).fill(0), 1])
  assert.equal(result.result, 'Australia win by 10 wickets')
  const { state, event } = deliver(result, 4)
  assert.equal(event.seq, 122)
  assert.equal(state.cycle, 2)
  assert.equal(state.frames[0].runs, 4)
})
