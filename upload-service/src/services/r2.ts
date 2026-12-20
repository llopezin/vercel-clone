import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
})

 async function uploadFile(key: string, filePath: string) {
  await r2
    .send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET!,
        Key: `${key}`,
        Body: await readFile(filePath),
      }),
    )
    .catch((err) => {
      console.error('Error uploading file to R2:', err)
      throw err
    })
}

const UPLOAD_BATCH_SIZE = 20

export async function uploadFolder(key: string, folderPath: string) {
  const entries = await readdir(folderPath, {
    recursive: true,
    withFileTypes: true,
  })

  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const filePath = path.join(entry.parentPath, entry.name)
      const segments = path.relative(folderPath, filePath).split(path.sep)
      return { filePath, segments }
    })
    .filter(({ segments }) => !segments.includes('.git'))

  for (let i = 0; i < files.length; i += UPLOAD_BATCH_SIZE) {
    await Promise.all(
      files
        .slice(i, i + UPLOAD_BATCH_SIZE)
        .map(({ filePath, segments }) =>
          uploadFile([key, ...segments].join('/'), filePath),
        ),
    )
  }
}

export default r2
