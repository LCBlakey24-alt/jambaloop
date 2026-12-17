// Tiny static server for the prototype (no dependencies). Serves the repository root so the page can import the
// real roster from public/. Run from anywhere:  node prototypes/wrestler-rig/serve.mjs  then open the printed URL.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root = path.resolve(fileURLToPath(new URL('../../', import.meta.url)));
const port = Number(process.env.PORT) || 8123;
const TYPES = {'.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.jpg':'image/jpeg'};
const ALLOWED = ['prototypes/wrestler-rig/', 'public/slam-deck-roster.js'];

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
  if (rel === '' ) { res.writeHead(302, {location:'/prototypes/wrestler-rig/'}); return res.end(); }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.resolve(root, rel);
  if (!file.startsWith(root + path.sep) || !ALLOWED.some(a => rel === a || rel.startsWith(a))) { res.writeHead(404); return res.end('Not found'); }
  try {
    const body = await readFile(file);
    res.writeHead(200, {'content-type':TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control':'no-store'});
    res.end(body);
  } catch { res.writeHead(404); res.end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`Wrestler rig prototype: http://localhost:${port}/prototypes/wrestler-rig/`));
