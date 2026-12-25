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
        if (!result.modifiedCount) throw Error('Another simulator advanced this match')
        await Ball.create([event], { session })
        await settle(next, event, session)
        return queueJobs(next, event, session)
      })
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
