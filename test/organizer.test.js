import { mkdir, mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

import { getCategoryForFile } from '../src/categories.js';
import { createMovePlan, executeMovePlan } from '../src/organizer.js';
import { createServer } from '../src/server.js';

async function makeTempFolder() {
  return mkdtemp(path.join(tmpdir(), 'file-organizer-'));
}

test('maps known extensions to fixed categories', () => {
  assert.equal(getCategoryForFile('photo.JPG'), 'Images');
  assert.equal(getCategoryForFile('clip.mp4'), 'Videos');
  assert.equal(getCategoryForFile('report.pdf'), 'Documents');
  assert.equal(getCategoryForFile('backup.zip'), 'Archives');
  assert.equal(getCategoryForFile('song.flac'), 'Audio');
  assert.equal(getCategoryForFile('setup.msi'), 'Installers');
  assert.equal(getCategoryForFile('unknown.xyz'), 'Others');
});

test('creates a first-level move plan and ignores subfolders', async () => {
  const folder = await makeTempFolder();
  await writeFile(path.join(folder, 'photo.jpg'), 'image');
  await writeFile(path.join(folder, 'notes.txt'), 'notes');
  await mkdir(path.join(folder, 'nested'));
  await writeFile(path.join(folder, 'nested', 'inside.pdf'), 'inside');

  const plan = await createMovePlan(folder);

  assert.deepEqual(
    plan.map((item) => ({
      sourceName: item.sourceName,
      category: item.category,
      targetFolder: item.targetFolder,
      targetName: item.targetName
    })),
    [
      {
        sourceName: 'notes.txt',
        category: 'Documents',
        targetFolder: 'Documents',
        targetName: 'notes.txt'
      },
      {
        sourceName: 'photo.jpg',
        category: 'Images',
        targetFolder: 'Images',
        targetName: 'photo.jpg'
      }
    ]
  );
});

test('uses numeric suffixes instead of overwriting destination files', async () => {
  const folder = await makeTempFolder();
  await writeFile(path.join(folder, 'report.pdf'), 'new');
  await mkdir(path.join(folder, 'Documents'));
  await writeFile(path.join(folder, 'Documents', 'report.pdf'), 'existing');

  const plan = await createMovePlan(folder);

  assert.equal(plan.length, 1);
  assert.equal(plan[0].targetName, 'report (1).pdf');
  assert.equal(plan[0].targetPath, path.join(folder, 'Documents', 'report (1).pdf'));
});

test('moves planned files into categories without deleting or overwriting', async () => {
  const folder = await makeTempFolder();
  await writeFile(path.join(folder, 'photo.png'), 'image');
  await writeFile(path.join(folder, 'manual.weird'), 'manual');
  await mkdir(path.join(folder, 'Images'));
  await writeFile(path.join(folder, 'Images', 'photo.png'), 'existing image');

  const plan = await createMovePlan(folder);
  const result = await executeMovePlan(folder, plan);

  assert.equal(result.summary.moved, 2);
  assert.equal(result.summary.failed, 0);
  assert.equal(await readFile(path.join(folder, 'Images', 'photo.png'), 'utf8'), 'existing image');
  assert.equal(await readFile(path.join(folder, 'Images', 'photo (1).png'), 'utf8'), 'image');
  assert.equal(await readFile(path.join(folder, 'Others', 'manual.weird'), 'utf8'), 'manual');

  await assert.rejects(stat(path.join(folder, 'photo.png')));
  await assert.rejects(stat(path.join(folder, 'manual.weird')));
});

test('does not plan already moved category folder contents on a later scan', async () => {
  const folder = await makeTempFolder();
  await writeFile(path.join(folder, 'photo.webp'), 'image');

  const plan = await createMovePlan(folder);
  await executeMovePlan(folder, plan);

  const afterPlan = await createMovePlan(folder);
  assert.deepEqual(afterPlan, []);
});

async function withTestServer(callback) {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    return await callback(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

test('scan API returns a JSON move plan', async () => {
  const folder = await makeTempFolder();
  await writeFile(path.join(folder, 'song.mp3'), 'audio');

  await withTestServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/scan`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ folderPath: folder })
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.plan.length, 1);
    assert.equal(body.plan[0].targetFolder, 'Audio');
  });
});

test('execute API moves files and returns summary JSON', async () => {
  const folder = await makeTempFolder();
  await writeFile(path.join(folder, 'setup.exe'), 'installer');
  const plan = await createMovePlan(folder);

  await withTestServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/execute`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ folderPath: folder, plan })
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.summary.moved, 1);
    assert.equal(await readFile(path.join(folder, 'Installers', 'setup.exe'), 'utf8'), 'installer');
  });
});

test('scan API returns a validation error for missing folder path', async () => {
  await withTestServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/scan`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({})
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error, 'Folder path is required.');
  });
});

test('serves static UI with folder controls and preview table', async () => {
  await withTestServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/`);
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /id="folderPath"/);
    assert.match(html, /id="scanButton"/);
    assert.match(html, /id="previewTable"/);
    assert.match(html, /id="executeButton"/);
  });
});
