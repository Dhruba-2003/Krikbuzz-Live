export const teams = ['India', 'Australia']
const rosters = [
  'Arjun Sharma,Rohan Gill,Dev Kapoor,Viraj Rao,Karan Patel,Anil Das,Manav Iyer,Ravi Shah,Ishaan Roy,Kabir Singh,Aman Verma',
  'Liam Parker,Jack Wells,Noah Brooks,Ethan Walker,Oliver Hayes,Harry Ward,Sam Foster,Alex Mitchell,Ben Hunter,Max Wilson,Tom Reid',
].map((s) => s.split(','))
function innings(team) {
  return {
    team,
    runs: 0,
    wickets: 0,
    legal: 0,
    extras: 0,
    pair: [0, 1],
    bowler: 0,
    recent: [],
    overs: [],
    bat: rosters[team].map((name) => ({ name, r: 0, b: 0, f: 0, s: 0 })),
    bowl: rosters[1 - team].slice(-5).map((name) => ({ name, b: 0, r: 0, w: 0 })),
  }
}
export function fresh(seq = 0, cycle = 1) {
  return { id: 'demo', teams, format: 'T20', seq, cycle, frames: [innings(0)] }
}
export const overs = (b) => Math.floor(b / 6) + '.' + (b % 6)
export const rate = (r, b) => (b ? ((r * 6) / b).toFixed(2) : '0.00')
export function sample() {
  let n = Math.random() * 100
  return n < 3
    ? 'Wd'
    : n < 5
      ? 'Nb'
      : n < 10
        ? 'W'
        : n < 40
          ? 0
          : n < 73
            ? 1
            : n < 82
              ? 2
              : n < 83
                ? 3
                : n < 94
                  ? 4
                  : 6
}
export function deliver(previous, outcome = sample()) {
  let state = previous.result ? fresh(previous.seq, previous.cycle + 1) : structuredClone(previous)
  if (state.frames.at(-1).done) state.frames.push(innings(1))
  const i = state.frames.at(-1),
    a = i.bat[i.pair[0]],
    bowler = i.bowl[i.bowler]
  if (i.freeHit && outcome === 'W') outcome = 0
  const legal = !['Nb', 'Wd'].includes(outcome),
    w = outcome === 'W',
    runs = legal ? Number(outcome) || 0 : 1
  const over = Math.floor(i.legal / 6) + 1,
    ball = (i.legal % 6) + 1
  if (!i.recent.length || i.recent.at(-1).over !== over) i.recent = []
  i.recent.push({ over, outcome })
  i.overs[over - 1] = (i.overs[over - 1] || 0) + runs
  i.runs += runs
  bowler.r += runs
  if (outcome !== 'Wd') a.b++
  if (!legal) {
    i.extras++
    if (outcome === 'Nb') i.freeHit = true
  } else {
    i.freeHit = false
    i.legal++
    bowler.b++
    if (w) {
      a.out = bowler.name
      bowler.w++
      i.wickets++
      if (i.wickets < 10) i.pair[0] = i.wickets + 1
    } else {
      a.r += runs
      if (runs === 4) a.f++
      if (runs === 6) a.s++
      if (runs % 2) i.pair.reverse()
    }
    if (i.legal % 6 === 0) {
      i.pair.reverse()
      i.bowler = over % 5
    }
  }
  const target = state.frames[0].runs + 1
  i.done = i.legal === 120 || i.wickets === 10 || !!(i.team && i.runs >= target)
  if (i.done && i.team)
    state.result =
      i.runs >= target
        ? 'Australia win by ' + (10 - i.wickets) + ' wickets'
        : target - 1 === i.runs
          ? 'Match tied'
          : 'India win by ' + (target - 1 - i.runs) + ' runs'
  state.seq++
  const event = {
    type: 'ball',
    matchId: 'demo',
    seq: state.seq,
    cycle: state.cycle,
    innings: i.team + 1,
    over,
    ball,
    outcome,
    runs,
    isLegal: legal,
    isWicket: w,
    extras: legal ? 0 : 1,
    batter: a.name,
    freeHitNext: Boolean(i.freeHit && !i.done),
    bowler: bowler.name,
    score: { runs: i.runs, wickets: i.wickets, overs: overs(i.legal), runRate: +rate(i.runs, i.legal) },
    time: Date.now(),
  }
  return { state, event }
}
