import { createHash, createHmac, randomBytes } from 'node:crypto';
import { mkdir, writeFile, readFile, unlink, access } from 'node:fs/promises';
import path from 'node:path';
import { StorageError, sha256 } from '@whatsinvoice/shared';

export interface UploadInput {
  key: string;
  body: Buffer;
  mimeType: string;
  metadata?: Record<string, string>;
}

export interface UploadResult {
  key: string;
  size: number;
  checksum: string;
  etag: string;
}

export interface SignedUrlOptions {
  key: string;
  expiresInSeconds?: number;
  method?: 'GET' | 'PUT';
}

export interface StorageProvider {
  upload(input: UploadInput): Promise<UploadResult>;
  download(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
  getSignedUrl(options: SignedUrlOptions): Promise<string>;
  exists(key: string): Promise<boolean>;
}

/**
 * Local filesystem storage implementing the same contract as an S3-compatible provider.
 * Use for development. Production should swap to S3CompatibleStorageProvider.
 */
export class LocalStorageProvider implements StorageProvider {
  constructor(
    private readonly rootDir: string,
    private readonly signingSecret: string,
    private readonly publicBaseUrl: string,
  ) {}

  private resolve(key: string): string {
    const safe = key.replace(/\.\./g, '').replace(/^\/+/, '');
    return path.join(this.rootDir, safe);
  }

  async upload(input: UploadInput): Promise<UploadResult> {
    const filePath = this.resolve(input.key);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, input.body);
    const checksum = sha256(input.body);
    return {
      key: input.key,
      size: input.body.length,
      checksum,
      etag: checksum.slice(0, 32),
    };
  }

  async download(key: string): Promise<Buffer> {
    try {
      return await readFile(this.resolve(key));
    } catch {
      throw new StorageError(`Object not found: ${key}`);
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await unlink(this.resolve(key));
    } catch {
      // idempotent delete
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      await access(this.resolve(key));
      return true;
    } catch {
      return false;
    }
  }

  async getSignedUrl(options: SignedUrlOptions): Promise<string> {
    const expiresIn = options.expiresInSeconds ?? 300;
    const expires = Math.floor(Date.now() / 1000) + expiresIn;
    const method = options.method ?? 'GET';
    const payload = `${method}:${options.key}:${expires}`;
    const sig = createHmac('sha256', this.signingSecret).update(payload).digest('hex');
    const url = new URL('/api/storage/signed', this.publicBaseUrl);
    url.searchParams.set('key', options.key);
    url.searchParams.set('expires', String(expires));
    url.searchParams.set('method', method);
    url.searchParams.set('sig', sig);
    return url.toString();
  }

  verifySignedUrl(params: {
    key: string;
    expires: string;
    method: string;
    sig: string;
  }): boolean {
    const expiresNum = Number(params.expires);
    if (!Number.isFinite(expiresNum) || expiresNum < Math.floor(Date.now() / 1000)) {
      return false;
    }
    const payload = `${params.method}:${params.key}:${params.expires}`;
    const expected = createHmac('sha256', this.signingSecret).update(payload).digest('hex');
    return expected === params.sig;
  }
}

/**
 * S3-compatible provider stub.
 *
 * Requires STORAGE_ENDPOINT, STORAGE_ACCESS_KEY, STORAGE_SECRET_KEY, STORAGE_BUCKET.
 * Wire AWS SDK / @aws-sdk/client-s3 when credentials are available.
 * Do NOT invent Neon Storage APIs — use standard S3 protocol.
 */
export class S3CompatibleStorageProvider implements StorageProvider {
  constructor(
    private readonly config: {
      endpoint: string;
      bucket: string;
      accessKey: string;
      secretKey: string;
      region: string;
      forcePathStyle: boolean;
    },
  ) {}

  async upload(_input: UploadInput): Promise<UploadResult> {
    throw new StorageError(
      'S3CompatibleStorageProvider is not fully wired. Set STORAGE_* env vars and install @aws-sdk/client-s3, or use LocalStorageProvider.',
      { todo: 'Wire PutObject via AWS SDK against S3-compatible endpoint' },
    );
  }

  async download(_key: string): Promise<Buffer> {
    throw new StorageError('S3CompatibleStorageProvider download not wired yet');
  }

  async delete(_key: string): Promise<void> {
    throw new StorageError('S3CompatibleStorageProvider delete not wired yet');
  }

  async getSignedUrl(_options: SignedUrlOptions): Promise<string> {
    throw new StorageError('S3CompatibleStorageProvider signed URL not wired yet');
  }

  async exists(_key: string): Promise<boolean> {
    return false;
  }
}

export function createStorageProvider(env: {
  endpoint?: string;
  bucket: string;
  accessKey?: string;
  secretKey?: string;
  region: string;
  forcePathStyle: boolean;
  localPath: string;
  signingSecret: string;
  publicBaseUrl: string;
}): StorageProvider {
  if (env.endpoint && env.accessKey && env.secretKey) {
    return new S3CompatibleStorageProvider({
      endpoint: env.endpoint,
      bucket: env.bucket,
      accessKey: env.accessKey,
      secretKey: env.secretKey,
      region: env.region,
      forcePathStyle: env.forcePathStyle,
    });
  }
  return new LocalStorageProvider(env.localPath, env.signingSecret, env.publicBaseUrl);
}

export function buildStorageKey(parts: {
  organizationId: string;
  type: string;
  filename: string;
}): string {
  const safeName = parts.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const id = randomBytes(8).toString('hex');
  return `org/${parts.organizationId}/${parts.type}/${id}-${safeName}`;
}

export function checksumBuffer(buf: Buffer): string {
  return createHash('sha256').update(buf).digest('hex');
}
