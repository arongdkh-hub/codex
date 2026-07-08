import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

import { createMovePlan, executeMovePlan } from '../src/organizer.js';

const folder = await mkdtemp(path.join(tmpdir(), 'file-organizer-smoke-'));

await writeFile(path.join(folder, 'photo.jpg'), 'image');
await writeFile(path.join(folder, 'report.pdf'), 'document');
await writeFile(path.join(folder, 'archive.7z'), 'archive');
await writeFile(path.join(folder, 'mystery.custom'), 'other');
await mkdir(path.join(folder, 'Images'));
await writeFile(path.join(folder, 'Images', 'photo.jpg'), 'existing');

const plan = await createMovePlan(folder);
assert.equal(plan.length, 4);
assert.equal(plan.find((item) => item.sourceName === 'photo.jpg').targetName, 'photo (1).jpg');

const result = await executeMovePlan(folder, plan);
assert.deepEqual(result.summary, { moved: 4, skipped: 0, failed: 0 });
assert.equal(await readFile(path.join(folder, 'Images', 'photo.jpg'), 'utf8'), 'existing');
assert.equal(await readFile(path.join(folder, 'Images', 'photo (1).jpg'), 'utf8'), 'image');
assert.equal(await readFile(path.join(folder, 'Documents', 'report.pdf'), 'utf8'), 'document');
assert.equal(await readFile(path.join(folder, 'Archives', 'archive.7z'), 'utf8'), 'archive');
assert.equal(await readFile(path.join(folder, 'Others', 'mystery.custom'), 'utf8'), 'other');

const afterPlan = await createMovePlan(folder);
assert.deepEqual(afterPlan, []);

console.log(`Smoke test passed in ${folder}`);
