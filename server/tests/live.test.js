import test from 'node:test'
import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import WebSocket from 'ws'
test('roles, restart, replay and 50 simultaneous fans', { timeout: 60000 }, async (t) => {
  const db = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  let child, url
  const admin = { email: 'admin@example.org', password: randomUUID() }
  async function start() {
    child = fork(new URL('../src/server.js', import.meta.url), [], {
      silent: true,
      env: {
        ...process.env,
        NODE_ENV: 'test',
        GEMINI_API_KEY: '',
        JWT_SECRET: randomUUID(),
        PORT: '0',
        MONGODB_URI: db.getUri('test'),
        ADMIN_EMAIL: admin.email,
        ADMIN_PASSWORD: admin.password,
      },
    })
    child.stderr.pipe(process.stderr)
    for await (const chunk of child.stdout) {
      const found = String(chunk).match(/http:\/\/localhost:\d+/)
      if (found) {
        url = found[0]
        return
      }
    }
    throw Error('Startup failed')
  }
  async function stop() {
    const end = once(child, 'exit')
    child.kill()
    await end
  }
  t.after(async () => {
    if (child?.exitCode === null && !child.killed) await stop()
    await db.stop()
  })
  await start()
  const get = async (path) => (await fetch(url + '/api/' + path)).json()
  const post = (path, body = {}, token = '') =>
    fetch(url + '/api/' + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
      body: JSON.stringify(body),
    })
  assert.deepEqual(await get('health'), { status: 'ok' })
  const fan = { name: 'Test', email: 'fan@example.org', password: randomUUID(), role: 'admin' }
  const signup = await (await post('auth/signup', fan)).json()
  assert.equal(signup.user.role, 'fan')
  const route = 'matches/demo/simulate'
  assert.equal((await post(route)).status, 401)
  assert.equal((await post(route, {}, signup.token)).status, 403)
  const login = await (await post('auth/login', admin)).json()
  const ball = await (await post(route, {}, login.token)).json()
  assert.equal(ball.type, 'ball')
  await stop()
  await start()
  assert.equal((await post('auth/login', fan)).status, 200)
  const snapshot = await get('matches/demo')
  assert.ok(snapshot.state.seq >= ball.seq)
  assert.equal(snapshot.balls.find(b => b.seq === ball.seq).score.runs, ball.score.runs)
  assert.equal((await fetch(url + '/api/matches/demo/balls?since=-1')).status, 400)
  const since = ball.seq - 5
  assert.equal((await get('matches/demo/balls?since=' + since)).balls[4].seq, ball.seq)
  const boundary = (await get('matches')).matches[0].seq
  let max = 0
  await Promise.all(
    Array.from(
      { length: 50 },
      () =>
        new Promise((resolve, reject) => {
          let last = since
          const ws = new WebSocket(url.replace('http', 'ws') + '/ws?matchId=demo&since=' + since)
          let synced = false
          ws.on('error', reject)
          ws.on('close', () => {
            if (last < boundary + 4) reject(Error('early close'))
          })
          ws.on('message', (raw) => {
            const b = JSON.parse(raw)
            if (b.type === 'sync_complete') {
              if (b.seq !== last || last < boundary) return reject(Error('Incomplete replay'))
              synced = true
              return
            }
            if (b.type !== 'ball') return
            if (synced && b.seq <= boundary) return reject(Error('Late replay'))
            if (b.seq !== ++last) return reject(Error('Replay gap or duplicate'))
            if (b.seq > boundary) max = Math.max(max, Date.now() - b.time)
            if (last === boundary + 4) {
              if (!synced) return reject(Error('Missing sync marker'))
              ws.close()
              resolve()
            }
          })
        })
    )
  )
  t.diagnostic('200 live deliveries, maximum local latency ' + max + 'ms')
  assert.ok(max < 1000)
})
