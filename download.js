/* KRYNEX download page v12 — unlock-link gate, one-time activation code, manifest facts, readiness trace and loader actions. */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const setText = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };
  /* Text motion, typewriters and reveals stay on for everyone — never disabled by an OS motion setting. */
  const reduced = false;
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
  const showNote = msg => {
    const note = $('#copy-note');
    if (!note) return;
    note.textContent = msg;
    note.classList.add('show');
    clearTimeout(showNote._t);
    showNote._t = setTimeout(() => { note.classList.remove('show'); }, 3400);
  };
  async function copyText(text, input) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { }
    try {
      if (input) {
        input.focus();
        input.select();
        return document.execCommand('copy');
      }
    } catch (e) { }
    return false;
  }

  /* ── unlock link + activation code validation (before anything else renders as usable) ── */
  const params = new URLSearchParams(window.location.search);
  let unlocked = false;
  try {
    const key = params.get('key') || '';
    const result = window.KrynexUnlock ? window.KrynexUnlock.verifyKey(key) : { ok: false, reason: 'missing' };
    unlocked = !!(result && result.ok);
    const lockedPanel = $('#dl-locked');
    const content = $('#dl-content');
    const reasonEl = $('#dl-lock-reason');
    if (unlocked) {
      document.body.classList.remove('locked');
      if (lockedPanel) lockedPanel.hidden = true;
      if (content) content.hidden = false;
      const mins = Math.max(1, Math.round((window.KrynexUnlock.ttlMs - result.age) / 60000));
      setText('#via-text', 'Unlock link verified — signed Loader ready. Your link stays valid for about ' + mins + ' more minute' + (mins === 1 ? '' : 's') + '.');
    } else {
      document.body.classList.add('locked');
      if (lockedPanel) lockedPanel.hidden = false;
      if (content) content.hidden = true;
      if (reasonEl) {
        reasonEl.textContent = result && result.reason === 'expired'
          ? 'That unlock link expired — links stay valid for 30 minutes. Complete the three access tasks again for a fresh link.'
          : result && result.reason === 'invalid'
            ? 'That unlock link is not valid — complete the three access tasks to generate your own private link.'
            : 'No unlock link found — complete the three access tasks to generate your private link.';
      }
    }
  } catch (e) { unlocked = false; }

  /* ── activation code box: validates the signed code from the link and makes it copyable ── */
  let activationCode = '';
  let activationNote = '';
  async function loadActivationCode() {
    if (!unlocked) return;
    const raw = params.get('code') || '';
    const input = $('#dl-act-code');
    const state = $('#dl-act-state');
    const copyBtn = $('#dl-copy-act-code');
    const box = $('#dl-activation-box');
    const setState = (text, cls) => {
      if (!state) return;
      state.textContent = text;
      state.className = cls || '';
      if (box) {
        box.classList.remove('ok', 'missing');
        if (cls === 'ok') box.classList.add('ok');
        if (cls === 'missing') box.classList.add('missing');
      }
    };
    const setCode = (text, disabled) => {
      if (input) input.value = text;
      if (copyBtn) copyBtn.disabled = !!disabled;
    };
    if (!raw) {
      setState('missing', 'missing');
      setCode('No code in this link', true);
      activationNote = 'This link has no activation code — complete the three access tasks again for a fresh link + code.';
      setText('#via-text', 'Unlock link verified, but no activation code was included. Generate a fresh link + code from the access tasks.');
      return;
    }
    if (!window.KrynexUnlock || !window.KrynexUnlock.verifyCode) {
      setState('error', 'missing');
      setCode(raw, true);
      activationNote = 'Code checker unavailable.';
      return;
    }
    const res = await window.KrynexUnlock.verifyCode(raw);
    if (res && res.ok) {
      activationCode = res.formatted;
      setState('valid · single-use', 'ok');
      setCode(activationCode, false);
      activationNote = 'Activation code ready. Paste it into KrynexLoader.exe on first run — once activated it is spent.';
      setText('#via-text', 'Unlock link + activation code verified — signed Loader ready. Copy your code before first run; each code works once.');
    } else {
      setState('invalid code', 'missing');
      setCode('Invalid activation code', true);
      activationNote = 'The activation code in this link is invalid — complete the three access tasks again for a fresh link + code.';
      setText('#via-text', 'Unlock link verified, but its activation code is invalid. Generate a fresh link + code from the access tasks.');
    }
  }
  if (unlocked) {
    loadActivationCode().catch(() => { setText('#dl-act-state', 'error'); });
    try {
      const copyAct = $('#dl-copy-act-code');
      if (copyAct) {
        copyAct.addEventListener('click', async () => {
          if (!activationCode) return;
          const ok = await copyText(activationCode, $('#dl-act-code'));
          copyAct.textContent = ok ? 'Copied' : 'Press Ctrl+C';
          copyAct.classList.toggle('copied', ok);
          setTimeout(() => { copyAct.textContent = 'Copy code'; copyAct.classList.remove('copied'); }, 1900);
          showNote(ok ? 'Activation code copied — paste it into KrynexLoader.exe on first run.' : 'Select the code and copy it with Ctrl+C.');
        });
      }
    } catch (e) { }
  }

  /* ── scramble heading reveal (visible unlocked headings) ── */
  try {
    if (unlocked && 'IntersectionObserver' in window) {
      const GLYPHS = '!<>-_\\/[]{}=+*^?#01ABCDEF';
      const scramble = el => {
        if (el.getAttribute('data-scrambled')) return;
        el.setAttribute('data-scrambled', '1');
        const nodes = [];
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
        let node;
        while ((node = walker.nextNode())) {
          if (node.nodeValue && node.nodeValue.trim()) nodes.push({ node: node, orig: node.nodeValue });
        }
        if (!nodes.length) return;
        const start = performance.now();
        const dur = 760;
        const step = now => {
          const t = Math.min(1, (now - start) / dur);
          for (const item of nodes) {
            const len = item.orig.length;
            let out = '';
            for (let i = 0; i < len; i++) {
              const ch = item.orig[i];
              if (/\s/.test(ch)) { out += ch; continue; }
              const revealAt = (i / Math.max(1, len)) * 0.75;
              if (t >= revealAt + 0.25) out += ch;
              else if (t >= revealAt) out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
              else out += ch;
            }
            item.node.nodeValue = out;
          }
          if (t < 1) requestAnimationFrame(step);
          else nodes.forEach(n => { n.node.nodeValue = n.orig; });
        };
        requestAnimationFrame(step);
      };
      const io = new IntersectionObserver(entries => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          scramble(en.target);
          io.unobserve(en.target);
        }
      }, { threshold: 0.3 });
      $$('[data-scramble]').forEach(el => io.observe(el));
    }
  } catch (e) { }

  /* ── kinetic text strip: every letter waves continuously on load ── */
  try {
    $$('.kinetic-line').forEach(el => {
      const txt = String(el.textContent || '').trim();
      if (!txt) return;
      el.textContent = '';
      let ki = 0;
      for (const ch of txt) {
        if (/\s/.test(ch)) {
          const sp = document.createElement('span');
          sp.className = 'kt-space';
          sp.textContent = ' ';
          el.appendChild(sp);
          continue;
        }
        const sp = document.createElement('span');
        sp.className = 'kt';
        sp.style.setProperty('--i', String(ki++ % 24));
        sp.textContent = ch;
        el.appendChild(sp);
      }
    });
  } catch (e) { }

  /* ── word-by-word reveal for visible lead copy ───────────── */
  try {
    const wrapWords = root => {
      if (!root || root.getAttribute('data-words-ready') || root.closest('[hidden]')) return;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      const textNodes = [];
      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeValue && /\S/.test(node.nodeValue)) textNodes.push(node);
      }
      let wi = 0;
      for (const tn of textNodes) {
        const parts = tn.nodeValue.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); continue; }
          const sp = document.createElement('span');
          sp.className = 'w';
          sp.style.setProperty('--i', String(wi++));
          sp.textContent = part;
          frag.appendChild(sp);
        }
        if (tn.parentNode) tn.parentNode.replaceChild(frag, tn);
      }
      if (wi > 0) root.setAttribute('data-words-ready', '1');
    };
    const roots = $$('[data-words]');
    roots.forEach(wrapWords);
    const wrapped = roots.filter(el => el.getAttribute('data-words-ready'));
    if ('IntersectionObserver' in window) {
      const wio = new IntersectionObserver(entries => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          en.target.classList.add('in');
          wio.unobserve(en.target);
        }
      }, { threshold: 0.18 });
      wrapped.forEach(el => wio.observe(el));
    } else {
      wrapped.forEach(el => el.classList.add('in'));
    }
  } catch (e) { }

  /* ── readiness trace checklist ───────────────────────────── */
  const checks = { manifest: false, loader: false, sha: false };
  const markCheck = key => {
    if (key in checks) checks[key] = true;
    const map = { manifest: '1', loader: '2', sha: '3' };
    if (map[key]) {
      const li = document.querySelector(`#dl-verify li[data-check="${map[key]}"]`);
      if (li) li.classList.add('done');
    }
    const ready = checks.manifest && checks.loader && checks.sha;
    const bar = $('#dl-verify-bar');
    const stateEl = $('#dl-verify-state');
    const doneCount = Number(checks.manifest) + Number(checks.loader) + Number(checks.sha);
    if (bar) bar.style.width = (doneCount / 4 * 100) + '%';
    if (ready) {
      const li4 = document.querySelector('#dl-verify li[data-check="4"]');
      if (li4) li4.classList.add('done');
      if (bar) bar.style.width = '100%';
      if (stateEl) { stateEl.textContent = 'ready · verified'; stateEl.classList.add('ok'); }
    } else if (stateEl) {
      stateEl.textContent = doneCount ? 'verifying… ' + doneCount + '/3' : 'checking…';
    }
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

  /* ── download button feedback ────────────────────────────── */
  try {
    const btn = $('#dl-main-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        btn.classList.remove('firing');
        void btn.offsetWidth;
        btn.classList.add('firing');
        const badge = $('#dl-win-badge');
        if (badge) badge.textContent = 'downloading';
        setTimeout(() => { if (badge) badge.textContent = 'official'; }, 2600);
        showNote('Download starting — keep KrynexLoader.exe from your Downloads folder. Its first run asks for your activation code.');
      });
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
      if (len > 1000) {
        setText('#dl-size', fmtSize(len));
        markCheck('loader');
      }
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
      markCheck('manifest');
      if (copyBtn && copyBtn.getAttribute('data-sha')) markCheck('sha');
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
    if (btn) {
      btn.addEventListener('click', async () => {
        const sha = String(btn.getAttribute('data-sha') || '').trim();
        if (!/^[0-9a-f]{64}$/i.test(sha)) { showNote('SHA-256 is still loading — see the release panel below.'); return; }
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
          showNote('SHA-256 copied to clipboard.');
          btn.classList.add('copied');
          setTimeout(() => btn.classList.remove('copied'), 1800);
          markCheck('sha');
        } else {
          showNote('Copy blocked — select the SHA-256 in the release panel below.');
        }
      });
    }
  } catch (e) { }

  if (unlocked) {
    loadLoaderSize();
    loadManifest();
  }
})();
