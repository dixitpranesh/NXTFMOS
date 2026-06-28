import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { env } from '../config/env.js';

export class StorageService {
  private readonly basePath: string;

  constructor(basePath = env.STORAGE_PATH) {
    this.basePath = basePath;
  }

  private resolveKey(storageKey: string): string {
    return join(this.basePath, storageKey);
  }

  async put(storageKey: string, content: string | Buffer, _mimeType: string): Promise<void> {
    const fullPath = this.resolveKey(storageKey);
    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, content);
  }

  async get(storageKey: string): Promise<Buffer> {
    return readFile(this.resolveKey(storageKey));
  }
}
