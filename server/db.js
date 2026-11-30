import { neon } from '@neondatabase/serverless';

let sql;

export function database() {
  const url = process.env.CATALOG_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error('The catalog database is not configured.');
  sql ??= neon(url);
  return sql;
}
