import { createDb, type Database } from '@whatsinvoice/db';

let cached: Database | null = null;

export function tryGetDb(): Database | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!cached) {
    cached = createDb(url);
  }
  return cached;
}

export function getDb(): Database {
  const db = tryGetDb();
  if (!db) {
    throw new Error('DATABASE_URL is not configured');
  }
  return db;
}

export function isDbAvailable(): boolean {
  return Boolean(process.env.DATABASE_URL);
}
