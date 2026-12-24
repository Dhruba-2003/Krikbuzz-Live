import { z } from 'zod'
import { Message } from '../models/Message.js'
import { moderate, enabled } from '../services/gemini.js'
import { fan } from '../middleware/auth.js'

export function chat(app, broadcast) {
  const base = '/api/matches/demo'
  app.get(base + '/chat', async (req, res) =>
    res.json({
      messages: (await Message.find({ matchId: 'demo' }).sort({ _id: -1 }).limit(60).lean()).reverse(),
      moderation: enabled ? 'gemini' : process.env.NODE_ENV === 'production' ? 'unavailable' : 'local',
    })
  )
  const limits = new Map()
  setInterval(() => {
    for (const [id, list] of limits) if (list.at(-1) < Date.now() - 10000) limits.delete(id)
  }, 30000).unref()
  app.post(base + '/chat', fan, async (req, res) => {
    const text = z.string().trim().min(1).max(300).parse(req.body?.text)
    const now = Date.now(),
      id = req.user.id,
      list = (limits.get(id) || []).filter((t) => now - t < 10000)
    if (list.length >= 5) {
      const seconds = Math.ceil((list[0] + 10000 - now) / 1000)
      return res
        .set('Retry-After', String(seconds))
        .status(429)
        .json({ error: 'Try again in ' + seconds + ' seconds.' })
    }
    limits.set(id, [...list, now])
    try {
      if (!(await moderate(text)))
        return res.status(422).json({ error: 'Please keep the conversation respectful.' })
    } catch {
      return res.status(503).json({ error: 'Moderation unavailable. Message not sent.' })
    }
    const message = await Message.create({ text, userId: id, name: req.user.name, matchId: 'demo' })
    broadcast({ type: 'chat', message })
    res.json(message)
  })
}
