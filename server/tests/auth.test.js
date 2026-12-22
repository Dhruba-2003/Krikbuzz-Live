import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import mongoose from 'mongoose'
import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import { createApp } from '../src/app.js'
import { connect } from '../src/config/db.js'

test('health, signup, login and server-assigned roles', async t => {
  const db = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  process.env.MONGODB_URI = db.getUri('test')
  process.env.ADMIN_EMAIL = 'admin@example.org'
  process.env.ADMIN_PASSWORD = randomUUID()
  let server
  t.after(async () => {
    server?.close()
    await mongoose.disconnect()
    await db.stop()
  })
  await connect()
  server = (await createApp()).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const api = 'http://127.0.0.1:' + server.address().port + '/api/'
  const post = (path, body) => fetch(api + 'auth/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  assert.deepEqual(await (await fetch(api + 'health')).json(), { status: 'ok' })
  const fan = { email: 'fan@example.org', name: 'Fan', role: 'admin', password: randomUUID() }
  const signup = await (await post('signup', fan)).json()
  assert.equal(signup.user.role, 'fan')
  assert.equal((await post('signup', fan)).status, 409)
  assert.equal((await fetch(api + 'auth/me')).status, 401)
  const { token } = await (await post('login', fan)).json()
  const profile = await fetch(api + 'auth/me', { headers: { Authorization: 'Bearer ' + token } })
  assert.equal((await profile.json()).user.role, 'fan')
  const admin = await post('login', { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })
  assert.equal((await admin.json()).user.role, 'admin')
})
