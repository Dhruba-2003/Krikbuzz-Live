import { ask } from './routes/ask.js'
import { chat } from './routes/chat.js'
import { predictions } from './routes/predictions.js'
import { ZodError } from 'zod'
import { matches } from './routes/matches.js'
import { simulator } from './simulator/simulator.js'
import express from 'express'
import { auth } from './routes/auth.js'

export async function createApp() {
  const app = express()
  if (process.env.RAILWAY_ENVIRONMENT_ID) app.set('trust proxy', 1)
  app.use(express.json({ limit: '8kb' }))
  app.get('/api/health', (req, res) =>
    res.set('Cache-Control', 'no-store').set('X-Server-Time', String(Date.now())).json({ status: 'ok' }))
  await auth(app)
  app.locals.game = await simulator()
  matches(app, app.locals.game)
  ask(app, app.locals.game)
  predictions(app, app.locals.game)
  chat(app, event => app.locals.broadcast?.(event))
  app.use(express.static('client/dist'))
  app.use((err, req, res, next) => {
    if (err instanceof ZodError) return res.status(400).json({ error: 'Invalid request.' })
    if (err.code === 11000) return res.status(409).json({ error: 'Email already registered.' })
    res.status(err.status || 500).json({ error: 'Request failed. Please try again.' })
  })
  return app
}
