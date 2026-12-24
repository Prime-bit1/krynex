/* KRYNEX unlock link — soft access-gate tokens shared by gate.html and download.html.
   The token is checked client-side only: it gates the download page UI, not the raw file. */
(function () {
  'use strict';
  const VERSION = 'v1';
  const SALT = 'krynex-unlock-soft-gate-2026-v1|9f3c7a';
  const TTL_MS = 30 * 60 * 1000;

  function mix(str) {
    let h1 = 0x811c9dc5;
    let h2 = 0x1000193;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= c + i;
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return (h1 >>> 0).toString(36) + '-' + (h2 >>> 0).toString(36);
  }

  function makeKey(now) {
    const issued = Number(now) || Date.now();
    const rand = Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 6);
    const payload = VERSION + '.' + issued.toString(36) + '.' + rand;
    return payload + '.' + mix(payload + SALT);
  }

  function verifyKey(key) {
    if (!key) return { ok: false, reason: 'missing' };
    const s = String(key).trim();
    const parts = s.split('.');
    if (parts.length !== 4 || parts[0] !== VERSION) return { ok: false, reason: 'invalid' };
    const issued = parseInt(parts[1], 36);
    if (!isFinite(issued) || issued <= 0) return { ok: false, reason: 'invalid' };
    const expect = mix(parts[0] + '.' + parts[1] + '.' + parts[2] + SALT);
    if (parts[3] !== expect) return { ok: false, reason: 'invalid' };
    const age = Date.now() - issued;
    if (age > TTL_MS) return { ok: false, reason: 'expired' };
    if (age < -60000) return { ok: false, reason: 'invalid' };
    return { ok: true, issued: issued, age: age };
  }

  function makeUrl(key) {
    try {
      return new URL('download.html?key=' + encodeURIComponent(key), window.location.href).href;
    } catch (e) {
      return 'download.html?key=' + encodeURIComponent(key);
    }
  }

  window.KrynexUnlock = {
    version: VERSION,
    ttlMs: TTL_MS,
    makeKey: makeKey,
    verifyKey: verifyKey,
    makeUrl: makeUrl
  };
})();
