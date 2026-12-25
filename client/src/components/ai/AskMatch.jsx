import { useState } from 'react'
import { Send, Sparkles } from 'lucide-react'
import { api } from '../../services/api'

const examples = ['Who is the top scorer?', 'How many sixes?', 'Last over?', 'Current partnership?']

export function AskMatch({ live }) {
  const [question, setQuestion] = useState('')
  const [answers, setAnswers] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function ask(text) {
    if (!live || busy || !text.trim()) return
    setBusy(true)
    setError('')
    try {
      const result = await api('/ask', null, { question: text.trim() })
      setAnswers(previous => [{ ...result, question: text }, ...previous].slice(0, 10))
      setQuestion('')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="box ask">
      <h2><Sparkles /> Ask the match</h2>
      <div className="suggestions">
        {examples.map(text => (
          <button key={text} disabled={!live || busy} onClick={() => ask(text)}>{text}</button>
        ))}
      </div>
      <form className="compose" onSubmit={e => { e.preventDefault(); ask(question) }}>
        <input value={question} onChange={e => setQuestion(e.target.value)}
          aria-label="Match question" placeholder="Ask about this match" maxLength={300} disabled={!live || busy} />
        <button className="primary" aria-label="Ask question" disabled={!live || busy || !question.trim()}>
          <Send size={18} />
        </button>
      </form>
      <small className="hint" role="status">
        {!live ? 'Reconnect to ask a question.' : busy ? 'Checking the scorecard…' : 'Answers use this match’s recorded deliveries.'}
      </small>
      {error && <p role="alert">{error}</p>}
      <div aria-live="polite" aria-relevant="additions">
        {answers.map((a, i) => (
          <div className="message" key={a.seq + '-' + (answers.length - i)}>
            <b>{a.question}</b> <small>Ball #{a.seq}</small>
            <div>{a.answer}</div>
          </div>
        ))}
      </div>
    </section>
  )
}
