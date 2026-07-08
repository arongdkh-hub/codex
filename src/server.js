import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createMovePlan, executeMovePlan } from './organizer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

async function readJsonBody(request) {
  let rawBody = '';

  for await (const chunk of request) {
    rawBody += chunk;
    if (rawBody.length > 1024 * 1024) {
      throw new Error('Request body is too large.');
    }
  }

  if (!rawBody) {
    return {};
  }

  return JSON.parse(rawBody);
}

function getStaticPath(requestUrl) {
  const url = new URL(requestUrl, 'http://localhost');
  const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
  const decodedPath = decodeURIComponent(pathname);
  const filePath = path.resolve(PUBLIC_DIR, `.${decodedPath}`);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    return null;
  }

  return filePath;
}

async function serveStatic(request, response) {
  const filePath = getStaticPath(request.url);

  if (!filePath) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  try {
    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) {
      response.writeHead(404);
      response.end('Not found');
      return;
    }

    const extension = path.extname(filePath).toLowerCase();
    response.writeHead(200, { 'content-type': CONTENT_TYPES[extension] ?? 'application/octet-stream' });
    createReadStream(filePath).pipe(response);
  } catch (error) {
    if (error.code === 'ENOENT') {
      response.writeHead(404);
      response.end('Not found');
      return;
    }
    response.writeHead(500);
    response.end('Server error');
  }
}

async function handleApi(request, response) {
  if (request.method !== 'POST') {
    sendJson(response, 405, { error: 'Method not allowed.' });
    return;
  }

  try {
    const body = await readJsonBody(request);

    if (request.url === '/api/scan') {
      const plan = await createMovePlan(body.folderPath);
      sendJson(response, 200, { plan });
      return;
    }

    if (request.url === '/api/execute') {
      const result = await executeMovePlan(body.folderPath, body.plan);
      sendJson(response, 200, result);
      return;
    }

    sendJson(response, 404, { error: 'Not found.' });
  } catch (error) {
    const statusCode = error instanceof SyntaxError ? 400 : 400;
    sendJson(response, statusCode, { error: error.message });
  }
}

export function createServer() {
  return http.createServer(async (request, response) => {
    if (request.url.startsWith('/api/')) {
      await handleApi(request, response);
      return;
    }

    await serveStatic(request, response);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000);
  const server = createServer();

  server.listen(port, () => {
    console.log(`File Organizer running at http://localhost:${port}`);
  });
}
