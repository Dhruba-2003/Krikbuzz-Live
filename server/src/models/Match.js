import mongoose from 'mongoose'

export const Match = mongoose.model('Match', new mongoose.Schema({
  _id: String,
  state: { type: Object, required: true },
}))
