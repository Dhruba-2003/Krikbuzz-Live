import './config/env.js'
import mongoose from 'mongoose'
import { createApp } from './app.js'
import { connect } from './config/db.js'

const local = await connect()
const app = await createApp()
const server = app.listen(process.env.PORT || 4000, () => {
  console.log('Krikbuzz http://localhost:' + server.address().port)
})

function stop() {
  server.close(async () => {
    await mongoose.disconnect()
    await local?.stop({ doCleanup: false })
  })
}
process.once('SIGTERM', stop)
process.once('SIGINT', stop)
