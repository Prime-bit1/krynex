/* KRYNEX unlock link + one-time activation code — shared by gate.html and download.html.
   The link token is client-side only; the activation code is HMAC-protected and redeemed once by KrynexLoader.exe. */
(function () {
  'use strict';
  const VERSION = 'v1';
  const SALT = 'krynex-unlock-soft-gate-2026-v1|9f3c7a';
  const TTL_MS = 30 * 60 * 1000;

  const ACT_PREFIX = 'KRX';
  const ACT_ALPH = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const ACT_SECRET = 'krynex-activation-hmac-v1|5d9f1c7a3e82b406a1d7c9e2f4b80361';
  const ACT_MSG = 'krynex-activation-v1|';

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

  /* ── one-time activation code (23 chars after normalization: KRX + payload + MAC) ── */
  function normalizeCode(raw) {
    let s = String(raw == null ? '' : raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
    s = s.replace(/O/g, '0').replace(/[IL]/g, '1');
    return s;
  }

  function formatCode(norm) {
    const s = normalizeCode(norm);
    if (s.length !== 23) return s;
    return s.slice(0, 3) + '-' + s.slice(3).match(/.{1,4}/g).join('-');
  }

  function base32Encode(bytes, chars) {
    let out = '';
    let bits = 0;
    let value = 0;
    for (let i = 0; i < bytes.length && out.length < chars; i++) {
      value = (value << 8) | bytes[i];
      bits += 8;
      while (bits >= 5 && out.length < chars) {
        bits -= 5;
        out += ACT_ALPH[(value >>> bits) & 31];
        value &= (1 << bits) - 1;
      }
    }
    if (out.length < chars && bits > 0) out += ACT_ALPH[(value << (5 - bits)) & 31];
    return out.slice(0, chars);
  }

  function hmacKey() {
    if (!window.crypto || !window.crypto.subtle) return Promise.reject(new Error('WebCrypto unavailable'));
    const raw = new TextEncoder().encode(ACT_SECRET);
    return window.crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  }

  async function macChars(payload12) {
    const key = await hmacKey();
    const sig = await window.crypto.subtle.sign('HMAC', key, new TextEncoder().encode(ACT_MSG + payload12));
    return base32Encode(new Uint8Array(sig).slice(0, 5), 8);
  }

  async function makeCode() {
    const bytes = new Uint8Array(12);
    window.crypto.getRandomValues(bytes);
    let payload = '';
    for (let i = 0; i < 12; i++) payload += ACT_ALPH[bytes[i] & 31];
    const mac = await macChars(payload);
    return formatCode(ACT_PREFIX + payload + mac);
  }

  async function verifyCode(raw) {
    const norm = normalizeCode(raw);
    if (norm.length !== 23 || !norm.startsWith(ACT_PREFIX)) return { ok: false, reason: 'format' };
    const body = norm.slice(ACT_PREFIX.length);
    for (let i = 0; i < body.length; i++) {
      if (ACT_ALPH.indexOf(body[i]) < 0) return { ok: false, reason: 'format' };
    }
    const payload = body.slice(0, 12);
    const mac = body.slice(12, 20);
    let expect;
    try { expect = await macChars(payload); } catch (e) { return { ok: false, reason: 'crypto' }; }
    let diff = 0;
    for (let i = 0; i < 8; i++) diff |= mac.charCodeAt(i) ^ expect.charCodeAt(i);
    if (diff !== 0) return { ok: false, reason: 'signature' };
    return { ok: true, code: norm, formatted: formatCode(norm) };
  }

  function makeUrl(key, code) {
    const q = 'key=' + encodeURIComponent(key) + (code ? '&code=' + encodeURIComponent(code) : '');
    try {
      return new URL('download.html?' + q, window.location.href).href;
    } catch (e) {
      return 'download.html?' + q;
    }
  }

  window.KrynexUnlock = {
    version: VERSION,
    ttlMs: TTL_MS,
    makeKey: makeKey,
    verifyKey: verifyKey,
    makeUrl: makeUrl,
    makeCode: makeCode,
    verifyCode: verifyCode,
    normalizeCode: normalizeCode,
    formatCode: formatCode
  };
})();
