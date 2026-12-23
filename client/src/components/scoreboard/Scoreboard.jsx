import Stadium from './Stadium'
import { ChartNoAxesColumn } from 'lucide-react'
import { overs, rate } from '@krikbuzz/shared/cricketEngine.js'
const names = ['IND', 'AUS']
export function Flag({ team }) {
  return team ? (
    <svg viewBox="0 0 60 40" className="flag">
      <rect width="60" height="40" fill="#122d85" />
      <path d="M0 0L30 20M0 20L30 0M15 0V20M0 10H30" stroke="white" strokeWidth="5" />
      <path d="M0 0L30 20M0 20L30 0M15 0V20M0 10H30" stroke="#e4324a" strokeWidth="2.5" />
      {[
        [15, 30, 7],
        [45, 7, 4],
        [36, 17, 4],
        [54, 13, 4],
        [45, 32, 4],
        [49, 22, 2],
      ].map(([x, y, r]) => (
        <path
          key={x + ',' + y}
          transform={'translate(' + x + ',' + y + ') scale(' + r + ')'}
          fill="white"
          d="M0 -1L.23 -.4 .9 -.55 .5 0 1 .35 .35 .35 .45 1 0 .55 -.45 1 -.35 .35 -1 .35 -.5 0 -.9 -.55 -.23 -.4Z"
        />
      ))}
    </svg>
  ) : (
    <svg className="flag" viewBox="0 0 60 40">
      <path fill="#ff9933" d="M0 0H60V40H0Z" />
      <path fill="#fff" d="M0 13H60V27H0Z" />
      <path fill="#138808" d="M0 27H60V40H0Z" />
      <circle cx="30" cy="20" r="5.8" stroke="navy" fill="none" />
      {Array.from({ length: 12 }, (_, k) => (
        <path
          key={k}
          d="M30 14V26"
          transform={'rotate(' + k * 15 + ' 30 20)'}
          stroke="navy"
          strokeWidth=".36"
        />
      ))}
    </svg>
  )
}
export function Chip({ v }) {
  return <b className={'chip c' + v}>{v === 0 ? '•' : (v ?? '')}</b>
}
export function Hero({ s, i, status }) {
  let other = s.frames[1 - i.team],
    left = s.frames[0].runs + 1 - i.runs
  return (
    <section className="hero">
      <div className="scene">
        <Stadium />
        <div className="line">
          <strong className={'live ' + (status === 'Live' ? '' : 'idle')} role="status">
            ● {status}
          </strong>{' '}
          T20 International <span>·</span> {i.team ? '2nd' : '1st'} innings
        </div>
        <div className="score">
          <Flag team={i.team} />
          {names[i.team]}{' '}
          <b aria-live="polite">
            {i.runs}/{i.wickets}
          </b>
          <small>({overs(i.legal)} ov)</small>
        </div>
        <div className="other">
          <Flag team={1 - i.team} />
          {names[1 - i.team]}{' '}
          <span>
            {other ? other.runs + '/' + other.wickets + ' (' + overs(other.legal) + ' ov)' : 'Yet to bat'}
          </span>
        </div>
        <div className="metrics">
          CRR <b>{rate(i.runs, i.legal)}</b>
          {i.team === 1 && !i.done && (
            <>
              RRR <b>{rate(left, 120 - i.legal)}</b>Target <b>{s.frames[0].runs + 1}</b>
            </>
          )}
        </div>
        <p>
          {s.result ||
            (i.done
              ? 'Innings break · Australia need ' + (i.runs + 1) + ' to win'
              : i.team
                ? 'Australia need ' + left + ' runs from ' + (120 - i.legal) + ' balls'
                : 'Australia won the toss and chose to bowl')}
        </p>
      </div>
      <div className="strip">
        This over{' '}
        <div>
          {i.recent.map((b, k) => (
            <Chip key={k} v={b.outcome} />
          ))}
          {Array.from(
            { length: 6 - i.recent.filter((b) => !['Wd', 'Nb'].includes(b.outcome)).length },
            (_, k) => (
              <Chip key={'x' + k} />
            )
          )}
        </div>
        <strong>{i.overs.at(-1)} runs</strong>
      </div>
    </section>
  )
}
export function Figures({ i, full }) {
  const bat = full
    ? i.bat.filter((a) => a.b || a.out || i.pair.includes(i.bat.indexOf(a)))
    : i.pair.map((k) => i.bat[k]).filter(Boolean)
  return (
    <>
      <table>
        <thead>
          <tr>
            {['Batter', 'R', 'B', '4s', '6s', 'SR'].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bat.map((a) => (
            <tr key={a.name}>
              <td>
                {a.name}
                {!i.done && a === i.bat[i.pair[0]] && <em> *</em>}
                {full && <small>{a.out ? 'b ' + a.out : 'not out'}</small>}
              </td>
              <td>{a.r}</td>
              <td>{a.b}</td>
              <td>{a.f}</td>
              <td>{a.s}</td>
              <td>{a.b ? ((a.r * 100) / a.b).toFixed(2) : '0.00'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {full && (
        <p>
          Extras {i.extras} · Total {i.runs}/{i.wickets} ({overs(i.legal)} ov)
        </p>
      )}
      <table>
        <thead>
          <tr>
            {['Bowler', 'O', 'R', 'W', 'Econ'].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(full
            ? i.bowl.filter((a) => a.b || a.r)
            : [i.bowl[i.done ? (i.overs.length - 1) % 5 : i.bowler]]
          ).map((a) => (
            <tr key={a.name}>
              <td>{a.name}</td>
              <td>{overs(a.b)}</td>
              <td>{a.r}</td>
              <td>{a.w}</td>
              <td>{rate(a.r, a.b)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
export function Graph({ i }) {
  let max = Math.max(...i.overs, 12)
  return (
    <section className="box graph">
      <h2>
        <ChartNoAxesColumn />
        Runs per over
      </h2>
      <div className="bars">
        {Array.from({ length: 20 }, (_, k) => (
          <div key={k} title={'Over ' + (k + 1)}>
            <b style={{ height: (100 * (i.overs[k] || 0)) / max + '%' }}>
              <span>{i.overs[k]}</span>
            </b>
            <small>{k + 1}</small>
          </div>
        ))}
      </div>
    </section>
  )
}
