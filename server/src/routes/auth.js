import { seedAdmin, authenticate } from '../controllers/authController.js'
import { fan } from '../middleware/auth.js'
import { rateLimit } from 'express-rate-limit'
export async function auth(app) {
  await seedAdmin()
  app.get('/api/auth/me', fan, (req, res) => res.json({ user: req.user }))
  app.use('/api/auth', rateLimit({ limit: 30, windowMs: 60000 }))
  app.post('/api/auth/signup', authenticate(true))
  app.post('/api/auth/login', authenticate(false))
}
