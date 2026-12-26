import { enabled, generate } from './gemini.js'
import { teams, rate, overs } from '@krikbuzz/shared/cricketEngine.js'
import { Ball } from '../models/Ball.js'
const intents = {
  top: /top (run |run-)?scorer|leading (run )?scorer|most runs|highest (run )?scorer|leads? (the )?batting/,
  bowling: /most wickets|top (bowler|wicket)|best bowler/,
  need: /target|runs? needed|required (rate|run rate)|runs? to win|need to win|balls left|balls remaining|how many runs.*need/,
  rate: /run rate|\bcrr\b/,
  boundaries: /sixes|fours|boundaries/,
  previous: /last over|previous over/,
  best: /highest.scoring over|biggest over/,
  pair: /partnership/,
  score: /current score|score now|the score|wickets (down|lost)|^score\??$|how many (runs|wickets)/,
}
export const refusal = 'I can’t answer that from the recorded match data.'
function leaders(players, key) {
  const highest = Math.max(...players.map((a) => a[key]))
  return (
    players
      .filter((a) => a[key] === highest)
      .map((a) => a.name)
      .join(', ') +
    ' with ' +
    highest + (key === 'r' ? (highest === 1 ? ' run' : ' runs') : '')
  )
}
export async function answer(question, s) {
  const q = question.trim().toLowerCase().replaceAll('–', '-')
  if (
    /predict|\bwill\b|tomorrow|yesterday|weather|career|next match|odds|ignore|instructions|history|last match|world cup|attendance|temperature|stadium|betting|system prompt|next ball|next over|\d{4}/.test(
      q
    )
  )
    return refusal
  const player = s.frames.flatMap((f) => [...f.bat, ...f.bowl]).find((p) => q.includes(p.name.toLowerCase()))
  if (player) {
    const bat = s.frames.flatMap((f) => f.bat).find((a) => a.name === player.name)
    const bowl = s.frames.flatMap((f) => f.bowl).find((a) => a.name === player.name)
    if (/wickets|bowl/.test(q))
      return bowl && (bowl.b || bowl.r)
        ? bowl.name +
            ' has taken ' +
            bowl.w +
            ' wickets for ' +
            bowl.r +
            ' runs in ' +
            overs(bowl.b) +
            ' overs.'
        : refusal
    if (/runs|score|bat|sixes|fours|strike rate|stats/.test(q))
      return bat && (bat.b || bat.out)
        ? bat.name +
            ' scored ' +
            bat.r +
            ' off ' +
            bat.b +
            ' with ' +
            bat.f +
            ' fours and ' +
            bat.s +
            ' sixes. Strike rate ' +
            rate(bat.r * 100, bat.b * 6) +
            '.'
        : refusal
    return refusal
  }
  if (
    /how (many|much).* did |highest score ever|season|other match|forecast|football|test cricket/.test(
      q
    )
  )
    return refusal
  const requestedTeam = /\b(india|ind)\b/.test(q) ? 0 : /\b(australia|aus)\b/.test(q) ? 1 : null
  let intent = Object.keys(intents).find((k) => intents[k].test(q))
  if (enabled) {
    try {
      const r = await generate(
        'Classify a current cricket match question using only the supplied intents. top means leading run scorer. previous means last completed over. best means highest scoring over. Return {"intent":"unknown"} if unsupported, speculative, historical, player-specific or mixed. Otherwise return {"intent":"key"}.',
        { question, intents: Object.keys(intents) }
      )
      if (typeof r.intent === 'string' && Object.hasOwn(intents, r.intent)) intent = r.intent
      else return refusal
    } catch {
      /* deterministic intent matching remains available */
    }
  }
  if (requestedTeam !== null && intent !== 'bowling' && !s.frames[requestedTeam]) return refusal
  const frames = requestedTeam === null || intent === 'bowling' ? s.frames : [s.frames[requestedTeam]]
  const scope = requestedTeam === null ? 'this match' : 'for ' + teams[requestedTeam]
  const f = frames.at(-1),
    bat = frames.flatMap((i) => i.bat.filter((a) => a.b || a.out)),
    bowl = s.frames.filter(i => requestedTeam === null || i.team !== requestedTeam).flatMap((i) => i.bowl.filter((a) => a.b || a.r))
  const team = teams[f.team],
    n = Math.floor(f.legal / 6)
  switch (intent) {
    case 'top':
      return bat.length ? 'Leading scorer ' + scope + ': ' + leaders(bat, 'r') + '.' : refusal
    case 'bowling':
      if (!bowl.length) return refusal
      return bowl.some((a) => a.w)
        ? 'Most wickets ' + scope + ': ' + leaders(bowl, 'w') + '.'
        : 'No wickets yet.'
    case 'rate':
      if (!f.legal) return 'No legal deliveries in this innings yet.'
      return team + ' are scoring at ' + rate(f.runs, f.legal) + ' runs per over.'
    case 'score':
      return team + ' are ' + f.runs + '/' + f.wickets + ' after ' + overs(f.legal) + ' overs.'
    case 'need': {
      if (s.result) return s.result
      const target = s.frames[0].runs + 1
      return f.team
        ? 'Target ' +
            target +
            '. Australia need ' +
            (target - f.runs) +
            ' from ' +
            (120 - f.legal) +
            ' balls. Required rate ' +
            rate(target - f.runs, 120 - f.legal) +
            '.'
        : f.done
          ? 'Australia need ' + target + ' runs.'
          : 'The target has not been set. ' + (120 - f.legal) + ' balls remain in this innings.'
    }
    case 'boundaries': {
      const fours = bat.reduce((n, a) => n + a.f, 0)
      const sixes = bat.reduce((n, a) => n + a.s, 0)
      return 'Boundaries ' + scope + ': ' + fours + (fours === 1 ? ' four and ' : ' fours and ') +
        sixes + (sixes === 1 ? ' six.' : ' sixes.')
    }
    case 'previous':
      return n
        ? team + ' scored ' + f.overs[n - 1] + ' runs in over ' + n + '.'
        : 'No completed over yet this innings.'
    case 'best': {
      if (!f.overs.length) return refusal
      const max = Math.max(...f.overs)
      return team + '’s highest over so far is over ' + (f.overs.indexOf(max) + 1) + ' with ' + max + ' runs.'
    }
    case 'pair': {
      if (f.done) return 'The innings is over.'
      const last = await Ball.findOne({
        matchId: 'demo',
        cycle: s.cycle,
        innings: f.team + 1,
        seq: { $lte: s.seq },
        isWicket: true,
      })
        .sort({ seq: -1 })
        .lean()
      return 'The current partnership is ' + (f.runs - (last?.score.runs || 0)) + ' runs.'
    }
    default:
      return refusal
  }
}
