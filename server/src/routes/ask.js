import { z } from 'zod'
import { rateLimit } from 'express-rate-limit'
import { answer } from '../services/questions.js'

export function ask(app, { getState }) {
  const limit = rateLimit({ limit: 20, windowMs: 60000 })
  app.post('/api/matches/demo/ask', limit, async (req, res) => {
    const question = z.string().trim().min(1).max(300).parse(req.body?.question)
    // The simulator replaces the snapshot after each commit. Keep the question on one delivery.
    const state = getState()
    res.json({ answer: await answer(question, state), seq: state.seq })
  })
}
