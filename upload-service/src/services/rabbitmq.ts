import amqp, { type Channel, type ChannelModel } from 'amqplib'

const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://localhost'

let connection: ChannelModel | undefined
let channel: Channel | undefined

export async function connectRabbitMQ() {
  connection = await amqp.connect(RABBITMQ_URL)
  channel = await connection.createChannel()

  console.log('Connected to RabbitMQ')
}

export async function publishMessage(queue: string, message: unknown) {
  if (!channel) {
    throw new Error('RabbitMQ is not connected')
  }

  await channel.assertQueue(queue, {
    durable: true,
  })

  channel.sendToQueue(queue, Buffer.from(JSON.stringify(message)), {
    persistent: true,
    contentType: 'application/json',
  })
}
