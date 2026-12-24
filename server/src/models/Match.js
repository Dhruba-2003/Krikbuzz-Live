import mongoose from 'mongoose'

export const Match = mongoose.model('Match', new mongoose.Schema({
  _id: String,
  submissionCount: Number,
  state: { type: Object, required: true },
}))
