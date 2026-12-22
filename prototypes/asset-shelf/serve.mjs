// Tiny static server for the asset shelf viewer (no dependencies). Serves only the shelf, three.js and the game's
// vendored loader. Run from anywhere:  node prototypes/asset-shelf/serve.mjs  then open the printed URL.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root = path.resolve(fileURLToPath(new URL('../../', import.meta.url)));
const port = Number(process.env.PORT) || 8124;
const TYPES = {'.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json', '.glb':'model/gltf-binary'};
const MOUNTS = [['/vendor/', 'node_modules/three/build/'], ['/three-addons/', 'public/three-addons/'], ['/prototypes/asset-shelf/', 'prototypes/asset-shelf/']];

export function createShelfServer() {
  return http.createServer(async (req, res) => {
    let rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (rel === '/') { res.writeHead(302, {location: '/prototypes/asset-shelf/'}); return res.end(); }
    if (rel.endsWith('/')) rel += 'index.html';
    const mount = MOUNTS.find(([prefix]) => rel.startsWith(prefix));
    const base = mount && path.resolve(root, mount[1]);
    const file = mount && path.resolve(base, rel.slice(mount[0].length));
    if (!file || !file.startsWith(base + path.sep)) { res.writeHead(404); return res.end('Not found'); }
    try {
      const body = await readFile(file);
      res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store'});
      res.end(body);
    } catch { res.writeHead(404); res.end('Not found'); }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createShelfServer().listen(port, '127.0.0.1', () => console.log(`3D asset shelf: http://localhost:${port}/prototypes/asset-shelf/`));
}
