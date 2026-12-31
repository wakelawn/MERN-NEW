import { MongoClient } from 'mongodb'
import { createApp } from './api/app.js'

const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/daylist')
await client.connect()
const tasks = client.db().collection('tasks')
await tasks.createIndex({ owner: 1, _id: -1 })
const server = createApp(tasks).listen(Number(process.env.PORT || 3000), () => {
  console.log('Daylist listening on port', server.address().port)
})

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => server.close(() => client.close()))
}
