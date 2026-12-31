import express from 'express'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { taskRoutes } from './routes.js'

export function createApp(tasks) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '16kb' }))
  app.get('/health', (req, res) => res.json({ ok: true }))
  app.use('/api/v1/tasks', (req, res, next) => {
    // Keep anonymous visitors' lists separate without requiring a login.
    const owner = req.headers.cookie?.match(/(?:^|; *)daylist=([a-f0-9-]{36})(?:;|$)/)?.[1]
    req.owner = owner || randomUUID()
    if (!owner) res.cookie('daylist', req.owner, {
      httpOnly: true, sameSite: 'strict', secure: !!process.env.RENDER, maxAge: 31536000000
    })
    res.set('Cache-Control', 'no-store')
    next()
  }, taskRoutes(tasks))
  app.use(express.static(fileURLToPath(new URL('../dist/', import.meta.url))))
  app.use((req, res) => res.status(404).json({ error: 'Route not found.' }))
  app.use((err, req, res, next) => {
    if (err.status === 413) return res.status(413).json({ error: 'Request too large.' })
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' })
    if (err.status === 400) return res.status(400).json({ error: err.message })
    console.error(err.name)
    res.status(500).json({ error: 'Unable to access tasks. Please try again.' })
  })
  return app
}
