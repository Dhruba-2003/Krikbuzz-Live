import mongoose from 'mongoose'
export const Ball = mongoose.model(
  'Ball',
  new mongoose.Schema(
    { seq: { type: Number, unique: true }, matchId: String, cycle: { type: Number, index: true } },
    { strict: false, versionKey: false }
  )
)
