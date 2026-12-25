import { useEffect, useState } from 'react'
import { deliver } from '@krikbuzz/shared/cricketEngine.js'

export function useLive() {
  const [data, set] = useState(null)
  const [status, update] = useState('Connecting')

  useEffect(() => {
    let current, socket, timer, watchdog
    let generation = 0
    let delay = 500

    function disconnect() {
      generation++
      clearTimeout(timer)
      clearTimeout(watchdog)
      socket?.close()
    }

    function offline() {
      disconnect()
      update('Offline')
    }

    function retry() {
      disconnect()
      if (!navigator.onLine) return offline()
      update('Reconnecting')
      timer = setTimeout(connect, delay)
      delay = Math.min(10000, delay * 2)
    }

    async function connect() {
      disconnect()
      if (!navigator.onLine) return offline()
      const attempt = generation
      try {
        if (!current) {
          const response = await fetch('/api/matches/demo', { cache: 'no-store', signal: AbortSignal.timeout(10000) })
          if (!response.ok) throw Error('Match unavailable')
          const snapshot = await response.json()
          if (attempt !== generation) return
          current = snapshot
          set(current)
        }
        const url = new URL('/ws', window.location.href)
        url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
        url.search = '?matchId=demo&since=' + current.state.seq
        socket = new WebSocket(url)
        watchdog = setTimeout(retry, 10000)
        socket.onclose = e => {
          if (attempt !== generation) return
          if (e.code === 1008) current = null
          retry()
        }
        socket.onmessage = ({ data }) => {
          if (attempt !== generation) return
          clearTimeout(watchdog)
          watchdog = setTimeout(retry, 10000)
          const b = JSON.parse(data)
          if (b.type === 'commentary') {
            const balls = current.balls.map(ball => ball.seq === b.seq
              ? { ...ball, commentary: b.commentary, source: b.source } : ball)
            current = { ...current, balls }
            set(current)
            return
          }
          if (['chat', 'leaderboard', 'innings_summary'].includes(b.type)) {
            window.dispatchEvent(new CustomEvent('krikbuzz-event', { detail: b }))
            return
          }
          if (b.type === 'sync_complete') {
            if (b.seq !== current.state.seq) return retry()
            update('Live')
            delay = 500
            return
          }
          if (b.type !== 'ball' || b.seq <= current.state.seq) return
          if (b.seq !== current.state.seq + 1) return retry()
          const { state } = deliver(current.state, b.outcome)
          current = { state, balls: [b, ...(state.cycle === current.state.cycle ? current.balls : [])] }
          set(current)
        }
      } catch {
        if (attempt === generation) retry()
      }
    }

    window.addEventListener('offline', offline)
    window.addEventListener('online', connect)
    connect()
    return () => {
      disconnect()
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', connect)
    }
  }, [])
  return [data, status]
}
