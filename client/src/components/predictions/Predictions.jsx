import { Trophy, Target, Check } from 'lucide-react'
import { useState } from 'react'
import { upcoming, buckets } from '@krikbuzz/shared/predictions.js'
import { api } from '../../services/api'
export function Predictions({ fan, s, account, show, live, history }) {
  const next = upcoming(s)
  const selected =
    next &&
    fan.picks.find((p) => p.cycle === next.cycle && p.innings === next.innings && p.over === next.over)
  const [pending, set] = useState(false),
    [error, warn] = useState('')
  async function choose(bucket) {
    if (!account) return show()
    set(true)
    warn('')
    try {
      fan.onPick(await api('/predictions', fan.token, { ...next, bucket }))
    } catch (e) {
      warn(e.message)
    } finally {
      set(false)
    }
  }
  return (
    <section className="box prediction">
      <h2>
        <Target />
        Predict the next over
      </h2>
      {next ? (
        <div className="pick">
          <div>
            {next.innings === 1 ? 'India' : 'Australia'} · Over {next.over}{' '}
            <span>{selected ? 'Locked' : 'Runs including extras'}</span>
          </div>
          <div className="choices">
            {buckets.map((b) => (
              <button
                key={b}
                disabled={!live || fan.loading || pending || !!selected}
                aria-pressed={selected?.bucket === b}
                onClick={() => choose(b)}
              >
                {selected?.bucket === b && <Check size={16} />}
                {b.replace('-', '–')}
              </button>
            ))}
          </div>
          <small>
            {!live
              ? 'Picks paused until you reconnect.'
              : selected
                ? 'Pick saved. Results at the end of the over.'
                : account
                  ? 'Exact bucket +10 pts · Adjacent bucket +3 pts'
                  : 'Sign in to play · Earn up to 10 points per over'}
          </small>
        </div>
      ) : (
        <p>Next round opens at the match result.</p>
      )}
      {error && <p role="alert">{error}</p>}
      {!history && <button className="link" onClick={fan.openBoard}>Leaderboard and picks</button>}
      {history && account && (
        <>
          <h2>Your picks</h2>
          {!fan.picks.length && <p>Choose a run range to make your first pick.</p>}
          {fan.picks.map((p) => (
            <p className="spread" key={p._id}>
              #{p.cycle} · {p.innings === 1 ? 'IND' : 'AUS'} over {p.over} · {p.bucket}
              <b>{p.status === 'settled' ? p.actualRuns + ' runs · +' + p.points : p.status}</b>
            </p>
          ))}
        </>
      )}
    </section>
  )
}
export function Leaderboard({ fan, account }) {
  return (
    <section className="box standings">
      <h2>
        <Trophy />
        Leaderboard
      </h2>
      {fan.loading ? <p>Loading rankings...</p> : !fan.leaders.length ? (
        <p>Rankings appear after the first predicted over ends.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Fan</th>
              <th>Correct</th>
              <th>Accuracy</th>
              <th>Pts</th>
            </tr>
          </thead>
          <tbody>
            {fan.leaders.map((a, k) => (
              <tr key={a.userId}>
                <td>
                  {k + 1}. {a.name}
                  {a.userId === account?.id ? ' (you)' : ''}
                </td>
                <td>
                  {a.correct}/{a.count}
                </td>
                <td>{Math.round((a.correct / a.count) * 100)}%</td>
                <td>{a.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
