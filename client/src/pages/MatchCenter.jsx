import { AskMatch } from '../components/ai/AskMatch'
import { Summaries } from '../components/ai/Summaries'
import { Predictions, Leaderboard } from '../components/predictions/Predictions'
import { Conversation } from '../components/chat/Conversation'
import { useFanData } from '../hooks/useFanData'
import { Radio, Activity, ChevronRight, MapPin } from 'lucide-react'
import { teams } from '@krikbuzz/shared/cricketEngine.js'
import { useLive } from '../hooks/useLiveMatch'
import { Feed } from '../components/commentary/Feed'
import { Hero, Figures, Graph, Flag, Chip } from '../components/scoreboard/Scoreboard'

export function MatchCenter({ tab, go, user, show }) {
  const [data, status] = useLive()
  const live = status === 'Live'
  const fan = useFanData(user, live)
  const controls = { account: user, show, live, fan: { ...fan, openBoard: () => go(3) } }
  const s = data?.state
  const i = s?.frames.at(-1)
  return (
    <main className="wrap">
        <div className="title">
          <h1>
            India <span>vs</span> Australia
          </h1>
          <small>
            <MapPin size={15} /> Wankhede Stadium, Mumbai
          </small>
          <label>Simulated match</label>
        </div>
        {!s ? (
          <p role="status">{status === 'Offline' ? 'Offline. Open the match online once to save a scorecard.' : status + ' to the match…'}</p>
        ) : (
          <>
            <div className="grid">
              <div>
                {!live && (
                  <p role="status" className="saved-score">
                    {status} · Last delivery at {new Date(data.balls[0]?.time ?? data.saved).toLocaleString()}
                  </p>
                )}
                <Hero s={s} i={i} status={status} />
                {fan.error && <p className="notice" role="alert">{fan.error}</p>}
                {tab === 0 && <Summaries live={live} />}
                {tab === 3 && (
                  <>
                    <Leaderboard {...controls} />
                    <Predictions {...controls} s={s} history />
                  </>
                )}
                {tab === 5 && <AskMatch live={live} key={s.cycle} />}
                {tab === 4 && <Conversation {...controls} />}
                {tab >= 3 ? null : tab === 0 ? (
                  <Feed balls={data.balls} />
                ) : (
                  s.frames
                    .slice()
                    .reverse()
                    .map((f) => (
                      <section className="box" key={f.team}>
                        <h2>
                          <Flag team={f.team} />
                          {teams[f.team]} · {f.runs}/{f.wickets}
                        </h2>
                        {tab === 1 ? (
                          <Figures i={f} full />
                        ) : (
                          f.overs
                            .map((r, k) => (
                              <div className="strip" key={k}>
                                Over {k + 1}
                                <div>
                                  {data.balls
                                    .filter((b) => b.innings === f.team + 1 && b.over === k + 1)
                                    .reverse()
                                    .map((b) => (
                                      <Chip v={b.outcome} key={b.seq} />
                                    ))}
                                </div>
                                <strong>{r} runs</strong>
                              </div>
                            ))
                            .reverse()
                        )}
                      </section>
                    ))
                )}
              </div>
              <aside>
                <section className="box">
                  <h2>
                    <Activity />
                    Live scorecard
                  </h2>
                  <Figures i={i} />
                  <button className="link" onClick={() => go(tab === 1 ? 0 : 1)}>
                    {tab === 1 ? 'Live commentary' : 'Full scorecard'}
                    <ChevronRight size={16} />
                  </button>
                </section>
                {tab !== 3 && <Predictions {...controls} s={s} />}
                <Graph i={i} />
                <section className="box info">
                  <h2>
                    <Radio />
                    Match info
                  </h2>
                  <p>
                    Format <b>Twenty20 · 20 overs</b>
                  </p>
                  <p>
                    Toss <b>Australia, elected to bowl</b>
                  </p>
                  <p>
                    Venue <b>Wankhede Stadium</b>
                  </p>
                  {status === 'Live' && user?.role === 'admin' && (
                    <button
                      className="link"
                      onClick={async () => {
                        const r = await fetch('/api/matches/demo/simulate', {
                          method: 'POST',
                          headers: { Authorization: 'Bearer ' + sessionStorage.getItem('token') },
                        }).catch(() => null)
                        if (!r?.ok) alert('Sign in again to simulate.')
                      }}
                    >
                      Simulate delivery
                    </button>
                  )}
                </section>
              </aside>
            </div>
          </>
        )}
      </main>
  )
}
