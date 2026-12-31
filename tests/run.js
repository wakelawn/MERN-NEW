import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { MongoClient } from 'mongodb'
import { once } from 'node:events'
import newman from 'newman'
import { createApp } from '../api/app.js'
import { testBrowser } from './browser.js'

// Never run destructive test requests against the configured user database.
const db = await MongoMemoryServer.create({ binary: { version: '7.0.24' } })
const client = new MongoClient(db.getUri())
const server = createApp(client.db('test').collection('tasks')).listen(0, '127.0.0.1')
try {
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port
  await new Promise((resolve, reject) => newman.run({
    collection: 'tests/Daylist.postman_collection.json',
    envVar: [{ key: 'base', value: url + '/api/v1/tasks' }],
    reporters: 'cli'
  }, (err, summary) => {
    if (err) return reject(err)
    if (summary.run.failures.length) return reject(new Error('Postman checks failed'))
    resolve()
  }))
  if (process.env.BROWSER_TEST) await testBrowser(url)
} finally {
  server.close()
  await client.close()
  await db.stop()
}
