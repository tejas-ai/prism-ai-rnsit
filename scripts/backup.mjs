import { DatabaseSync, backup } from 'node:sqlite';
import { closeSync, openSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function backupDatabase(source, destination) {
  const from = resolve(source), to = resolve(destination);
  if (from === to) throw new Error('Backup destination must differ from the source.');
  const db = new DatabaseSync(from, { readOnly: true });
  let reserved = false;
  try {
    // Exclusive creation prevents replacing an existing backup.
    closeSync(openSync(to, 'wx', 0o600));
    reserved = true;
    await backup(db, to);
    const check = new DatabaseSync(to, { readOnly: true });
    try {
      if (check.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok')
        throw new Error('Backup integrity check failed.');
    } finally { check.close(); }
  } catch (error) {
    if (reserved) rmSync(to, { force: true });
    throw error;
  } finally { db.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [source, destination] = process.argv.slice(2);
  if (!source || !destination) {
    console.error('Usage: npm run backup -- <source.sqlite> <new-backup.sqlite>');
    process.exitCode = 1;
  } else {
    await backupDatabase(source, destination);
    console.log('Verified SQLite backup created. Keep an encrypted copy off-host.');
  }
}
