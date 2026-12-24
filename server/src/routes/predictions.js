import { Prediction } from '../models/Prediction.js'
import { submit, standings } from '../services/predictions.js'
import { fan } from '../middleware/auth.js'

export function predictions(app, { getState }) {
  const base = '/api/matches/demo'
  app.get(base + '/leaderboard', async (req, res) => {
    const cycle = getState().cycle
    res.json({ cycle, leaderboard: await standings(cycle) })
  })
  app.post(base + '/predictions', fan, submit)
  app.get(base + '/predictions/me', fan, async (req, res) =>
    res.json({
      predictions: await Prediction.find({ matchId: 'demo', userId: req.user.id, cycle: { $gte: getState().cycle - 1 } })
        .sort({ _id: -1 })
        .limit(60)
        .lean(),
    })
  )
}
