import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import mongoose from 'mongoose'
import { connect } from '../src/config/db.js'
import { Match } from '../src/models/Match.js'
import { fresh } from '@krikbuzz/shared/cricketEngine.js'
import { createApp } from '../src/app.js'

export async function fixture(t) {
  const db = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  process.env.MONGODB_URI = db.getUri('test')
  let server
  t.after(async () => {
    server?.close()
    await mongoose.disconnect()
    await db.stop()
  })
  await connect()
  await Match.create({ _id: 'demo', state: fresh() })
  const app = await createApp()
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port
  async function request(path, body, token) {
    return fetch(url + '/api/matches/demo/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body),
    })
  }
  async function signup(name) {
    const r = await fetch(url + '/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email: name + '@example.org', password: randomUUID() }),
    })
    return (await r.json()).token
  }
  return { app, game: app.locals.game, request, signup, server, url }
}
