import { useState } from 'react'
import { MessagesSquare } from 'lucide-react'
import { Chip } from '../scoreboard/Scoreboard'
export function feedText(b) {
  return (
    {
      W: 'OUT! Bowled by ' + b.bowler + '.',
      Wd: 'Wide, one extra.',
      Nb: b.freeHitNext ? 'No ball, one extra. Free hit to follow.' : 'No ball, one extra.',
      0: 'No run.',
      4: 'FOUR! Boundary for ' + b.batter + '.',
      6: 'SIX! ' + b.batter + ' adds six.',
    }[b.outcome] || b.runs + ' run' + (b.runs === 1 ? '' : 's') + '.'
  )
}
export function Feed({ balls }) {
  const [filter, change] = useState('All balls')
  const list = balls.filter(
    (b) => filter === 'All balls' || (filter === 'Wickets' ? b.isWicket : b.runs >= 4)
  )
  return (
    <section className="box feed">
      <h2>
        <MessagesSquare />
        Commentary
        <select aria-label="Filter deliveries" value={filter} onChange={(e) => change(e.target.value)}>
          <option>All balls</option>
          <option>Boundaries</option>
          <option>Wickets</option>
        </select>
      </h2>
      {!list.length && <p>No matching deliveries yet.</p>}
      {list.map((b) => (
        <article key={b.seq}>
          <strong title={b.innings === 1 ? 'India' : 'Australia'}>
            <small>{b.innings === 1 ? 'IND' : 'AUS'}</small>
            {b.over - 1}.{b.ball}
          </strong>
          <Chip v={b.outcome} />
          <div>
            {b.bowler} to {b.batter}
            <small>{b.source === 'gemini' && <b>AI · </b>}{b.commentary || feedText(b)}</small>
          </div>
        </article>
      ))}
    </section>
  )
}
