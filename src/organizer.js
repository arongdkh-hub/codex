import { mkdir, readdir, rename, stat } from 'node:fs/promises';
import path from 'node:path';

import { getCategoryForFile } from './categories.js';

function assertFolderPath(folderPath) {
  if (!folderPath || typeof folderPath !== 'string') {
    throw new Error('Folder path is required.');
  }
}

async function assertDirectory(folderPath) {
  assertFolderPath(folderPath);
  const folderStat = await stat(folderPath);
  if (!folderStat.isDirectory()) {
    throw new Error('Path is not a directory.');
  }
}

function withSuffix(fileName, suffix) {
  const extension = path.extname(fileName);
  const baseName = path.basename(fileName, extension);
  return `${baseName} (${suffix})${extension}`;
}

async function pathExists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') {
      return false;
    }
    throw error;
  }
}

async function createCollisionSafeName(targetDirectory, fileName, reservedNames) {
  let candidate = fileName;
  let suffix = 1;

  while (reservedNames.has(candidate.toLowerCase()) || await pathExists(path.join(targetDirectory, candidate))) {
    candidate = withSuffix(fileName, suffix);
    suffix += 1;
  }

  reservedNames.add(candidate.toLowerCase());
  return candidate;
}

function isInsideFolder(folderPath, candidatePath) {
  const relative = path.relative(folderPath, candidatePath);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

export async function createMovePlan(folderPath) {
  await assertDirectory(folderPath);

  const entries = await readdir(folderPath, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
  const reservedByTargetDirectory = new Map();
  const plan = [];

  for (const fileName of files) {
    const category = getCategoryForFile(fileName);
    const targetDirectory = path.join(folderPath, category);
    const key = targetDirectory.toLowerCase();

    if (!reservedByTargetDirectory.has(key)) {
      reservedByTargetDirectory.set(key, new Set());
    }

    const targetName = await createCollisionSafeName(
      targetDirectory,
      fileName,
      reservedByTargetDirectory.get(key)
    );

    plan.push({
      sourceName: fileName,
      sourcePath: path.join(folderPath, fileName),
      category,
      targetFolder: category,
      targetName,
      targetPath: path.join(targetDirectory, targetName)
    });
  }

  return plan;
}

export async function executeMovePlan(folderPath, plan) {
  await assertDirectory(folderPath);

  if (!Array.isArray(plan)) {
    throw new Error('Move plan must be an array.');
  }

  const summary = { moved: 0, skipped: 0, failed: 0 };
  const results = [];

  for (const item of plan) {
    try {
      const sourcePath = path.resolve(item.sourcePath);
      const targetPath = path.resolve(item.targetPath);
      const resolvedFolder = path.resolve(folderPath);

      if (!isInsideFolder(resolvedFolder, sourcePath) || path.dirname(sourcePath) !== resolvedFolder) {
        throw new Error('Source path is outside the selected folder.');
      }

      if (!isInsideFolder(resolvedFolder, targetPath)) {
        throw new Error('Target path is outside the selected folder.');
      }

      if (!await pathExists(sourcePath)) {
        summary.skipped += 1;
        results.push({ ...item, status: 'skipped', message: 'Source file no longer exists.' });
        continue;
      }

      if (await pathExists(targetPath)) {
        throw new Error('Target file already exists.');
      }

      await mkdir(path.dirname(targetPath), { recursive: true });
      await rename(sourcePath, targetPath);
      summary.moved += 1;
      results.push({ ...item, status: 'moved' });
    } catch (error) {
      summary.failed += 1;
      results.push({ ...item, status: 'failed', message: error.message });
    }
  }

  return { summary, results };
}
