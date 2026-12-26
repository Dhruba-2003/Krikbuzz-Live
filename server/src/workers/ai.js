import { Job, Summary } from '../models/Job.js'
import { Ball } from '../models/Ball.js'
import { enabled, generate } from '../services/gemini.js'
import { phrases, highlights } from '../services/highlights.js'
export async function queueJobs(s, b, session) {
  let recap
  const jobs = []
  if (enabled) jobs.push({ _id: 'ball-' + b.seq, kind: 'ball', data: b, due: new Date() })
  if (s.frames.at(-1).done) {
    const info = highlights(s)
    recap = { ...info, highlights: info.highlights.slice(0, 3) }
    await Summary.create([recap], { session })
    if (enabled) jobs.push({ _id: 'summary-' + b.seq, kind: 'summary', data: info, due: new Date(0) })
  }
  if (jobs.length) await Job.insertMany(jobs, { session })
  return recap
}
export async function compose(job, patterns) {
  const b = job.data
  if (job.kind === 'ball') {
    const options = phrases(b)
    // Cache only index pairs. No player, score, commentary or prompt is shared across balls.
    const key = JSON.stringify([options.open, options.close.length, b.ball === 6, b.innings])
    const cached = patterns?.get(key)
    const choice = cached || await generate(
      'Write a one-line cricket call using only the supplied facts. Compose it by selecting the most fitting zero-based opening and closing fragment indexes. Return {"open":0,"close":0} with your chosen indexes.',
      { ball: b, options }
    )
    if (
      !Number.isInteger(choice.open) ||
      !options.open[choice.open] ||
      !Number.isInteger(choice.close) ||
      !options.close[choice.close]
    )
      throw Error('Invalid fragments')
    if (!cached) patterns?.set(key, { open: choice.open, close: choice.close })
    return {
      commentary: options.open[choice.open] + ' ' + options.close[choice.close],
      source: 'gemini',
      reusedPattern: Boolean(cached),
    }
  }
  const result = await generate(
    'Edit the innings recap. Choose exactly three distinct highlights in order of importance by zero-based index and select one highlight to lead the summary. Return {"order":[0,1,2],"lead":0}.',
    b
  )
  if (
    !Array.isArray(result.order) ||
    result.order.length !== 3 ||
    new Set(result.order).size !== 3 ||
    ![...result.order, result.lead].every((i) => Number.isInteger(i) && b.highlights[i])
  )
    throw Error('Invalid facts')
  return {
    summary: b.summary + ' ' + b.highlights[result.lead],
    highlights: result.order.map((k) => b.highlights[k]),
    source: 'gemini',
  }
}
export function worker(broadcast) {
  if (!enabled) return () => {}
  let stopped = false
  const patterns = new Map()
  async function run() {
    if (stopped) return
    let job
    try {
      job = await Job.findOneAndUpdate(
        { due: { $lte: new Date() }, attempts: { $lt: 5 } },
        { $set: { due: new Date(Date.now() + 30000) }, $inc: { attempts: 1 } },
        { sort: { due: 1 }, returnDocument: 'after' }
      )
      if (!job) return
      const update = await compose(job, patterns)
      if (job.kind === 'ball') {
        await Ball.updateOne({ seq: job.data.seq }, { $set: update })
        broadcast({ type: 'commentary', seq: job.data.seq, ...update })
      } else {
        await Summary.updateOne({ _id: job.data._id }, { $set: update })
        broadcast({ type: 'innings_summary', ...job.data, ...update })
      }
      await Job.deleteOne({ _id: job._id })
    } catch (e) {
      console.warn('AI job unavailable', job?._id, e.name)
    } finally {
      if (!stopped) setTimeout(run, job ? 150 : 800).unref()
    }
  }
  run()
  run()
  return () => { stopped = true }
}
