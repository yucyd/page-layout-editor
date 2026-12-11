(function (root) {
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  function bucket(width) { return width < 768 ? 'small' : width < 1200 ? 'medium' : 'large'; }
  function pageKey(url, width) {
    const u = new URL(url);
    // Query strings may contain tokens. Hash routers still get their own page layout.
    const route = /^#!?\//.test(u.hash) ? u.hash.split('?')[0] : '';
    return `ple:v1:${u.origin}${u.pathname}${route}:${bucket(width)}`;
  }
  function snapOffset(start, size, delta, extent, enabled) {
    if (!enabled) return delta;
    const candidates = [8 - start, extent - 8 - size - start, (extent - size) / 2 - start];
    const nearby = candidates.filter(t => Math.abs(t - delta) < 10);
    return nearby.length ? nearby.sort((a,b) => Math.abs(a-delta)-Math.abs(b-delta))[0] : delta;
  }
  function sanitizeRules(input) {
    if (!Array.isArray(input)) return [];
    return input.slice(0, 150).filter(r => r && typeof r.selector === 'string' && r.selector.length < 3000 && r.fingerprint && typeof r.fingerprint.tag === 'string')
      .map(r => ({
        selector: r.selector,
        fingerprint: {
          tag: r.fingerprint.tag,
          id: String(r.fingerprint.id || '').slice(0, 300),
          role: String(r.fingerprint.role || '').slice(0, 200),
          label: String(r.fingerprint.label || '').slice(0, 300),
          classes: Array.isArray(r.fingerprint.classes) ? r.fingerprint.classes.filter(c => typeof c === 'string').slice(0, 12) : []
        },
        dx: clamp(Number(r.dx) || 0, -10000, 10000), dy: clamp(Number(r.dy) || 0, -10000, 10000),
        width: Number.isFinite(r.width) ? clamp(r.width, 40, 10000) : null,
        height: Number.isFinite(r.height) ? clamp(r.height, 24, 10000) : null,
        order: Number.isInteger(r.order) ? clamp(r.order, -9999, 9999) : null,
        fixed: r.fixed === true,
        fixedX: clamp(Number(r.fixedX) || 0, -10000, 10000),
        fixedY: clamp(Number(r.fixedY) || 0, -10000, 10000),
        fixedWidth: Number.isFinite(r.fixedWidth) ? clamp(r.fixedWidth, 40, 10000) : null,
        fixedHeight: Number.isFinite(r.fixedHeight) ? clamp(r.fixedHeight, 24, 10000) : null
      }));
  }
  function matchesFingerprint(el, fp) {
    if (!el || el.tagName.toLowerCase() !== fp.tag) return false;
    if (fp.id && el.id !== fp.id) return false;
    if (fp.role && el.getAttribute('role') !== fp.role) return false;
    if (fp.label && el.getAttribute('aria-label') !== fp.label) return false;
    if (fp.classes.length && !fp.classes.every(c => el.classList.contains(c))) return false;
    return true;
  }
  const api = { clamp, bucket, pageKey, snapOffset, sanitizeRules, matchesFingerprint };
  root.PLECore = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
