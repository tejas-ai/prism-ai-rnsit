import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { backupDatabase } from '../scripts/backup.mjs';
import { publishBuild } from '../scripts/build.mjs';

test('publishing removes obsolete API fixtures while retaining issued asset URLs', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'prism-publish-test-'));
  try {
    const staging=join(directory,'staging'), destination=join(directory,'dist');
    mkdirSync(staging);
    mkdirSync(join(destination,'api'),{recursive:true});
    mkdirSync(join(destination,'assets'));
    writeFileSync(join(staging,'index.html'),'<main>Current application</main>');
    writeFileSync(join(destination,'api','content'),'{}');
    writeFileSync(join(destination,'api','session'),'{}');
    writeFileSync(join(destination,'assets','previous-hash.js'),'export default 1');
    await publishBuild(staging,destination);
    assert.equal(existsSync(join(destination,'api','content')),false);
    assert.equal(existsSync(join(destination,'api','session')),false);
    assert.equal(existsSync(join(destination,'assets','previous-hash.js')),true);
    assert.match(readFileSync(join(destination,'index.html'),'utf8'),/Current application/);
  } finally { rmSync(directory,{recursive:true,force:true}); }
});

test('backup includes committed WAL records and refuses to replace an existing backup', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'prism-backup-test-'));
  const source = join(directory, 'source.sqlite'), destination = join(directory, 'backup.sqlite');
  const db = new DatabaseSync(source);
  try {
    db.exec("PRAGMA journal_mode=WAL; CREATE TABLE submissions(id INTEGER, title TEXT); INSERT INTO submissions VALUES(1, 'Preserved project')");
    await backupDatabase(source, destination);
    db.exec("INSERT INTO submissions VALUES(2, 'After backup')");
    const restored = new DatabaseSync(destination, { readOnly: true });
    try {
      assert.equal(restored.prepare('SELECT count(*) AS n FROM submissions').get().n, 1);
      assert.equal(restored.prepare('SELECT title FROM submissions').get().title, 'Preserved project');
    } finally { restored.close(); }
    await assert.rejects(backupDatabase(source, destination), /EEXIST/);
    await assert.rejects(backupDatabase(source, source), /differ/);
  } finally {
    db.close();
    // Only the exact temporary directory returned by mkdtemp is removed.
    rmSync(directory, { recursive: true, force: true });
  }
});

test('unsupported serverless hosting fails before publishing misleading static APIs', () => {
  const result = spawnSync(process.execPath, ['scripts/check-hosting.mjs'], {
    env: { ...process.env, VERCEL: '1' }, encoding: 'utf8',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /persistent Node service/);
});
