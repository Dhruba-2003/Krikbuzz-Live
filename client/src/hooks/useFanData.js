import { useEffect, useState } from 'react'
import { api } from '../services/api'

function mergeMessages(previous, incoming) {
  const unique = new Map([...previous, ...incoming].map(m => [m._id, m]))
  return [...unique.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(-60)
}

export function useFanData(user, live) {
  const token = user ? sessionStorage.getItem('token') : null
  const [messages, setMessages] = useState([])
  const [moderation, setModeration] = useState('')
  const [leaders, setLeaders] = useState([])
  const [picks, setPicks] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    let version = 0
    let lastSeq = -1
    setPicks([])
    if (!live) return

    async function refresh(board) {
      const request = ++version
      try {
        const [ranking, mine] = await Promise.all([
          board || api('/leaderboard'),
          token ? api('/predictions/me', token) : { predictions: [] },
        ])
        if (!active || request !== version) return
        setLeaders(ranking.leaderboard)
        setPicks(mine.predictions)
        setError('')
      } catch (e) {
        if (active) setError(e.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    function receive({ detail }) {
      if (detail.type === 'chat') setMessages(list => mergeMessages(list, [detail.message]))
      if (detail.type === 'leaderboard' && detail.seq > lastSeq) {
        lastSeq = detail.seq
        refresh(detail)
      }
    }

    window.addEventListener('krikbuzz-event', receive)
    setLoading(true)
    refresh()
    api('/chat').then(result => {
      if (!active) return
      setModeration(result.moderation)
      setMessages(list => mergeMessages(list, result.messages))
    }).catch(e => { if (active) setError(e.message) })

    return () => {
      active = false
      window.removeEventListener('krikbuzz-event', receive)
    }
  }, [live, token])

  function onPick(pick) {
    if (sessionStorage.getItem('token') !== token) return
    setPicks(list => [pick, ...list.filter(p => p._id !== pick._id)])
  }

  return { token, messages, moderation, leaders, picks, error, loading, onPick }
}
