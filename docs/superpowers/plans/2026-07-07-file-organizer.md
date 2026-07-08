# File Organizer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local web app that scans a user-selected folder, previews a safe file organization plan, and moves first-level files into type-based subfolders after explicit confirmation.

**Architecture:** Use a zero-dependency Node.js HTTP server for API and static file serving. Put filesystem planning and moving logic in a focused module so it can be tested with `node:test` before the UI is wired to it. The browser UI sends folder paths to local API endpoints and renders preview/results.

**Tech Stack:** Node.js `v24.15.0`, built-in `node:test`, built-in `http`, built-in `fs/promises`, plain HTML/CSS/JavaScript.

## Global Constraints

- Current workspace is `D:\Tool`.
- Current workspace is not a Git repository; worktree setup and commits are unavailable.
- No recursive traversal in the MVP.
- No deletion.
- No overwrite.
- No hidden background execution.
- No automatic startup.
- Execute action is disabled until a successful scan returns at least one planned move.
- Category folders: `Images`, `Videos`, `Documents`, `Archives`, `Audio`, `Installers`, `Others`.
- Destination collisions must use suffixes such as `report (1).pdf`.

---

## File Structure

- `package.json`: npm scripts for tests, smoke test, and local server startup.
- `src/categories.js`: category extension map and `getCategoryForFile(fileName)`.
- `src/organizer.js`: pure and filesystem-backed organization logic.
- `src/server.js`: local HTTP server, static serving, `/api/scan`, and `/api/execute`.
- `public/index.html`: application shell.
- `public/styles.css`: responsive, compact tool styling.
- `public/app.js`: frontend interactions and API calls.
- `test/organizer.test.js`: automated tests for categorization, scan planning, collision naming, execution, and post-execute scan.
- `scripts/smoke-test.js`: end-to-end filesystem smoke test for scan and execute APIs through organizer functions.
- `README.md`: how to run and use the tool.

---

### Task 1: Core Organizer Logic

**Files:**
- Create: `package.json`
- Create: `src/categories.js`
- Create: `src/organizer.js`
- Create: `test/organizer.test.js`

**Interfaces:**
- Produces: `getCategoryForFile(fileName: string): string`
- Produces: `createMovePlan(folderPath: string): Promise<Array<MovePlanItem>>`
- Produces: `executeMovePlan(folderPath: string, plan: Array<MovePlanItem>): Promise<ExecuteResult>`
- Produces type shape:

```js
{
  sourceName: 'photo.jpg',
  sourcePath: 'D:\\example\\photo.jpg',
  category: 'Images',
  targetFolder: 'Images',
  targetName: 'photo.jpg',
  targetPath: 'D:\\example\\Images\\photo.jpg'
}
```

- [ ] **Step 1: Write failing organizer tests**

Create `test/organizer.test.js` with tests for extension categories, first-level scan, collision suffixing, move execution, unknown extensions, and scan after execute.

- [ ] **Step 2: Run tests to verify RED**

Run: `npm test`

Expected: failure because `src/categories.js` and `src/organizer.js` do not exist yet.

- [ ] **Step 3: Implement minimal organizer modules**

Create `package.json`, `src/categories.js`, and `src/organizer.js` so the tests pass.

- [ ] **Step 4: Run tests to verify GREEN**

Run: `npm test`

Expected: all organizer tests pass with no warnings.

---

### Task 2: Local HTTP Server

**Files:**
- Create: `src/server.js`
- Modify: `package.json`
- Modify: `test/organizer.test.js`

**Interfaces:**
- Consumes: `createMovePlan(folderPath)`
- Consumes: `executeMovePlan(folderPath, plan)`
- Produces: `createServer(): http.Server`
- Produces endpoints:
  - `POST /api/scan` with body `{ "folderPath": "D:\\path" }`
  - `POST /api/execute` with body `{ "folderPath": "D:\\path", "plan": [...] }`
  - Static files from `public/`

- [ ] **Step 1: Write failing server tests**

Add tests that start `createServer()`, call `/api/scan` and `/api/execute`, and assert JSON responses.

- [ ] **Step 2: Run tests to verify RED**

Run: `npm test`

Expected: failure because `src/server.js` does not exist yet.

- [ ] **Step 3: Implement minimal local server**

Implement `createServer()` with JSON parsing, route handling, error responses, and static file serving.

- [ ] **Step 4: Run tests to verify GREEN**

Run: `npm test`

Expected: all organizer and server tests pass.

---

### Task 3: Browser UI

**Files:**
- Create: `public/index.html`
- Create: `public/styles.css`
- Create: `public/app.js`
- Modify: `README.md`

**Interfaces:**
- Consumes: `POST /api/scan`
- Consumes: `POST /api/execute`
- Produces browser controls for folder path, scan, preview table, execute, and results.

- [ ] **Step 1: Add UI smoke assertions**

Add tests that verify the static index is served and includes the folder path input, scan button, preview table, and execute button.

- [ ] **Step 2: Run tests to verify RED**

Run: `npm test`

Expected: failure because the static UI files do not exist.

- [ ] **Step 3: Implement the static UI**

Create plain HTML/CSS/JS that calls the API, renders the preview table, disables execute until a plan exists, and shows result counts.

- [ ] **Step 4: Run tests to verify GREEN**

Run: `npm test`

Expected: all tests pass.

---

### Task 4: Smoke Verification and Usage Docs

**Files:**
- Create: `scripts/smoke-test.js`
- Modify: `README.md`

**Interfaces:**
- Consumes: `createMovePlan(folderPath)`
- Consumes: `executeMovePlan(folderPath, plan)`
- Produces command: `npm run smoke`

- [ ] **Step 1: Write failing smoke script expectation**

Add `npm run smoke` script and `scripts/smoke-test.js` that creates a temporary folder, moves representative files, asserts final paths, and exits non-zero on failure.

- [ ] **Step 2: Run smoke test**

Run: `npm run smoke`

Expected: pass after Tasks 1-3 are implemented.

- [ ] **Step 3: Start local server**

Run: `npm start`

Expected: server prints `http://localhost:3000` unless `PORT` is set.

- [ ] **Step 4: Final verification**

Run: `npm test` and `npm run smoke`.

Expected: both pass.

---

## Self-Review

- Spec coverage: The tasks cover scan, preview data, execute, categories, collision-safe names, first-level-only traversal, no deletion, no overwrite, unknown extensions, and verification.
- Marker scan: The plan contains no unfinished markers.
- Type consistency: `createMovePlan`, `executeMovePlan`, and `createServer` are consistently named across tasks.
