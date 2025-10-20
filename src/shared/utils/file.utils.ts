import * as fs from 'fs/promises';
import { join } from 'path';

export async function ensureDirectoryExists(
  dirPath: string,
): Promise<void> {
  try {
    await fs.access(dirPath);
  } catch {
    await fs.mkdir(dirPath, { recursive: true });
  }
}

export async function moveFile(
  source: string,
  destinationDir: string,
): Promise<string> {
  await ensureDirectoryExists(destinationDir);
  const filename = source.split('/').pop();
  const destination = join(destinationDir, filename);
  await fs.rename(source, destination);
  return destination;
}

export async function archiveFile(
  source: string,
  archiveDir: string,
): Promise<string> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = source.split('/').pop();
  const timestampedDir = join(archiveDir, timestamp);
  await ensureDirectoryExists(timestampedDir);
  const destination = join(timestampedDir, filename);
  await fs.rename(source, destination);
  return destination;
}
