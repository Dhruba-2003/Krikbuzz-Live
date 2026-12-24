import { useRef, useState, useEffect } from 'react'
import { MessagesSquare, Send } from 'lucide-react'
import { api } from '../../services/api'
export function Conversation({ account, fan, show, live }) {
  const [value, input] = useState(''),
    [busy, set] = useState(false),
    [error, warn] = useState(''),
    [unread, mark] = useState(false)
  const room = useRef(),
    follow = useRef(true)
  const list = fan.messages
  function bottom() {
    const el = room.current
    if (!el) return
    el.scrollTop = el.scrollHeight
    follow.current = true
    mark(false)
  }
  useEffect(() => {
    if (follow.current) bottom()
    else mark(true)
  }, [list.at(-1)?._id])
  async function submit(text) {
    if (!text.trim() || busy || !live) return
    if (!account) return show()
    set(true)
    warn('')
    try {
      await api('/chat', fan.token, { text })
      input('')
      bottom()
    } catch (e) {
      warn(e.message)
    } finally {
      set(false)
    }
  }
  const placeholder = 'Write a message'
  return (
    <section className="box conversation">
      <h2><MessagesSquare /> Fan chat</h2>
      <div
        ref={room}
        role="log"
        aria-live="polite"
        className="room"
        onScroll={(e) => {
          const el = e.currentTarget
          follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 30
          if (follow.current) mark(false)
        }}
      >
        {!list.length && (
          <div className="welcome">
            Start the conversation. Keep it friendly.
          </div>
        )}
        {list.map((m) => (
          <div key={m._id} className="message">
            <b>{m.name}</b>{' '}
            <small>
              {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </small>
            <div>{m.text}</div>
          </div>
        ))}
      </div>
      {unread && (
        <button className="link" onClick={bottom}>
          New messages ↓
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      {!account ? (
        <button className="link" onClick={() => show()}>
          Sign in to chat
        </button>
      ) : (
        <form
          className="compose"
          onSubmit={(e) => {
            e.preventDefault()
            submit(value)
          }}
        >
          <input
            aria-label={placeholder}
            placeholder={live ? placeholder : 'Waiting for connection'}
            value={value}
            onChange={(e) => input(e.target.value)}
            disabled={!live || fan.moderation === 'unavailable' || busy}
            maxLength="300"
          />
          <button className="primary" aria-label="Send" disabled={!live || fan.moderation === 'unavailable' || busy || !value.trim()}>
            <Send size={18} />
          </button>
        </form>
      )}
      <small className="hint">
        {busy ? 'Checking message...' : (
          <>
            {fan.moderation === 'local' && 'Local moderation \u00b7 '}
            {fan.moderation === 'unavailable' && 'Moderation unavailable \u00b7 '}
            {value.length}/300 &middot; 5 messages per 10 seconds
          </>
        )}
      </small>
    </section>
  )
}
