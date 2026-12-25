import { teams, overs } from '@krikbuzz/shared/cricketEngine.js'
export function highlights(state) {
  const f = state.frames.at(-1)
  const batter = f.bat.filter((a) => a.b || a.out).reduce((a, b) => (a.r >= b.r ? a : b), f.bat[0])
  const bowler = f.bowl.filter((a) => a.b || a.r).sort((a, b) => b.w - a.w || b.b - a.b)[0]
  const peak = Math.max(...f.overs)
  return {
    _id: state.cycle + '-' + (f.team + 1),
    seq: state.seq,
    cycle: state.cycle,
    innings: f.team + 1,
    source: 'recorded',
    summary:
      teams[f.team] +
      ' finished on ' +
      f.runs +
      '/' +
      f.wickets +
      ' in ' +
      overs(f.legal) +
      ' overs. ' +
      (state.result || 'Australia need ' + (f.runs + 1) + ' to win.'),
    highlights: [
      batter.name + ' scored ' + batter.r + ' off ' + batter.b + '.',
      'Over ' + (f.overs.indexOf(peak) + 1) + ' produced ' + peak + ' runs.',
      bowler.name + ' took ' + bowler.w + ' wickets for ' + bowler.r + ' runs.',
      'Extras contributed ' + f.extras + ' runs.',
    ],
  }
}
export function phrases(b) {
  const fact = {
    W: ['Bowled!', 'Wicket!', 'The stumps are hit.'],
    Wd: ['Wide.', 'One extra for a wide.'],
    Nb: b.freeHitNext ? ['No ball.', 'No ball, free hit next.'] : ['No ball.', 'An extra for a no-ball.'],
    0: ['Dot ball.', 'No run.'],
    1: ['A single.', 'One run.'],
    2: ['Two runs.', 'A pair of runs.'],
    3: ['Three runs.', 'Three added.'],
    4: ['Four!', 'A boundary for four.'],
    6: ['Six!', 'A maximum!'],
  }[b.outcome]
  return {
    open: fact,
    close: [
      b.bowler + ' to ' + b.batter + '.',
      b.score.runs + '/' + b.score.wickets + ' after ' + b.score.overs + ' overs.',
      'The score moves to ' + b.score.runs + '/' + b.score.wickets + '.',
    ].slice(0, b.runs ? 3 : 2),
  }
}
