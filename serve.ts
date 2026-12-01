// Cinderfen - preview server, so the game can be opened in a desktop browser before it is handed in.
// Node 22, standard library only. Serves the static game/ folder and nothing else.
//
//   node serve.ts            http://localhost:8080
//   node serve.ts 4321       http://localhost:4321
//
// It answers only with files that really exist inside game/, and tells the browser not to cache them,
// so an edit to the game shows on the next refresh.

import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameFolder = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const firstArgument = process.argv[2];
const parsedPort = firstArgument === undefined ? NaN : Number(firstArgument);
const port = Number.isInteger(parsedPort) && parsedPort >= 1 && parsedPort <= 65535 ? parsedPort : 8080;

// What a browser should call each kind of file game/ may hold.
const contentTypeOf = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.svg', 'image/svg+xml'],
  ['.ico', 'image/x-icon'],
  ['.woff2', 'font/woff2'],
]);

function filePathFor(requestUrl: string | undefined): string | null {
  let askedFor: string;
  try {
    askedFor = decodeURIComponent(new URL(requestUrl ?? '/', 'http://localhost').pathname);
  } catch {
    return null;
  }
  // The URL's path starts with a slash, which resolve() would read as "from the drive root":
  // strip it, so every request is a path relative to game/.
  const relative = askedFor.replace(/^\/+/, '');
  const candidate = resolve(gameFolder, relative === '' || askedFor.endsWith('/') ? `${relative}index.html` : relative);
  // Refuse anything that resolves outside game/, such as a path built from "..".
  return candidate === gameFolder || candidate.startsWith(gameFolder + sep) ? candidate : null;
}

createServer((request, response) => {
  const filePath = filePathFor(request.url);
  if (filePath === null) {
    response.writeHead(400).end('bad request');
    return;
  }
  let fileSize: number;
  try {
    const stats = statSync(filePath);
    if (!stats.isFile()) throw new Error('not a file');
    fileSize = stats.size;
  } catch {
    response.writeHead(404).end('not found');
    return;
  }
  response.writeHead(200, {
    'content-type': contentTypeOf.get(extname(filePath).toLowerCase()) ?? 'application/octet-stream',
    'content-length': fileSize,
    'cache-control': 'no-store',
  });
  createReadStream(filePath).pipe(response);
}).listen(port, '127.0.0.1', () => {
  console.log(`Cinderfen is on http://localhost:${port}`);
});
