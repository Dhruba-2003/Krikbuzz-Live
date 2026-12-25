import { Job, Summary } from '../models/Job.js'
import { Message } from '../models/Message.js'
import { Prediction } from '../models/Prediction.js'
import { Match } from '../models/Match.js'
import { Ball } from '../models/Ball.js'
import { User } from '../models/User.js'
import mongoose from 'mongoose'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
export async function connect() {
  let uri = process.env.MONGODB_URI
  let local
  if (!uri) {
    if (process.env.NODE_ENV === 'production') throw Error('Set MONGODB_URI')
    const { MongoMemoryReplSet } = await import('mongodb-memory-server-core')
    const dbPath = resolve('.local/db')
    mkdirSync(dbPath, { recursive: true })
    local = await MongoMemoryReplSet.create({
      instanceOpts: [{ dbPath, port: 27182 }],
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    })
    uri = local.getUri('krikbuzz')
  }
  await mongoose.connect(uri)
  await Promise.all([User.init(), Match.init(), Ball.init(), Prediction.init(), Message.init(), Job.init(), Summary.init()])
  return local
}
