import { admin, fan } from '../middleware/auth.js'
import { matchController } from '../controllers/matchController.js'
export function matches(app, game) {
  const c = matchController(game)
  app.get('/api/matches', c.list)
  app.get(['/api/matches/demo', '/api/matches/demo/scorecard'], c.snapshot)
  app.get('/api/matches/demo/balls', c.replay)
  app.post('/api/matches/demo/simulate', fan, admin, c.simulate)
}
