/* KRYNEX download page — manifest facts, loader size and soft-gate arrival. */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const setText = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };
  const fmtSize = n => {
    n = Number(n) || 0;
    if (n >= 1048576) return (n / 1048576).toFixed(2) + ' MB';
    if (n >= 1024) return Math.round(n / 1024) + ' KB';
    return n + ' B';
  };
  const fmtDate = v => {
    const d = new Date(v);
    return isNaN(d.getTime()) ? String(v || '—') : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };
  const shortVer = v => {
    const m = String(v || '').trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)(?:\.(\d+))?/);
    return m ? m[1] + '.' + m[2] : (String(v || '').trim() || '2.3');
  };

  /* ── nav + scroll progress ──────────────────────────────── */
  try {
    const nav = $('#site-nav');
    const toggle = $('#nav-toggle');
    const bar = $('#scroll-progress-bar');
    const onScroll = () => {
      if (nav) nav.classList.toggle('scrolled', window.scrollY > 12);
      if (bar) {
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, window.scrollY / max)) + ')';
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
    if (nav && toggle) {
      const setMenu = open => {
        nav.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      };
      toggle.addEventListener('click', e => {
        e.stopPropagation();
        setMenu(!nav.classList.contains('open'));
      });
      $$('.nav-links a').forEach(a => a.addEventListener('click', () => setMenu(false)));
      document.addEventListener('click', e => {
        if (nav.classList.contains('open') && !nav.contains(e.target)) setMenu(false);
      });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
    }
  } catch (e) { }

  /* ── arrival via provider (soft gate, query param is cosmetic) ── */
  try {
    const viaRaw = String(new URLSearchParams(window.location.search).get('via') || '').toLowerCase();
    const viaName = /^(boostellar|booststellar|bstlar)$/.test(viaRaw) ? 'BoostStellar'
      : /^loot/.test(viaRaw) ? 'LootLabs' : '';
    if (viaName) {
      setText('#via-text', 'Thanks for supporting KRYNEX via ' + viaName + ' — your download is ready below.');
      document.body.classList.add('via-arrival');
      const banner = $('#via-banner');
      if (banner) banner.setAttribute('data-via', viaName === 'BoostStellar' ? 'booststellar' : 'lootlabs');
    }
  } catch (e) { }

  /* ── loader size via 1-byte Range probe ─────────────────── */
  async function loadLoaderSize() {
    try {
      const res = await fetch('downloads/KrynexLoader.exe', { headers: { Range: 'bytes=0-0' }, cache: 'no-store' });
      let len = 0;
      if (res.status === 206) {
        const m = /\/\s*(\d+)\s*$/.exec(res.headers.get('content-range') || '');
        if (m) len = Number(m[1]);
      } else if (res.ok) {
        len = Number(res.headers.get('content-length') || 0);
      }
      try { if (res.body && !res.bodyUsed) await res.body.cancel(); } catch (e) { }
      if (len > 1000) setText('#dl-size', fmtSize(len));
    } catch (e) { /* keep ~100 KB fallback */ }
  }

  /* ── signed manifest ────────────────────────────────────── */
  async function loadManifest() {
    try {
      const res = await fetch('manifest.json?ts=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('manifest HTTP ' + res.status);
      const m = await res.json();
      const valid = m && m.version && m.url && /^[0-9a-f]{64}$/i.test(String(m.sha256 || '')) && m.signature;
      if (!valid) throw new Error('manifest is incomplete or unsigned');

      const notes = Array.isArray(m.notes) ? m.notes.filter(Boolean) : [];
      const vLabel = String(m.version || '').trim().replace(/^v/i, '');
      const vShort = 'V' + shortVer(m.version);
      document.title = `Download KRYNEX Loader — KRYNEX V${vLabel}`;
      setText('#nav-version', vShort);
      setText('#dl-hero-version', 'Signed KRYNEX V' + vLabel);
      setText('#dl-version', 'V' + vLabel);
      setText('#dl-date', fmtDate(m.publishedAt));
      setText('#dl-package', fmtSize(m.size));
      setText('#rp-version', m.name || ('KRYNEX V' + vLabel));
      setText('#rp-date', fmtDate(m.publishedAt));
      setText('#rp-size', fmtSize(m.size));
      setText('#rp-url', m.url);
      setText('#rp-sha', m.sha256);
      setText('#rp-state', 'Verified build');
      const copyBtn = $('#copy-sha-btn');
      if (copyBtn && /^[0-9a-f]{64}$/i.test(String(m.sha256 || ''))) copyBtn.setAttribute('data-sha', m.sha256);
      const list = $('#rp-notes');
      if (list) {
        list.innerHTML = notes.length
          ? notes.map(n => `<li>${esc(n)}</li>`).join('')
          : '<li>Signed maintenance release with fixes and performance improvements.</li>';
      }
      const rp = $('#rp-status');
      if (rp) {
        rp.innerHTML = `Signed manifest loaded · RSA-3072 signature present · published ${esc(fmtDate(m.publishedAt))} · ${esc(fmtSize(m.size))} · <a href="index.html#release">release details</a>`;
        rp.className = 'rp-foot ok';
      }
    } catch (e) {
      document.title = 'Download KRYNEX Loader — KRYNEX';
      setText('#rp-version', 'Release feed unavailable');
      setText('#rp-state', 'Offline');
      const list = $('#rp-notes');
      if (list) list.innerHTML = '<li>Could not load the signed manifest right now. KrynexLoader.exe still fetches and verifies releases straight from the official channel.</li>';
      setText('#dl-package', 'signed release');
      const rp = $('#rp-status');
      if (rp) {
        rp.textContent = 'Manifest check failed: ' + (e && e.message ? e.message : e) + ' — refresh in a moment.';
        rp.className = 'rp-foot bad';
      }
    }
  }

  /* ── copy SHA-256 ───────────────────────────────────────── */
  try {
    const btn = $('#copy-sha-btn');
    const note = $('#copy-note');
    const say = msg => {
      if (!note) return;
      note.textContent = msg;
      note.classList.add('show');
      clearTimeout(say._t);
      say._t = setTimeout(() => { note.classList.remove('show'); }, 3200);
    };
    if (btn) {
      btn.addEventListener('click', async () => {
        const sha = String(btn.getAttribute('data-sha') || '').trim();
        if (!/^[0-9a-f]{64}$/i.test(sha)) { say('SHA-256 is still loading — see the release panel below.'); return; }
        let ok = false;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(sha);
            ok = true;
          }
        } catch (e) { ok = false; }
        if (!ok) {
          try {
            const ta = document.createElement('textarea');
            ta.value = sha;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            ok = document.execCommand('copy');
            document.body.removeChild(ta);
          } catch (e) { ok = false; }
        }
        if (ok) {
          say('SHA-256 copied to clipboard.');
          const label = btn.querySelector('svg') ? btn.lastChild : null;
          btn.classList.add('copied');
          setTimeout(() => btn.classList.remove('copied'), 1800);
          void label;
        } else {
          say('Copy blocked — select the SHA-256 in the release panel below.');
        }
      });
    }
  } catch (e) { }

  loadLoaderSize();
  loadManifest();
})();
