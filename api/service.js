function serialize(task) {
  if (!task) return null
  const { _id, title, description, completed } = task
  return { id: _id.toString(), title, description, completed }
}

export function taskService(tasks) {
  return {
    async list(owner, q, completed) {
      const query = { owner }
      if (completed !== undefined) query.completed = completed === 'true'
      if (q) {
        // Treat punctuation as text, never as a user-supplied regex.
        const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
        query.$or = [{ title: pattern }, { description: pattern }]
      }
      return (await tasks.find(query).sort({ _id: -1 }).toArray()).map(serialize)
    },
    async create(owner, fields) {
      const task = { owner, description: '', completed: false, ...fields }
      const { insertedId } = await tasks.insertOne(task)
      return serialize({ ...task, _id: insertedId })
    },
    async get(filter) {
      return serialize(await tasks.findOne(filter))
    },
    async update(filter, fields) {
      return serialize(await tasks.findOneAndUpdate(filter, { $set: fields }, { returnDocument: 'after' }))
    },
    async remove(filter) {
      return (await tasks.deleteOne(filter)).deletedCount === 1
    }
  }
}
