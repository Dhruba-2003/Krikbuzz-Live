import { queueJobs } from '../workers/ai.js'
import { settle, standings } from '../services/predictions.js'
import mongoose from 'mongoose'
import { fresh, deliver, teams } from '@krikbuzz/shared/cricketEngine.js'
import { Match } from '../models/Match.js'
import { Ball } from '../models/Ball.js'

export async function simulator() {
  const saved = await Match.findById('demo').lean()
  let state = saved ? { ...saved.state, teams, format: 'T20' } : fresh()
  if (!saved) {
    // Start a new demo mid-innings so the first visitor has a scorecard to explore.
    const history = []
    for (let n = 0; n < 36; n++) {
      const delivery = deliver(state)
      state = delivery.state
      history.push(delivery)
    }
    await mongoose.connection.transaction(async session => {
      await Match.create([{ _id: 'demo', state }], { session })
      await Ball.insertMany(history.map(d => d.event), { session })
      for (const d of history) await queueJobs(d.state, d.event, session)
    })
  }

  // Timer and administrator requests share one ordered writer.
  let tail = Promise.resolve()
  let publish = () => {}
  const stale = Symbol('stale snapshot')
  function tick() {
    const task = tail.then(async () => {
      const previousCycle = state.cycle
      const { state: next, event } = deliver(state)
      const recap = await mongoose.connection.transaction(async session => {
        const result = await Match.updateOne(
          { _id: 'demo', 'state.seq': state.seq },
          { $set: { state: next } },
          { session }
        )
        if (!result.modifiedCount) return stale
        await Ball.create([event], { session })
        await settle(next, event, session)
        return queueJobs(next, event, session)
      })
      // A retiring replica can still commit during a rolling deployment.
      // Resume at its committed boundary instead of repeatedly writing a stale cursor.
      if (recap === stale) {
        const latest = await Match.findById('demo').lean()
        const missed = await Ball.find({
          matchId: 'demo', seq: { $gt: state.seq, $lte: latest.state.seq },
        }, '-_id').sort({ seq: 1 }).lean()
        if (!missed.length || missed.some((b, i) => b.seq !== state.seq + i + 1) ||
            missed.at(-1).seq !== latest.state.seq) throw Error('Incomplete simulator handover')
        state = { ...latest.state, teams, format: 'T20' }
        for (const ball of missed) publish(ball)
        return missed.at(-1)
      }
      state = next
      publish(event)
      if (recap) publish({ type: 'innings_summary', ...recap })
      if (next.frames.at(-1).done || (event.isLegal && event.ball === 6) || previousCycle !== next.cycle) {
        standings(event.cycle)
          .then(leaderboard => publish({ type: 'leaderboard', cycle: event.cycle, seq: event.seq, leaderboard }))
          .catch(err => console.error('Leaderboard refresh failed', err.message))
      }
      return event
    })
    tail = task.catch(err => console.error('Delivery failed', err.message))
    return task
  }

  return {
    getState: () => state,
    tick,
    drain: () => tail,
    onBall(handler) { publish = handler },
  }
}
