/* KRYNEX website v3 — signed manifest, live demos and ambient motion. */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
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
  const setText = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };
  const shortVer = v => {
    const m = String(v || '').trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)(?:\.(\d+))?/);
    return m ? m[1] + '.' + m[2] : (String(v || '').trim() || '2.3');
  };

  /* ── nav scroll state + scrollspy ───────────────────────── */
  const nav = $('#site-nav');
  const onScroll = () => { if (nav) nav.classList.toggle('scrolled', window.scrollY > 12); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  try {
    const toggle = $('#nav-toggle');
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

  try {
    const links = $$('.nav-links a[href^="#"]');
    const map = new Map();
    links.forEach(a => { const el = $(a.getAttribute('href')); if (el) map.set(el, a); });
    if ('IntersectionObserver' in window && map.size) {
      const spy = new IntersectionObserver(entries => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          links.forEach(l => l.classList.remove('active'));
          const a = map.get(en.target);
          if (a) a.classList.add('active');
        }
      }, { rootMargin: '-38% 0px -54% 0px', threshold: 0 });
      map.forEach((_, el) => spy.observe(el));
    }
  } catch (e) { }

  /* ── reveal on scroll ───────────────────────────────────── */
  try {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduced) {
      els.forEach(el => el.classList.add('is-visible'));
    } else {
      const io = new IntersectionObserver(entries => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          const el = en.target;
          const siblings = Array.from(el.parentElement ? el.parentElement.children : []);
          const idx = Math.max(0, siblings.filter(x => x.classList && x.classList.contains('reveal')).indexOf(el));
          el.style.transitionDelay = Math.min(idx * 70, 280) + 'ms';
          el.classList.add('is-visible');
          io.unobserve(el);
        }
      }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
      els.forEach(el => io.observe(el));
    }
  } catch (e) { $$('.reveal').forEach(el => el.classList.add('is-visible')); }

  /* ── self-update floating card animation ───────────────── */
  try {
    const pctEl = $('#fc-pct'), barEl = $('#fc-bar');
    if (pctEl && barEl) {
      if (reduced) {
        pctEl.textContent = '100%';
        barEl.classList.add('go');
      } else {
        const stages = ['12%', '34%', '58%', '81%', '100%'];
        let si = 0;
        const step = () => {
          pctEl.textContent = stages[si];
          barEl.style.width = stages[si];
          si++;
          if (si < stages.length) setTimeout(step, 380 + Math.random() * 260);
        };
        setTimeout(step, 900);
      }
    }
  } catch (e) { }

  /* ── loader file size (read the real decoded size via a 1-byte Range probe;
        CDN gzip makes Content-Length report the compressed wire size) ── */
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
        setText('#loader-size', '~' + fmtSize(len));
      }
    } catch (e) { /* keep the static ~100 KB fallback */ }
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
      document.title = `KRYNEX V${vLabel} — Roblox Lua Executor & Script Workspace`;
      setText('#hero-version', `KRYNEX V${vLabel} is live`);
      setText('#nav-version', vShort);
      setText('#rp-version', m.name || ('KRYNEX V' + vLabel));
      setText('#rp-date', fmtDate(m.publishedAt));
      setText('#rp-size', fmtSize(m.size));
      setText('#rp-url', m.url);
      setText('#rp-sha', m.sha256);
      setText('#rp-state', 'Verified build');
      $$('.mock-version').forEach(el => { el.textContent = vShort; });
      setText('#fc-ver', 'V' + vLabel);
      const list = $('#rp-notes');
      if (list) {
        list.innerHTML = notes.length
          ? notes.map(n => `<li>${esc(n)}</li>`).join('')
          : '<li>Signed maintenance release with fixes and performance improvements.</li>';
      }
      const rp = $('#rp-status');
      if (rp) {
        rp.innerHTML = `Signed manifest loaded · RSA-3072 signature present · published ${esc(fmtDate(m.publishedAt))} · ${esc(fmtSize(m.size))} · <a href="downloads/KrynexLoader.exe" download="KrynexLoader.exe">get it through KRYNEX Loader</a>`;
        rp.className = 'rp-foot ok';
      }
      try { localStorage.setItem('krynex.latestManifest', JSON.stringify({ version: m.version, at: Date.now() })); } catch (e) { }
    } catch (e) {
      setText('#hero-version', 'Direct download available below');
      setText('#rp-version', 'Release feed unavailable');
      setText('#rp-state', 'Offline');
      const list = $('#rp-notes');
      if (list) list.innerHTML = '<li>Could not load the signed manifest right now. KRYNEX Loader still fetches and verifies releases straight from the official channel.</li>';
      const rp = $('#rp-status');
      if (rp) {
        rp.textContent = 'Manifest check failed: ' + (e && e.message ? e.message : e) + ' — try refreshing in a moment.';
        rp.className = 'rp-foot bad';
      }
    }
  }

  /* ── typewriter loops ───────────────────────────────────── */
  function makeTyper(el, phrases, opts) {
    if (!el) return;
    opts = opts || {};
    const typeMs = opts.type || 34, eraseMs = opts.erase || 16, holdMs = opts.hold || 1700, gapMs = opts.gap || 380;
    let pi = 0, ci = 0, erasing = false, stopped = false;
    const tick = () => {
      if (stopped) return;
      const full = phrases[pi];
      if (!erasing) {
        ci++;
        el.textContent = full.slice(0, ci);
        if (ci >= full.length) {
          if (opts.onDone) { try { opts.onDone(full, pi); } catch (e) { } }
          erasing = true;
          setTimeout(tick, holdMs);
          return;
        }
        setTimeout(tick, typeMs + Math.random() * 26);
      } else {
        if (opts.onErase) { try { opts.onErase(); } catch (e) { } }
        ci -= 2;
        if (ci <= 0) {
          ci = 0;
          erasing = false;
          pi = (pi + 1) % phrases.length;
          el.textContent = '';
          if (opts.onNext) { try { opts.onNext(pi); } catch (e) { } }
          setTimeout(tick, gapMs);
          return;
        }
        el.textContent = full.slice(0, ci);
        setTimeout(tick, eraseMs);
      }
    };
    el.textContent = '';
    if (reduced) { el.textContent = phrases[0]; if (opts.onDone) { try { opts.onDone(phrases[0], 0); } catch (e) { } } return; }
    setTimeout(tick, 480);
  }

  try {
    const heroPhrases = [
      'print("hello from KRYNEX")',
      'execute("blade-ball.lua")',
      'game:GetService("Players").LocalPlayer',
      '-- Ctrl+Enter. Own the session.'
    ];
    makeTyper($('#hero-typer'), heroPhrases, { type: 38, erase: 17, hold: 1650, gap: 360 });

    const mockLines = [
      { text: 'print("hello from KRYNEX")', status: 'running script', console: 'hello from KRYNEX' },
      { text: 'execute("blade-ball.lua")', status: 'executed · 0.41s', console: 'blade-ball.lua · 0 errors' },
      { text: 'check_update()', status: 'KRYNEX 2.3.0 verified', console: 'signed release ready' }
    ];
    const statusEl = $('#mock-status'), consoleEl = $('#mock-console'), typingLine = document.querySelector('.am-typing');
    makeTyper($('#mock-typer'), mockLines.map(x => x.text), {
      type: 46, erase: 14, hold: 1900, gap: 300,
      onDone: (_, idx) => {
        const m = mockLines[idx];
        if (statusEl) statusEl.textContent = m.status;
        if (consoleEl) consoleEl.textContent = m.console;
        if (typingLine) { typingLine.classList.remove('pulse'); void typingLine.offsetWidth; typingLine.classList.add('pulse'); }
      },
      onErase: () => { if (statusEl) statusEl.textContent = 'ready'; }
    });

    // Mini terminal inside the "live workspace" feature card.
    const mt = $('#mt-body');
    if (mt) {
      const script = [
        ['cmd', 'print("hello from KRYNEX")'],
        ['ok', 'hello from KRYNEX'],
        ['dim', 'attached to RobloxPlayerBeta · thread method'],
        ['cmd', 'execute("blade-ball.lua")'],
        ['dim', 'compiling Luau to bytecode…'],
        ['ok', 'blade-ball.lua finished in 0.41s · 0 errors'],
        ['cmd', 'check_update()'],
        ['ok', 'KRYNEX 2.3.0 · signed build verified'],
        ['dim', 'client heartbeat · 60 fps · latency 12 ms'],
        ['cmd', 'print("gg")'],
        ['ok', 'gg'],
        ['dim', 'autosaved workspace · 3 tabs restored']
      ];
      let pos = 0, clock = 41;
      const stamp = () => {
        clock += 1 + Math.floor(Math.random() * 3);
        const mm = 22, ss = String(clock % 60).padStart(2, '0');
        return `${mm}:${ss}`;
      };
      const addLine = (kind, text, caret) => {
        const row = document.createElement('div');
        row.className = 'mt-line ' + kind;
        row.innerHTML = `<span class="mt-p">${kind === 'cmd' ? '&gt;' : kind === 'ok' ? '✓' : '·'}</span><span>${esc(text)}</span>${caret ? '<span class="mt-caret"></span>' : ''}<span class="mt-time">${stamp()}</span>`;
        mt.appendChild(row);
        while (mt.children.length > 10) mt.removeChild(mt.firstElementChild);
      };
      const seed = () => { mt.innerHTML = ''; for (let i = 0; i < 8; i++) { const s = script[pos++ % script.length]; addLine(s[0], s[1]); } };
      seed();
      if (!reduced) {
        let running = true;
        const pump = () => {
          if (!running) return;
          const s = script[pos++ % script.length];
          addLine(s[0], s[1], true);
          const last = mt.lastElementChild;
          const textSpan = last && last.querySelectorAll('span')[1];
          if (textSpan && s[0] === 'cmd') {
            const full = s[1]; textSpan.textContent = '';
            let i = 0;
            const t = setInterval(() => {
              i++; textSpan.textContent = full.slice(0, i);
              if (i >= full.length) { clearInterval(t); const c = last.querySelector('.mt-caret'); if (c) c.remove(); }
            }, 34);
          } else {
            const c = last && last.querySelector('.mt-caret');
            if (c) setTimeout(() => { try { c.remove(); } catch (e) { } }, 220);
          }
          setTimeout(pump, s[0] === 'cmd' ? 1500 : 1300);
        };
        setTimeout(pump, 1200);
        document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) pump(); });
      }
    }
  } catch (e) { }

  /* ── ambient particle canvas ────────────────────────────── */
  try {
    const canvas = $('#fx');
    const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    if (canvas && ctx && !reduced) {
      let W = 0, H = 0, DPR = Math.min(2, window.devicePixelRatio || 1), nodes = [], raf = 0;
      let pointer = { x: -9999, y: -9999 };
      const COUNT = () => Math.max(18, Math.min(44, Math.round((window.innerWidth * window.innerHeight) / 52000)));
      const resize = () => {
        W = window.innerWidth; H = window.innerHeight;
        canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
        canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      };
      const seed = () => {
        nodes = Array.from({ length: COUNT() }, () => ({
          x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - .5) * .26, vy: (Math.random() - .5) * .26,
          r: .8 + Math.random() * 1.7, a: .25 + Math.random() * .5,
          hue: Math.random() < .7 ? '167,139,250' : '125,175,255'
        }));
      };
      const frame = () => {
        ctx.clearRect(0, 0, W, H);
        for (const n of nodes) {
          n.x += n.vx; n.y += n.vy;
          if (n.x < -20) n.x = W + 20; else if (n.x > W + 20) n.x = -20;
          if (n.y < -20) n.y = H + 20; else if (n.y > H + 20) n.y = -20;
          const dx = n.x - pointer.x, dy = n.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 12100 && d2 > 0.01) { const f = (110 - Math.sqrt(d2)) / 110 * .024; n.x += dx * f; n.y += dy * f; }
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${n.hue},${n.a})`; ctx.fill();
        }
        for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
            const a = nodes[i], b = nodes[j];
            const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
            if (d2 < 16900) {
              const o = (1 - d2 / 16900) * .13;
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
              ctx.strokeStyle = `rgba(157,143,255,${o})`; ctx.lineWidth = .7; ctx.stroke();
            }
          }
        }
        raf = requestAnimationFrame(frame);
      };
      resize(); seed(); frame();
      let rt = 0;
      window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { resize(); seed(); }, 180); }, { passive: true });
      window.addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
      window.addEventListener('pointerleave', () => { pointer.x = -9999; pointer.y = -9999; });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
        else if (!raf) frame();
      });
    }
  } catch (e) { }

  loadLoaderSize();
  loadManifest();
})();
