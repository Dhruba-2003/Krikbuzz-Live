import './config/env.js'
import { worker } from './workers/ai.js'
import { attachHub } from './websocket/hub.js'
import mongoose from 'mongoose'
import { createApp } from './app.js'
import { connect } from './config/db.js'

const local = await connect()
const app = await createApp()
const server = app.listen(process.env.PORT || 4000, () => {
  console.log('Krikbuzz http://localhost:' + server.address().port)
})

const game = app.locals.game
const hub = attachHub(server, game.getState)
app.locals.broadcast = hub.broadcast
game.onBall(hub.broadcast)
const stopWorker = worker(hub.broadcast)
const timer = setInterval(game.tick, 2500)

function stop() {
  clearInterval(timer)
  stopWorker()
  hub.close()
  server.close(async () => {
    await game.drain()
    await mongoose.disconnect()
    await local?.stop({ doCleanup: false })
  })
}
process.once('SIGTERM', stop)
process.once('SIGINT', stop)
