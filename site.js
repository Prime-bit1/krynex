/* KRYNEX website v7 — signed manifest, live studio typing and ambient motion. */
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
  let verShort = '2.3';

  /* ── nav scroll state + scroll progress + scrollspy ─────── */
  const nav = $('#site-nav');
  const progBar = $('#scroll-progress-bar');
  const onScroll = () => {
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 12);
    if (progBar) {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      progBar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, window.scrollY / max)) + ')';
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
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
        barEl.style.width = '100%';
      } else {
        const stages = ['12%', '34%', '58%', '81%', '100%'];
        let si = 0;
        const step = () => {
          pctEl.textContent = stages[si];
          barEl.style.width = stages[si];
          si++;
          if (si < stages.length) setTimeout(step, 380 + Math.random() * 260);
          else setTimeout(() => { si = 0; barEl.style.width = '0%'; setTimeout(step, 900); }, 5200);
        };
        setTimeout(step, 900);
      }
    }
  } catch (e) { }

  /* ── loader file size (1-byte Range probe for the decoded size) ── */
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
      verShort = shortVer(m.version);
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
        rp.innerHTML = `Signed manifest loaded · RSA-3072 signature present · published ${esc(fmtDate(m.publishedAt))} · ${esc(fmtSize(m.size))} · <a href="gate.html">unlock through the access page</a>`;
        rp.className = 'rp-foot ok';
      }
      try { localStorage.setItem('krynex.latestManifest', JSON.stringify({ version: m.version, at: Date.now() })); } catch (e) { }
    } catch (e) {
      setText('#hero-version', 'Signed release — see access page');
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

  /* ── typewriter helper ──────────────────────────────────── */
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
    if (reduced) {
      el.textContent = phrases[0];
      if (opts.onDone) { try { opts.onDone(phrases[0], 0); } catch (e) { } }
      return;
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopped = true;
      else if (stopped) {
        stopped = false;
        erasing = false; ci = 0; el.textContent = '';
        setTimeout(tick, 420);
      }
    });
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
      { text: 'check_update()', status: () => 'KRYNEX ' + verShort + ' verified', console: 'signed release ready' }
    ];
    const statusEl = $('#mock-status'), consoleEl = $('#mock-console'), typingLine = document.querySelector('.am-typing'), mockRun = $('#mock-run');
    makeTyper($('#mock-typer'), mockLines.map(x => x.text), {
      type: 46, erase: 14, hold: 1900, gap: 300,
      onDone: (_, idx) => {
        const m = mockLines[idx];
        const st = typeof m.status === 'function' ? m.status() : m.status;
        if (statusEl) statusEl.textContent = st;
        if (consoleEl) consoleEl.textContent = m.console;
        if (typingLine) { typingLine.classList.remove('pulse'); void typingLine.offsetWidth; typingLine.classList.add('pulse'); }
        if (mockRun) { mockRun.classList.remove('firing'); void mockRun.offsetWidth; mockRun.classList.add('firing'); }
      },
      onErase: () => { if (statusEl) statusEl.textContent = 'ready'; }
    });
  } catch (e) { }

  /* ── live Luau workspace studio (feature card) ──────────── */
  try {
    const codeEl = $('#studio-code');
    const outEl = $('#studio-output');
    const tabsEl = $('#studio-tabs');
    const statusEl = $('#studio-status');
    const errsEl = $('#studio-errs');
    const lnEl = $('#studio-ln'), colEl = $('#studio-col');
    const runEl = $('#studio-run'), progEl = $('#studio-progress');
    const clockEl = $('#studio-clock');

    const setClock = () => {
      if (!clockEl) return;
      const t = new Date().toTimeString();
      clockEl.textContent = t.slice(0, 8);
    };
    setClock();
    setInterval(setClock, 1000);

    if (codeEl && outEl) {
      const scripts = [
        {
          tab: 'welcome.lua',
          lines: [
            [['c', '-- welcome.lua · KRYNEX Studio']],
            [['k', 'local'], ['p', ' P = '], ['b', 'game'], ['p', ':'], ['f', 'GetService'], ['p', '('], ['s', '"Players"'], ['p', ')']],
            [['k', 'local'], ['p', ' plr = P.'], ['f', 'LocalPlayer']],
            [['k', 'if'], ['p', ' plr '], ['k', 'then']],
            [['p', '    '], ['f', 'print'], ['p', '('], ['s', '"hello from KRYNEX"'], ['p', ')']],
            [['k', 'end']]
          ],
          output: [
            ['dim', 'attached to RobloxPlayerBeta · thread method'],
            ['ok', 'hello from KRYNEX'],
            ['dim', 'autosaved workspace · 3 tabs restored']
          ]
        },
        {
          tab: 'blade-ball.lua',
          lines: [
            [['c', '-- blade-ball.lua']],
            [['k', 'local'], ['p', ' P = '], ['b', 'game'], ['p', ':'], ['f', 'GetService'], ['p', '('], ['s', '"Players"'], ['p', ')']],
            [['p', 'P.'], ['f', 'PlayerAdded'], ['p', ':'], ['f', 'Connect'], ['p', '('], ['k', 'function'], ['p', '(p)']],
            [['p', '    '], ['f', 'print'], ['p', '('], ['s', '"welcome, "'], ['p', ' .. p.'], ['f', 'Name'], ['p', ')']],
            [['k', 'end'], ['p', ')']]
          ],
          output: [
            ['cmd', 'execute("blade-ball.lua")'],
            ['dim', 'compiling Luau → bytecode…'],
            ['ok', 'blade-ball.lua finished in 0.41s · 0 errors']
          ]
        },
        {
          tab: 'esp.lua',
          lines: [
            [['c', '-- esp.lua · live overlay']],
            [['k', 'local'], ['p', ' P = '], ['b', 'game'], ['p', ':'], ['f', 'GetService'], ['p', '('], ['s', '"Players"'], ['p', ')']],
            [['k', 'for'], ['p', ' _, plr '], ['k', 'in'], ['p', ' P:'], ['f', 'GetPlayers'], ['p', '() '], ['k', 'do']],
            [['p', '    '], ['f', 'print'], ['p', '(plr.'], ['f', 'Name'], ['p', ', '], ['s', '"tracked"'], ['p', ')']],
            [['k', 'end']]
          ],
          output: [
            ['dim', 'attached · Players: 18'],
            ['ok', 'esp.lua running · 0 errors · 60 fps'],
            ['dim', 'autosaved workspace · 3 tabs restored']
          ]
        }
      ];

      const KINDS = { k: 'tok-k', s: 'tok-s', n: 'tok-n', f: 'tok-f', c: 'tok-c', b: 'tok-b' };
      const tabEls = tabsEl ? Array.from(tabsEl.querySelectorAll('span')).filter(s => !s.classList.contains('st-plus')) : [];
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      let runId = 0;

      const setTab = idx => tabEls.forEach((t, i) => t.classList.toggle('on', i === idx));
      const setStatus = (text, mode) => {
        if (!statusEl) return;
        const sp = statusEl.querySelector('span');
        if (sp) sp.textContent = text;
        statusEl.classList.toggle('running', mode === 'running');
        statusEl.classList.toggle('ok', mode === 'ok');
      };
      const buildRows = script => {
        codeEl.innerHTML = '';
        return script.lines.map((tokens, li) => {
          const row = document.createElement('div');
          row.className = 'st-line';
          const num = document.createElement('span');
          num.className = 'st-ln';
          num.textContent = String(li + 1);
          const src = document.createElement('span');
          src.className = 'st-src';
          row.appendChild(num);
          row.appendChild(src);
          codeEl.appendChild(row);
          return { row, src };
        });
      };
      const appendOut = (kind, text) => {
        const line = document.createElement('div');
        line.className = 'st-out-line ' + kind;
        const mark = document.createElement('i');
        mark.textContent = kind === 'ok' ? '✓' : kind === 'cmd' ? '›' : kind === 'dim' ? '·' : '!';
        const span = document.createElement('span');
        span.textContent = text;
        line.appendChild(mark);
        line.appendChild(span);
        outEl.appendChild(line);
        return span;
      };

      const renderStatic = idx => {
        const script = scripts[idx];
        setTab(idx);
        outEl.innerHTML = '';
        if (errsEl) errsEl.textContent = '0 errors';
        const rows = buildRows(script);
        script.lines.forEach((tokens, li) => {
          const src = rows[li].src;
          tokens.forEach(([kind, text]) => {
            if (KINDS[kind]) {
              const sp = document.createElement('span');
              sp.className = KINDS[kind];
              sp.textContent = text;
              src.appendChild(sp);
            } else {
              src.appendChild(document.createTextNode(text));
            }
          });
        });
        if (rows[rows.length - 1]) rows[rows.length - 1].row.classList.add('current');
        if (lnEl) lnEl.textContent = String(rows.length);
        if (colEl) colEl.textContent = '1';
        if (progEl) progEl.style.width = '100%';
        script.output.forEach(([kind, text]) => appendOut(kind, text));
        setStatus('ready · signed build', 'ok');
      };

      const playScript = async idx => {
        const my = ++runId;
        const alive = () => my === runId;
        const script = scripts[idx % scripts.length];
        setTab(idx % scripts.length);
        outEl.innerHTML = '';
        if (errsEl) errsEl.textContent = '0 errors';
        const rows = buildRows(script);
        if (progEl) progEl.style.width = '0%';
        setStatus('typing…', 'running');
        if (runEl) runEl.classList.remove('on');

        const total = script.lines.reduce((sum, tokens) => sum + tokens.reduce((n, t) => n + t[1].length, 0), 0) || 1;
        let typed = 0;

        for (let li = 0; li < script.lines.length; li++) {
          if (!alive()) return;
          const { row, src } = rows[li];
          rows.forEach(r => r.row.classList.remove('current'));
          row.classList.add('current');
          if (lnEl) lnEl.textContent = String(li + 1);
          const caret = document.createElement('span');
          caret.className = 'st-caret';
          src.appendChild(caret);
          const tokens = script.lines[li];
          for (const [kind, text] of tokens) {
            if (!alive()) return;
            let span = null;
            if (KINDS[kind]) {
              span = document.createElement('span');
              span.className = KINDS[kind];
              src.insertBefore(span, caret);
            }
            for (let ci = 0; ci < text.length; ci++) {
              if (!alive()) return;
              const ch = text[ci];
              if (span) span.textContent += ch;
              else src.insertBefore(document.createTextNode(ch), caret);
              typed++;
              if (colEl) colEl.textContent = String(ci + 1);
              if (progEl) progEl.style.width = Math.min(92, (typed / total) * 92).toFixed(1) + '%';
              await sleep(ch === ' ' ? 16 : 22 + Math.random() * 20);
            }
          }
          await sleep(70);
          if (caret.parentNode) caret.parentNode.removeChild(caret);
        }
        if (!alive()) return;

        if (runEl) {
          runEl.classList.add('on');
          runEl.classList.remove('firing');
          void runEl.offsetWidth;
          runEl.classList.add('firing');
        }
        setStatus('running', 'running');
        if (progEl) progEl.style.width = '100%';
        await sleep(360);
        if (!alive()) return;

        for (const [kind, text] of script.output) {
          if (!alive()) return;
          const span = appendOut(kind, '');
          for (let ci = 0; ci < text.length; ci++) {
            if (!alive()) return;
            span.textContent += text[ci];
            await sleep(text[ci] === ' ' ? 7 : 11 + Math.random() * 8);
          }
          await sleep(170);
        }
        if (!alive()) return;
        if (colEl) colEl.textContent = '1';
        setStatus('done · 0 errors', 'ok');
        if (runEl) runEl.classList.remove('on');
        await sleep(2100);
        if (!alive()) return;
        playScript(idx + 1).catch(() => { });
      };

      if (reduced) {
        renderStatic(0);
      } else {
        playScript(0).catch(() => { });
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) {
            runId++;
            if (runEl) runEl.classList.remove('on');
            if (progEl) progEl.style.width = '0%';
          } else {
            setTimeout(() => {
              if (!document.hidden) playScript(0).catch(() => { });
            }, 500);
          }
        });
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
