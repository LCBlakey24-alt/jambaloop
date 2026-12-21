// Share this release gate across browser views. Without the server-provided
// marker (including standalone Node fixtures) the original modes still work.
export function isComingSoon(mode) {
  return mode === 'slamdeck' && Boolean(globalThis.document?.querySelector('meta[name="jambaloop-lock-turnbuckle"][content="on"]'));
}
