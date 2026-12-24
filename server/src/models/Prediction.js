import mongoose from 'mongoose'
const schema = new mongoose.Schema(
  {
    userId: String,
    name: String,
    matchId: String,
    cycle: Number,
    innings: Number,
    over: Number,
    bucket: String,
    points: { type: Number, default: 0 },
    status: { type: String, default: 'pending' },
    actualRuns: Number,
  },
  { timestamps: true }
)
schema.index({ matchId: 1, cycle: 1, innings: 1, over: 1, userId: 1 }, { unique: true })
export const Prediction = mongoose.model('Prediction', schema)
