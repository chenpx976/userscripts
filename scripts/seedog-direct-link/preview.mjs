import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const artifact = 'seedog-direct-link.user.js';
const [fixture, script] = await Promise.all([
  readFile(new URL('test/fixtures/link-start.html', import.meta.url)),
  readFile(new URL(`dist/${artifact}`, import.meta.url)),
]);

const routes = new Map([
  ['/', { body: fixture, type: 'text/html; charset=utf-8' }],
  [`/${artifact}`, { body: script, type: 'text/javascript; charset=utf-8' }],
]);

createServer((request, response) => {
  const route = routes.get(request.url);
  if (request.method !== 'GET' || !route) {
    response.writeHead(404).end();
    return;
  }

  response.writeHead(200, { 'Content-Type': route.type }).end(route.body);
}).listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173/'));
