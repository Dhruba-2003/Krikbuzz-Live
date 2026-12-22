import { User } from '../models/User.js'
import { secret } from '../middleware/auth.js'
import argon from 'argon2'
import jwt from 'jsonwebtoken'

import { z } from 'zod'
const login = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
})
const signup = login.extend({ name: z.string().trim().min(1).max(50) })
export async function seedAdmin() {
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const { email, password } = login.parse({
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    })
    await User.updateOne(
      { email },
      { $setOnInsert: { name: 'Admin', hash: await argon.hash(password), role: 'admin' } },
      { upsert: true }
    )
    if (!(await User.exists({ email, role: 'admin' }))) throw Error('Admin email already registered as fan')
  }
}
export const authenticate = (create) => async (req, res) => {
  const parsed = (create ? signup : login).safeParse(req.body)
  if (!parsed.success)
    return res.status(400).json({
      error: 'Enter a valid email and 8–128 character password. Include your name when signing up.',
    })
  const { email, password, name } = parsed.data
  const u = create
    ? await User.create({ email, name, hash: await argon.hash(password) })
    : await User.findOne({ email })
  if (!u || (!create && !(await argon.verify(u.hash, password))))
    return res.status(401).json({ error: 'Incorrect email or password.' })
  res.json({
    token: jwt.sign({ sub: u.id }, secret, { expiresIn: '24h' }),
    user: { id: u.id, name: u.name, email, role: u.role },
  })
}
