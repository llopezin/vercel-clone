import { simpleGit } from 'simple-git'

export async function cloneRepo(url: string, folderPath: string) {
  await simpleGit().clone(url, folderPath)
}
