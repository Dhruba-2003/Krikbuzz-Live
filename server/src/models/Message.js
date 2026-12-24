import mongoose from 'mongoose'
const schema = new mongoose.Schema(
  { matchId: String, userId: String, name: String, text: String },
  { timestamps: true }
)
schema.index({ matchId: 1, _id: -1 })
export const Message = mongoose.model('Message', schema)
