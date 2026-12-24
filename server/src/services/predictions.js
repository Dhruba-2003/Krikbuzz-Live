import mongoose from 'mongoose'
import { Match } from '../models/Match.js'
import { Prediction } from '../models/Prediction.js'
import { points, buckets, upcoming } from '@krikbuzz/shared/predictions.js'
import { z } from 'zod'
const pick = z.object({
  cycle: z.number().int().optional(),
  innings: z.number().int(),
  over: z.number().int(),
  bucket: z.enum(buckets),
})
export async function submit(req, res) {
  const input = pick.parse(req.body)
  try {
    const saved = await mongoose.connection.transaction(async (session) => {
      // Both delivery commits and picks write this document. A conflicting transaction retries against the newer over.
      const match = await Match.findOneAndUpdate(
        { _id: 'demo' },
        { $inc: { submissionCount: 1 } },
        { session, returnDocument: 'after' }
      )
      const next = upcoming(match.state)
      if (
        !next ||
        next.over !== input.over ||
        next.innings !== input.innings ||
        (input.cycle !== undefined && input.cycle !== next.cycle)
      )
        return null
      const [prediction] = await Prediction.create(
        [{ matchId: 'demo', ...next, bucket: input.bucket, name: req.user.name, userId: req.user.id }],
        { session }
      )
      return prediction
    })
    if (!saved) return res.status(409).json({ error: 'This over is closed. Pick the next open over.' })
    res.json(saved)
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: 'Your pick is already locked.' })
    throw e
  }
}
export async function settle(s, b, session) {
  const f = s.frames.at(-1)
  const filter = { matchId: 'demo', cycle: b.cycle, innings: b.innings, status: 'pending' }
  if (b.ball === 6 && b.isLegal) {
    const actualRuns = f.overs.at(-1)
    await Prediction.bulkWrite(
      buckets.map((bucket) => ({
        updateMany: {
          filter: { ...filter, over: b.over, bucket },
          update: { $set: { actualRuns, status: 'settled', points: points(bucket, actualRuns) } },
        },
      })),
      { session }
    )
  }
  if (f.done) await Prediction.updateMany(filter, { $set: { status: 'void' } }, { session })
}
export function standings(cycle) {
  return Prediction.aggregate([
    { $match: { cycle, matchId: 'demo', status: 'settled' } },
    {
      $group: {
        _id: '$userId',
        name: { $first: '$name' },
        points: { $sum: '$points' },
        correct: { $sum: { $cond: [{ $eq: ['$points', 10] }, 1, 0] } },
        count: { $sum: 1 },
        first: { $min: '$createdAt' },
      },
    },
    { $sort: { points: -1, correct: -1, first: 1, _id: 1 } },
    { $project: { userId: '$_id', _id: 0, name: 1, points: 1, correct: 1, count: 1 } },
  ])
}
