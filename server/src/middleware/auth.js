import { User } from '../models/User.js'
import jwt from 'jsonwebtoken'
import { randomBytes } from 'node:crypto'
export const secret = process.env.JWT_SECRET || randomBytes(48)
if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || secret.length < 32))
  throw Error('Set a long JWT_SECRET')
export async function fan(req, res, next) {
  if (!req.headers.authorization?.startsWith('Bearer ')) return res.sendStatus(401)
  let sub
  try {
    ;({ sub } = jwt.verify((req.headers.authorization || '').replace(/^Bearer /, ''), secret))
  } catch {
    return res.sendStatus(401)
  }
  req.user = await User.findById(sub, 'name email role')
  if (!req.user) return res.sendStatus(401)
  next()
}

export function admin(req, res, next) {
  if (req.user.role !== 'admin') return res.sendStatus(403)
  next()
}
