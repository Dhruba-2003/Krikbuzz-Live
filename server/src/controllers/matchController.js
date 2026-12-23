import { Ball } from '../models/Ball.js'
export function matchController({ getState, tick }) {
  return {
    list: (req, res) => res.json({ matches: [getState()] }),
    snapshot: async (req, res) => {
      const snapshot = getState()
      const balls = await Ball.find({ matchId: 'demo', seq: { $lte: snapshot.seq }, cycle: snapshot.cycle }, '-_id')
        .sort({ seq: -1 })
        .lean()
      res.json({ state: snapshot, balls })
    },
    replay: async (req, res) => {
      const since = Number(req.query.since ?? 0)
      if (!Number.isSafeInteger(since) || since < 0) return res.sendStatus(400)
      res.json({
        balls: await Ball.find({ matchId: 'demo', seq: { $gt: since, $lte: getState().seq } }, '-_id')
          .sort({ seq: 1 })
          .lean(),
      })
    },
    simulate: async (req, res) => res.json(await tick()),
  }
}
