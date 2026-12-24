export const buckets = ['0-5', '6-10', '11+']
export function upcoming(s) {
  const f = s.frames.at(-1)
  if (s.result) return { cycle: s.cycle + 1, innings: 1, over: 1 }
  if (f.done || f.overs.length === 20) return f.team ? null : { cycle: s.cycle, innings: 2, over: 1 }
  return { cycle: s.cycle, innings: f.team + 1, over: f.overs.length + 1 }
}
export function points(bucket, runs) {
  const actual = runs <= 5 ? 0 : runs <= 10 ? 1 : 2
  return [10, 3, 0][Math.abs(actual - buckets.indexOf(bucket))]
}
