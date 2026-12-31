import { ObjectId } from 'mongodb'

function check(valid, message) {
  if (!valid) throw Object.assign(new Error(message), { status: 400 })
}

function filter({ params, owner }) {
  check(ObjectId.isValid(params.id), 'Invalid task ID.')
  return { _id: new ObjectId(params.id), owner }
}

function validate(body, creating = false) {
  check(body && typeof body === 'object' && !Array.isArray(body), 'Send a JSON object.')
  const keys = Object.keys(body)
  check(keys.length && keys.every(k => ['title', 'description', 'completed'].includes(k)),
    'Use title, description or completed.')
  if (creating || 'title' in body) {
    check(typeof body.title === 'string' && body.title.trim() && body.title.trim().length <= 120,
      'Enter a title of 1 to 120 characters.')
    body.title = body.title.trim()
  }
  if ('description' in body) {
    check(typeof body.description === 'string' && body.description.length <= 1000,
      'Description must be at most 1000 characters.')
    body.description = body.description.trim()
  }
  if ('completed' in body) check(typeof body.completed === 'boolean', 'Completed must be a boolean.')
  return body
}

function respond(res, task) {
  if (!task) return res.status(404).json({ error: 'Task not found.' })
  res.json(task)
}

export function controllers(service) {
  return {
    async list(req, res) {
      const { q = '', completed } = req.query
      check(typeof q === 'string' && q.length <= 120, 'Invalid search.')
      check([undefined, 'true', 'false'].includes(completed), 'Invalid status filter.')
      res.json(await service.list(req.owner, q.trim(), completed))
    },
    async create(req, res) {
      const task = await service.create(req.owner, validate(req.body, true))
      res.location('/api/v1/tasks/' + task.id).status(201).json(task)
    },
    async get(req, res) {
      respond(res, await service.get(filter(req)))
    },
    async update(req, res) {
      respond(res, await service.update(filter(req), validate(req.body)))
    },
    async remove(req, res) {
      if (await service.remove(filter(req))) return res.status(204).end()
      respond(res, null)
    }
  }
}
