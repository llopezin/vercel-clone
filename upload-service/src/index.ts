import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { generateId } from './generateId.js'
import path from 'node:path'
import { cloneRepo } from './services/git.js'
import { uploadFolder } from './services/r2.js'
import { connectRabbitMQ, publishMessage } from './services/rabbitmq.js'

const app = new Hono()
app.use(cors())

const uploadSchema = z.object({
  url: z.string(),
})

const queue = 'uploads'

app.post('/upload', zValidator('json', uploadSchema), async (c) => {
  const data = c.req.valid('json')
  const uploadId = generateId()

  const baseDir = path.join(import.meta.dirname, '..')
  const folderPath = path.join(baseDir, `./uploads/${uploadId}`)

  await cloneRepo(data.url, folderPath)
  await uploadFolder(`${uploadId}`, folderPath)
  await publishMessage(queue, { uploadId })

  return c.json({
    message: 'File uploaded successfully',
    uploadId,
  })
})

await connectRabbitMQ()

serve({ fetch: app.fetch, port: 3000 }, (info) => {
  console.log(`Listening on http://localhost:${info.port}`)
})
