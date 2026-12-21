// Versioned, long-lived caching for the site's own files, with no build step (faster loading, 6 December 2026).
//
// Every file gets a version worked out from its bytes when it is first asked for (and again whenever it changes on
// disk). A request that names the file's current version, as `/style.css?v=<version>`, is sent with a one-year
// immutable cache life, so a returning phone or TV opens the site without asking the server about a single file.
// A request without a version, or naming an old one (a page from before a deploy), is sent exactly as before:
// `max-age=0`, so the browser always checks. The page itself is never cached (`no-cache`), and it is the page that
// hands out the versions, so a reload after a deploy always reaches the new files.
//
// How the versions reach the browser:
// - Scripts. The page carries an import map naming every script it can load (`/app.js` → `/app.js?v=…`), so every
//   `import` in every module, static or dynamic, resolves to the versioned URL with no change to the modules. The
//   whole static import graph is also announced with `modulepreload`, so it downloads in one round instead of one
//   round per level of imports. A browser without import maps loads the plain URLs, revalidated as before.
// - Stylesheets. The run of stylesheets in index.html is served as one stylesheet (they always load together, in
//   the same order), and `url(...)` inside it names versioned fonts and pictures.
// - Pictures, audio and films. Their version is the version of the folder they sit in (a hash of every file in
//   it). The page carries that small table (`#asset-versions`), and public/asset-url.js adds it to URLs built in
//   scripts. An audio file's URL therefore changes whenever its bytes change, and with it the caption timings in
//   the script that names it. Files at the top of public/ are listed one by one.
//   Folders of audio and films are large, so they are hashed in the background after the server starts; until
//   then their URLs are plain and revalidated as before.
import {createHash} from 'node:crypto';
import {createReadStream, readFileSync, readdirSync, statSync} from 'node:fs';
import {readdir, stat} from 'node:fs/promises';
import path from 'node:path';

export const IMMUTABLE = 'public, max-age=31536000, immutable';
export const REVALIDATE = 'public, max-age=0';
export const PAGE = 'no-cache';
/** The one stylesheet that stands in for index.html's run of stylesheets. */
export const STYLES_PATH = '/index-styles.css';
/** Folders hashed in the background rather than at start-up, because of their size. */
const LARGE = new Set(['/audio/', '/videos/']);
const CODE = new Set(['.js', '.mjs', '.css', '.html']);
// Never versioned: an installed app keeps its manifest and service worker at fixed addresses (a new manifest address
// would read as a different app), and the service worker keeps the offline page under its plain address.
const FIXED = /^\/(?:sw\.js|manifest\.webmanifest|offline\.html)$/;

const digest = data => createHash('sha256').update(data).digest('base64url').slice(0, 12);
const extension = urlPath => path.posix.extname(urlPath).toLowerCase();
const folderOf = urlPath => urlPath.slice(0, urlPath.lastIndexOf('/') + 1);
const withVersion = (urlPath, version) => version ? `${urlPath}?v=${version}` : urlPath;

/** Every import a module names: static `import`/`export … from`, and `import('…')` with a written-out address. */
export function moduleImports(source) {
  const fixed = [], loaded = [];
  for (const match of source.matchAll(/(?:^|[;\n}])\s*(?:import|export)\s*(?:[\w*{}\s,$]*?\sfrom\s*)?['"]([^'"\n]+)['"]/g)) fixed.push(match[1]);
  for (const match of source.matchAll(/\bimport\(\s*['"]([^'"\n]+)['"]\s*\)/g)) loaded.push(match[1]);
  return {fixed, loaded};
}

/**
 * Checks that a stylesheet can be joined to others without changing what it means: no `@import`, `@charset` or
 * `@namespace` (which only work at the top of a file), and every comment, string and block closed.
 */
export function joinableCss(css) {
  if (/@(?:import|charset|namespace)\b/i.test(css)) return false;
  let depth = 0;
  for (let i = 0; i < css.length; i++) {
    const char = css[i];
    if (char === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end < 0) return false;
      i = end + 1;
    } else if (char === '"' || char === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== char && css[j] !== '\n') j += css[j] === '\\' ? 2 : 1;
      if (css[j] !== char) return false;
      i = j;
    } else if (char === '{') depth++;
    else if (char === '}' && --depth < 0) return false;
  }
  return depth === 0;
}

/**
 * @param {object} options
 * @param {{prefix:string, dir:string}[]} options.mounts where each URL prefix is served from, in the order the
 *   server tries them (the public folder last, as `/`).
 * @param {string} [options.page] the page (in the `/` mount) that gets the import map, the joined stylesheet and
 *   the version table; served at `/` and at its own address.
 * @param {string[]} [options.fontPreloads] fonts the first screen always needs, announced in the page.
 * @param {boolean} [options.background] hash the large folders after start-up (false: only when asked, for tests).
 * @param {number} [options.recheckMs] how often a small folder is checked for changed files.
 */
export function createStaticAssets({mounts, page = 'index.html', fontPreloads = [], transformPage = html => html, background = true, recheckMs = 2000}) {
  const ordered = mounts.map(({prefix, dir}) => ({prefix: prefix.endsWith('/') ? prefix : prefix + '/', dir: path.resolve(dir)}));
  const fileCache = new Map();
  const folderVersions = new Map();
  const folderChecks = new Map();
  let generation = 0;

  /** The file a URL path is served from, as express.static would find it, or null. */
  function locate(urlPath) {
    if (typeof urlPath !== 'string' || !urlPath.startsWith('/') || urlPath.includes('\0') || urlPath.endsWith('/')) return null;
    for (const {prefix, dir} of ordered) {
      if (!urlPath.startsWith(prefix)) continue;
      const file = path.resolve(dir, '.' + urlPath.slice(prefix.length - 1));
      if (!file.startsWith(dir + path.sep)) continue;
      // Hidden files are never served (express.static's default), so they are never versioned either.
      if (urlPath.slice(prefix.length - 1).split('/').some(part => part.startsWith('.'))) continue;
      try {
        const stats = statSync(file);
        if (stats.isFile()) return {file, stats};
      } catch { /* not in this mount */ }
    }
    return null;
  }

  /** The file's bytes and version, worked out again only when the file changes on disk. */
  function entry(urlPath) {
    const found = locate(urlPath);
    if (!found) return null;
    const key = `${found.stats.mtimeMs}:${found.stats.size}:${generation}`;
    const cached = fileCache.get(urlPath);
    if (cached?.key === key) return cached;
    const bytes = readFileSync(found.file);
    let body = bytes;
    if (extension(urlPath) === '.css') body = Buffer.from(rewriteCss(bytes.toString('utf8'), urlPath));
    const result = {key, body, version: digest(body)};
    fileCache.set(urlPath, result);
    return result;
  }

  /** A code file's own version (scripts, stylesheets): the hash of exactly what is sent. */
  const fileVersion = urlPath => entry(urlPath)?.version ?? null;

  /** The version a picture, sound or film is named with: its folder's, or its own at the top of public/. */
  function assetVersion(urlPath) {
    const folder = folderOf(urlPath);
    if (folder === '/') return locate(urlPath) && !CODE.has(extension(urlPath)) ? fileVersion(urlPath) : null;
    if (!isLarge(folder)) refreshFolder(folder);
    return folderVersions.get(folder) ?? null;
  }

  // A small folder is looked at again (names, sizes and times only) at most every `recheckMs`, so a picture
  // changed while the server runs gets a new address. Audio and films change only with a deploy (a restart).
  function refreshFolder(folder) {
    const known = folderChecks.get(folder);
    const now = Date.now();
    if (known && now - known.at < recheckMs) return;
    const signature = folderSignature(folder);
    if (!known || known.signature !== signature) hashFolderNow(folder);
    folderChecks.set(folder, {at: now, signature});
  }

  function folderSignature(folder) {
    const parts = [];
    for (const directory of directoriesOf(folder)) {
      try {
        for (const item of readdirSync(directory, {withFileTypes: true})) {
          if (!item.isFile() || item.name.startsWith('.')) continue;
          const stats = statSync(path.join(directory, item.name));
          parts.push(`${directory}/${item.name}:${stats.size}:${stats.mtimeMs}`);
        }
      } catch { /* gone */ }
    }
    return parts.sort().join('\n');
  }

  const isLarge = folder => [...LARGE].some(prefix => folder.startsWith(prefix));

  /** Every directory a URL folder is served from (one per mount that has it). */
  function directoriesOf(folder) {
    const found = [];
    for (const {prefix, dir} of ordered) {
      if (!folder.startsWith(prefix)) continue;
      const directory = path.resolve(dir, '.' + folder.slice(prefix.length - 1));
      if (directory !== dir && !directory.startsWith(dir + path.sep)) continue;
      try { if (statSync(directory).isDirectory()) found.push(directory); } catch { /* not here */ }
    }
    return found;
  }

  // A folder's version covers the files directly in it, from every mount that serves the folder, in the order
  // they are looked up: the same name in an earlier mount hides the later one, as it does when served.
  const folderDigest = parts => digest(parts.map(([name, hash]) => `${name}\0${hash}`).join('\n'));
  function hashFolderNow(folder) {
    const seen = new Map();
    for (const directory of directoriesOf(folder)) {
      let names = [];
      try { names = readdirSync(directory, {withFileTypes: true}).filter(item => item.isFile() && !item.name.startsWith('.')).map(item => item.name); } catch { continue; }
      for (const name of names.sort()) if (!seen.has(name)) seen.set(name, digest(readFileSync(path.join(directory, name))));
    }
    const previous = folderVersions.get(folder);
    const version = seen.size ? folderDigest([...seen]) : null;
    folderVersions.set(folder, version);
    // Stylesheets name these versions, so they are rebuilt when one changes.
    if (previous !== undefined && previous !== version) generation++;
  }

  const hashStream = file => new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    createReadStream(file).on('error', reject).on('data', chunk => hash.update(chunk)).on('end', () => resolve(hash.digest('base64url').slice(0, 12)));
  });
  async function hashFolderLater(folder) {
    const seen = new Map();
    for (const directory of directoriesOf(folder)) {
      let items = [];
      try { items = await readdir(directory, {withFileTypes: true}); } catch { continue; }
      for (const name of items.filter(item => item.isFile() && !item.name.startsWith('.')).map(item => item.name).sort()) {
        if (!seen.has(name)) seen.set(name, await hashStream(path.join(directory, name)));
      }
    }
    folderVersions.set(folder, seen.size ? folderDigest([...seen]) : null);
  }

  /** Every URL folder under public/ (and the other mounts), deepest last. */
  async function allFolders() {
    const folders = new Set();
    for (const {prefix, dir} of ordered) {
      const walk = async (directory, folder) => {
        let items = [];
        try { items = await readdir(directory, {withFileTypes: true}); } catch { return; }
        if (folder !== '/') folders.add(folder);
        for (const item of items) if (item.isDirectory() && !item.name.startsWith('.')) await walk(path.join(directory, item.name), folder + item.name + '/');
      };
      await walk(dir, prefix);
    }
    return [...folders];
  }

  /** Hashes every folder: the small ones first, then audio and films. Resolves when all are done. */
  async function hashAllFolders() {
    const folders = await allFolders();
    for (const folder of folders.filter(folder => !isLarge(folder))) refreshFolder(folder);
    for (const folder of folders.filter(isLarge)) {
      try { await hashFolderLater(folder); } catch { folderVersions.set(folder, null); }
      // Let a waiting request through between folders.
      await new Promise(resolve => setImmediate(resolve));
    }
    generation++;
  }
  const ready = background ? hashAllFolders().catch(() => {}) : Promise.resolve();

  /** The table public/asset-url.js reads: each folder's version, and each top-level picture's own. */
  function versionTable() {
    const table = {};
    for (const [folder, version] of [...folderVersions].sort(([a], [b]) => a.localeCompare(b))) if (version) table[folder] = version;
    const root = ordered.find(mount => mount.prefix === '/');
    if (root) {
      for (const item of readdirSync(root.dir, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
        const urlPath = '/' + item.name;
        if (item.isFile() && !item.name.startsWith('.') && !CODE.has(extension(urlPath)) && !FIXED.test(urlPath)) table[urlPath] = fileVersion(urlPath);
      }
    }
    return table;
  }

  // Resolves a reference written in a file at `from` (a URL path) to a URL path, or null when it is not one of ours.
  function resolveReference(reference, from) {
    if (!reference || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(reference)) return null;
    const bare = reference.split(/[?#]/)[0];
    if (reference !== bare) return null;
    return bare.startsWith('/') ? path.posix.normalize(bare) : path.posix.normalize(path.posix.join(folderOf(from), bare));
  }

  /** A stylesheet with every `url(...)` made absolute and, where the file exists, versioned. */
  function rewriteCss(css, from) {
    return css.replace(/url\(\s*(['"]?)([^'")]+?)\1\s*\)/g, (whole, quote, reference) => {
      const target = resolveReference(reference.trim(), from);
      if (!target) return whole;
      const version = CODE.has(extension(target)) ? fileVersion(target) : assetVersion(target);
      return `url('${withVersion(target, version)}')`;
    });
  }

  /** Every module the page can load (for the import map) and every one it loads at once (for modulepreload). */
  function moduleGraph(entries) {
    const walk = withLoaded => {
      const found = new Set();
      const queue = [...entries];
      while (queue.length) {
        const urlPath = queue.shift();
        if (found.has(urlPath)) continue;
        const module = entry(urlPath);
        if (!module) continue;
        found.add(urlPath);
        const {fixed, loaded} = moduleImports(module.body.toString('utf8'));
        for (const reference of withLoaded ? [...fixed, ...loaded] : fixed) {
          const target = resolveReference(reference, urlPath);
          if (target && !found.has(target)) queue.push(target);
        }
      }
      return found;
    };
    return {all: walk(true), eager: walk(false)};
  }

  /** The stylesheet that stands in for the page's run of stylesheets, or null if any of them cannot be joined. */
  function joinedStyles(sheets) {
    const parts = [];
    for (const sheet of sheets) {
      const found = entry(sheet);
      if (!found) return null;
      const css = found.body.toString('utf8');
      if (!joinableCss(css)) return null;
      parts.push(`/* ${sheet} */\n${css}\n`);
    }
    const body = Buffer.from(parts.join(''));
    return {body, version: digest(body)};
  }

  const escapeJson = value => JSON.stringify(value).replace(/</g, '\\u003c');
  const tagAttribute = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))?.[1];

  // The page is rebuilt at most every `recheckMs` (it looks at every file it names), and at once when the large
  // folders finish hashing.
  let builtPage = null;
  function buildPage() {
    const now = Date.now();
    if (builtPage && builtPage.generation === generation && now - builtPage.at < recheckMs) return builtPage.result;
    const result = buildPageNow();
    builtPage = {result, generation, at: now};
    return result;
  }

  /** The page, with versioned addresses, the import map, the joined stylesheet and the version table. */
  function buildPageNow() {
    // Folders named by stylesheets are looked at again here too (each at most every `recheckMs`).
    for (const folder of [...folderChecks.keys()]) refreshFolder(folder);
    const pagePath = '/' + page;
    const source = entry(pagePath);
    if (!source) return null;
    let html = transformPage(source.body.toString('utf8'));
    // 1. The run of stylesheets becomes one.
    const sheetTag = /<link rel="stylesheet" href="(\/[^"?#]+\.css)">\n?/g;
    const sheets = [...html.matchAll(sheetTag)].map(match => match[1]);
    const joined = sheets.length > 1 ? joinedStyles(sheets) : null;
    let styles = null;
    if (joined) {
      styles = joined;
      let first = true;
      html = html.replace(sheetTag, () => {
        if (!first) return '';
        first = false;
        return `<link rel="stylesheet" href="${withVersion(STYLES_PATH, joined.version)}">\n`;
      });
    }
    // 2. Scripts, stylesheets and pictures named in the page get their versions.
    html = html.replace(/<(script|link|img|source)\b[^>]*>/gi, tag => {
      const rel = (tagAttribute(tag, 'rel') ?? '').toLowerCase();
      if (/\bmanifest\b/.test(rel)) return tag;
      return tag.replace(/(\s(?:src|href)=")(\/[^"?#]*)(")/gi, (whole, before, urlPath, after) => {
        if (FIXED.test(urlPath) || urlPath === STYLES_PATH) return whole;
        const version = CODE.has(extension(urlPath)) ? fileVersion(urlPath) : assetVersion(urlPath);
        return version ? before + withVersion(urlPath, version) + after : whole;
      });
    });
    // 3. The import map, the version table and modulepreload for the whole static graph, ahead of the first module.
    const entries = [...html.matchAll(/<script\b[^>]*type="module"[^>]*\ssrc="(\/[^"?#]+)/gi)].map(match => match[1]);
    const announced = new Set([...html.matchAll(/<link rel="modulepreload" href="(\/[^"?#]+)/g)].map(match => match[1]));
    const {all, eager} = moduleGraph([...announced, ...entries]);
    const imports = {};
    for (const urlPath of [...all].sort()) { const version = fileVersion(urlPath); if (version) imports[urlPath] = withVersion(urlPath, version); }
    const preload = [...eager].filter(urlPath => !announced.has(urlPath) && !entries.includes(urlPath) && imports[urlPath])
      .map(urlPath => `<link rel="modulepreload" href="${imports[urlPath]}">`).join('\n');
    const fonts = fontPreloads.map(urlPath => `<link rel="preload" as="font" type="font/woff2" crossorigin href="${withVersion(urlPath, assetVersion(urlPath))}">`).join('\n');
    const head = `<script type="importmap">${escapeJson({imports})}</script>\n`
      + `<script type="application/json" id="asset-versions">${escapeJson(versionTable())}</script>\n`
      + (fonts ? fonts + '\n' : '');
    const firstModule = html.search(/<link rel="modulepreload"|<script\b[^>]*type="module"/i);
    html = firstModule < 0 ? html.replace('</head>', head + '</head>') : html.slice(0, firstModule) + head + html.slice(firstModule);
    if (preload) {
      // After the page's own preloads and before its first script, so the opening keeps its place in the queue.
      const anchor = html.search(/<script\b[^>]*type="module"/i);
      html = html.slice(0, anchor) + preload + '\n' + html.slice(anchor);
    }
    const body = Buffer.from(html);
    return {body, version: digest(body), styles};
  }

  function send(req, res, {body, version}, cacheControl, type) {
    res.set('Cache-Control', cacheControl);
    res.set('Content-Type', type);
    res.set('ETag', `"${version}"`);
    if (req.fresh) return res.status(304).end();
    return req.method === 'HEAD' ? res.set('Content-Length', String(body.length)).end() : res.send(body);
  }

  /** Express middleware: put it ahead of express.static and the other static mounts. */
  function middleware(req, res, next) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    let urlPath;
    try { urlPath = decodeURIComponent(req.path); } catch { return next(); }
    const wanted = typeof req.query?.v === 'string' ? req.query.v : null;
    try {
      if (urlPath === '/' || urlPath === '/' + page) {
        const built = buildPage();
        return built ? send(req, res, built, PAGE, 'text/html; charset=utf-8') : next();
      }
      if (urlPath === STYLES_PATH) {
        const built = buildPage()?.styles;
        if (!built) return next();
        return send(req, res, built, wanted && wanted === built.version ? IMMUTABLE : REVALIDATE, 'text/css; charset=utf-8');
      }
      if (extension(urlPath) === '.css') {
        const found = entry(urlPath);
        if (!found) return next();
        return send(req, res, found, wanted && wanted === found.version ? IMMUTABLE : REVALIDATE, 'text/css; charset=utf-8');
      }
      if (wanted && !FIXED.test(urlPath) && locate(urlPath)) {
        // A version that is not this file's current one (a page from before a deploy, or a server not yet updated)
        // gets today's file, revalidated, so the old address is never cached with the wrong bytes.
        const current = wanted === fileVersion(urlPath) || wanted === assetVersion(urlPath);
        res.set('Cache-Control', current ? IMMUTABLE : REVALIDATE);
      }
    } catch (error) {
      return next(error);
    }
    return next();
  }

  return {middleware, locate, fileVersion, assetVersion, versionTable, buildPage, moduleGraph, ready, hashAllFolders};
}
