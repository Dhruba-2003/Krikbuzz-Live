import mongoose from 'mongoose'
export const User = mongoose.model(
  'User',
  new mongoose.Schema({
    email: { type: String, unique: true },
    name: String,
    hash: String,
    role: { type: String, enum: ['fan', 'admin'], default: 'fan' },
  })
)
