// The versioned address of a picture, sound or film built in a script (faster loading, 6 December 2026).
//
// The server puts a small table in the page (#asset-versions): the version of every folder of pictures, sounds and
// films, which changes whenever any file in that folder changes, and the version of each picture at the top of the
// site. A versioned address is cached by the browser for a year without asking the server again, so a voice line
// that has played once starts at once next time, and its address changes as soon as its recording does, keeping it
// in step with the caption timings in the script that names it.
//
// Without the table (a test, an older page, a folder still being hashed after a restart) the plain address is
// returned, and the browser checks with the server as it always did.
let table;

function readTable() {
  try {
    const element = globalThis.document?.getElementById?.('asset-versions');
    const parsed = element ? JSON.parse(element.textContent || '{}') : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/** `/audio/duo/x.mp3` → `/audio/duo/x.mp3?v=<folder version>`, or the address unchanged when it has none. */
export function assetUrl(path) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.includes('?') || path.includes('#')) return path;
  table ??= readTable();
  const version = table[path] ?? table[path.slice(0, path.lastIndexOf('/') + 1)];
  return typeof version === 'string' && version ? `${path}?v=${version}` : path;
}

/** For tests: forget the table so the next call reads it again. */
export function resetAssetUrls(next) {
  table = next;
}
