import { Router } from 'express'
import { controllers } from './controller.js'
import { taskService } from './service.js'

export function taskRoutes(tasks) {
  const router = Router()
  const c = controllers(taskService(tasks))
  router.route('/').get(c.list).post(c.create)
  router.route('/:id').get(c.get).patch(c.update).delete(c.remove)
  return router
}
