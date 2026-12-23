import { WebSocketServer } from 'ws'
import { setTimeout as wait } from 'node:timers/promises'
import { Ball } from '../models/Ball.js'
export function attachHub(server, getState) {
  const hub = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 })
  function send(ws, data) {
    if (ws.readyState !== 1) return
    if (ws.bufferedAmount > 4000000) return ws.terminate()
    ws.send(data)
  }
  hub.on('connection', async (ws, req) => {
    const q = new URL(req.url, 'http://localhost').searchParams
    const since = Number(q.get('since'))
    if (q.get('matchId') !== 'demo' || !Number.isSafeInteger(since) || since < 0 || since > getState().seq)
      return ws.close(1008, 'Invalid cursor or match')
    const boundary = getState().seq
    ws.queue = []
    ws.alive = true
    ws.on('pong', () => (ws.alive = true))
    ws.on('error', () => ws.terminate())
    try {
      if (since < boundary)
        for await (const b of Ball.find({ matchId: 'demo', seq: { $gt: since, $lte: boundary } }, '-_id')
          .sort({ seq: 1 })
          .lean()
          .cursor()) {
          while (ws.readyState === 1 && ws.bufferedAmount > 512000) await wait(10)
          if (ws.readyState !== 1) return
          send(ws, JSON.stringify(b))
        }
      for (const data of ws.queue) send(ws, data)
      ws.queue = null
      send(ws, JSON.stringify({ type: 'sync_complete', seq: getState().seq }))
    } catch {
      ws.terminate()
    }
  })
  const heartbeat = setInterval(() => {
    for (const ws of hub.clients) {
      if (!ws.alive) ws.terminate()
      else {
        ws.alive = false
        ws.ping()
      }
    }
  }, 25000)
  function close() {
    clearInterval(heartbeat)
    for (const ws of hub.clients) ws.terminate()
    hub.close()
  }
  function broadcast(event) {
    const data = JSON.stringify(event)
    for (const ws of hub.clients)
      if (ws.queue && ws.queue.length >= 512) ws.terminate()
      else if (ws.queue) ws.queue.push(data)
      else send(ws, data)
  }
  return { broadcast, close }
}
