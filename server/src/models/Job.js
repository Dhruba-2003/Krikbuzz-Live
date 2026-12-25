import mongoose from 'mongoose'
const job = new mongoose.Schema({
  _id: String,
  kind: String,
  data: Object,
  attempts: { type: Number, default: 0 },
  due: Date,
})
job.index({ due: 1 })
export const Job = mongoose.model('Job', job)
export const Summary = mongoose.model(
  'Summary',
  new mongoose.Schema({
    _id: String,
    cycle: Number,
    innings: Number,
    summary: String,
    highlights: [String],
    source: String,
    seq: { type: Number, index: true },
  })
)
