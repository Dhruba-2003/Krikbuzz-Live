import WebSocket from 'ws'
import '../src/config/env.js'
const base = new URL(process.env.BASE_URL || 'http://localhost:' + (process.env.PORT || 4000)).origin
// Use the midpoint of the lowest round-trip sample. Keep raw readings visible too.
let rtt = Infinity, offset = 0
for (let i = 0; i < 8; i++) {
  const before = Date.now()
  const response = await fetch(base + '/api/health')
  const after = Date.now()
  await response.text()
  const stamp = Number(response.headers.get('x-server-time'))
  if (stamp && after - before < rtt) {
    rtt = after - before
    offset = Math.round(stamp - (before + after) / 2)
  }
}
console.log({ roundTripMs: rtt, serverMinusClientMs: offset })
const { state } = await (await fetch(base + '/api/matches/demo')).json()
const since = state.seq
const total = Number(process.env.BALLS || 122)
if (!Number.isSafeInteger(total) || total < 1) throw Error('BALLS must be a positive integer')
const latencies = []
const start = Date.now()
const timeout = setTimeout(
  () => {
    console.error('Missing events')
    process.exit(1)
  },
  total * 3100 + 5000
)
await Promise.all(
  Array.from(
    { length: 50 },
    () =>
      new Promise((resolve, reject) => {
        let last = since
        const ws = new WebSocket(base.replace(/^http/, 'ws') + '/ws?matchId=demo&since=' + since)
        ws.on('error', reject)
        ws.on('close', () => {
          if (last < since + total) reject(Error('Disconnected early'))
        })
        ws.on('message', (raw) => {
          const b = JSON.parse(raw)
          if (b.type !== 'ball') return
          if (++last !== b.seq) return reject(Error('Duplicate or gap'))
          latencies.push(Date.now() + offset - b.time)
          if (last === since + total) {
            ws.close()
            resolve()
          }
        })
      })
  )
)
clearTimeout(timeout)
// Resume behind the live cursor and verify the handoff to streaming.
const cursor = since + total
const resume = Math.max(0, cursor - 10)
await new Promise((resolve, reject) => {
  let last = resume
  let synced = false
  const ws = new WebSocket(base.replace(/^http/, 'ws') + '/ws?matchId=demo&since=' + resume)
  const timer = setTimeout(() => ws.terminate(), 10000)
  ws.on('error', reject)
  ws.on('close', () => {
    clearTimeout(timer)
    reject(Error('Replay disconnected before a live ball'))
  })
  ws.on('message', raw => {
    const event = JSON.parse(raw)
    if (event.type === 'sync_complete') {
      if (last < cursor) return reject(Error('Incomplete replay'))
      synced = true
    }
    if (event.type !== 'ball') return
    if (++last !== event.seq) return reject(Error('Replay duplicate or gap'))
    if (synced) {
      clearTimeout(timer)
      ws.close()
      resolve()
    }
  })
})
latencies.sort((a, b) => a - b)
const p = (n) => latencies[Math.ceil(latencies.length * n) - 1]
console.log({
  seconds: (Date.now() - start) / 1000,
  clients: 50,
  events: latencies.length,
  p50: p(0.5),
  p95: p(0.95),
  p99: p(0.99),
  max: p(1),
  rawMax: p(1) - offset,
})
if (p(1) >= 1000 || latencies[0] < 0) process.exitCode = 1
