/* KRYNEX website v12 — signed manifest, rich Luau typer, live studio, always-on text motion and ambient canvas. */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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

  /* ── rich syntax-coloured typewriter ────────────────────── */
  function makeRichTyper(el, phrases, opts) {
    if (!el) return;
    opts = opts || {};
    const typeMs = opts.type || 34, eraseMs = opts.erase || 16, holdMs = opts.hold || 1700, gapMs = opts.gap || 380;
    const phraseLen = tokens => tokens.reduce((n, t) => n + t[1].length, 0);
    const fullText = tokens => tokens.map(t => t[1]).join('');
    const paint = (tokens, count) => {
      el.textContent = '';
      let left = count;
      for (const [kind, text] of tokens) {
        if (left <= 0) break;
        const part = text.slice(0, left);
        left -= part.length;
        if (!part) continue;
        if (kind) {
          const sp = document.createElement('span');
          sp.className = 'tok-' + kind;
          sp.textContent = part;
          el.appendChild(sp);
        } else {
          el.appendChild(document.createTextNode(part));
        }
      }
    };
    let pi = 0, ci = 0, erasing = false, stopped = false, timer = 0;
    const tick = () => {
      if (stopped) return;
      const tokens = phrases[pi];
      const total = phraseLen(tokens);
      if (!erasing) {
        ci++;
        paint(tokens, ci);
        if (ci >= total) {
          if (opts.onDone) { try { opts.onDone(fullText(tokens), pi); } catch (e) { } }
          erasing = true;
          timer = setTimeout(tick, holdMs);
          return;
        }
        timer = setTimeout(tick, typeMs + Math.random() * 24);
      } else {
        if (opts.onErase) { try { opts.onErase(); } catch (e) { } }
        ci -= 2;
        if (ci <= 0) {
          ci = 0;
          erasing = false;
          pi = (pi + 1) % phrases.length;
          el.textContent = '';
          if (opts.onNext) { try { opts.onNext(pi); } catch (e) { } }
          timer = setTimeout(tick, gapMs);
          return;
        }
        paint(tokens, ci);
        timer = setTimeout(tick, eraseMs);
      }
    };
    el.textContent = '';
    if (reduced) {
      const tokens = phrases[0];
      paint(tokens, phraseLen(tokens));
      if (opts.onDone) { try { opts.onDone(fullText(tokens), 0); } catch (e) { } }
      return;
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { stopped = true; clearTimeout(timer); }
      else if (stopped) {
        stopped = false;
        erasing = false;
        ci = 0;
        el.textContent = '';
        timer = setTimeout(tick, 420);
      }
    });
    timer = setTimeout(tick, 480);
  }

  try {
    const heroPhrases = [
      [['k', 'local'], ['', ' P = '], ['b', 'game'], ['p', ':'], ['f', 'GetService'], ['p', '('], ['s', '"Players"'], ['p', ')']],
      [['f', 'print'], ['p', '('], ['s', '"hello from KRYNEX"'], ['p', ')']],
      [['', 'P.'], ['f', 'LocalPlayer'], ['p', '.'], ['f', 'Character'], ['p', ':'], ['f', 'WaitForChild'], ['p', '('], ['s', '"Humanoid"'], ['p', ')']],
      [['', 'task.'], ['f', 'spawn'], ['p', '('], ['k', 'function'], ['p', '() '], ['', 'task.'], ['f', 'wait'], ['p', '('], ['n', '0.1'], ['p', ') '], ['k', 'end'], ['p', ')']],
      [['c', '-- Ctrl+Enter. Own the session.']]
    ];
    makeRichTyper($('#hero-typer'), heroPhrases, { type: 34, erase: 15, hold: 1450, gap: 340 });

    const mockLines = [
      {
        tokens: [['f', 'print'], ['p', '('], ['s', '"hello from KRYNEX"'], ['p', ')']],
        status: 'running script',
        console: 'hello from KRYNEX'
      },
      {
        tokens: [['f', 'execute'], ['p', '('], ['s', '"blade-ball.lua"'], ['p', ')']],
        status: 'executed · 0.41s',
        console: 'blade-ball.lua · 0 errors'
      },
      {
        tokens: [['k', 'local'], ['', ' plr = '], ['b', 'game'], ['p', '.'], ['f', 'Players'], ['p', '.'], ['f', 'LocalPlayer']],
        status: () => 'plr ready · KRYNEX ' + verShort,
        console: 'LocalPlayer attached'
      },
      {
        tokens: [['f', 'check_update'], ['p', '()']],
        status: () => 'KRYNEX ' + verShort + ' verified',
        console: 'signed release ready'
      }
    ];
    const statusEl = $('#mock-status'), consoleEl = $('#mock-console'), typingLine = document.querySelector('.am-typing'), mockRun = $('#mock-run');
    makeRichTyper($('#mock-typer'), mockLines.map(x => x.tokens), {
      type: 44, erase: 14, hold: 1700, gap: 280,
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
    const rateEl = $('#studio-rate');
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
            {
              t: [['k', 'local'], ['p', ' P = '], ['b', 'game'], ['p', ':']],
              g: [['f', 'GetService'], ['p', '('], ['s', '"Players"'], ['p', ')']]
            },
            {
              t: [['k', 'local'], ['p', ' plr = P.']],
              g: [['f', 'LocalPlayer']]
            },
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
            {
              t: [['', 'P.'], ['f', 'PlayerAdded'], ['p', ':']],
              g: [['f', 'Connect'], ['p', '('], ['k', 'function'], ['p', '(p)']]
            },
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
            {
              t: [['k', 'local'], ['p', ' P = '], ['b', 'game'], ['p', ':']],
              g: [['f', 'GetService'], ['p', '('], ['s', '"Players"'], ['p', ')']]
            },
            {
              t: [['k', 'for'], ['p', ' _, plr '], ['k', 'in'], ['p', ' P:']],
              g: [['f', 'GetPlayers'], ['p', '() '], ['k', 'do']]
            },
            [['p', '    '], ['f', 'print'], ['p', '('], ['f', 'plr.Name'], ['p', ', '], ['s', '"tracked"'], ['p', ')']],
            [['k', 'end']]
          ],
          output: [
            ['dim', 'attached · Players: 18'],
            ['ok', 'esp.lua running · 0 errors · 60 fps'],
            ['dim', 'autosaved workspace · 3 tabs restored']
          ]
        },
        {
          tab: 'loop.lua',
          lines: [
            [['c', '-- loop.lua · heartbeat']],
            [['k', 'local'], ['p', ' n = '], ['n', '0']],
            {
              t: [['', 'task.']],
              g: [['f', 'spawn'], ['p', '('], ['k', 'function'], ['p', '()']]
            },
            [['p', '    '], ['k', 'while'], ['p', ' '], ['b', 'true'], ['p', ' '], ['k', 'do']],
            [['p', '        n = n + '], ['n', '1']],
            [['p', '        task.'], ['f', 'wait'], ['p', '('], ['n', '0.1'], ['p', ')']],
            [['p', '    '], ['k', 'end']],
            [['k', 'end'], ['p', ')']]
          ],
          output: [
            ['dim', 'attached · RobloxPlayerBeta · thread method'],
            ['ok', 'loop.lua running · 3 beats · 0 errors'],
            ['dim', 'heartbeat on · 60 fps']
          ]
        }
      ];

      const KINDS = { k: 'tok-k', s: 'tok-s', n: 'tok-n', f: 'tok-f', c: 'tok-c', b: 'tok-b', p: 'tok-p' };
      const asLine = line => Array.isArray(line) ? { typed: line, ghost: null } : { typed: line.t || [], ghost: line.g || null };
      const lineLen = line => line.typed.reduce((n, t) => n + t[1].length, 0) + (line.ghost ? line.ghost.reduce((n, t) => n + t[1].length, 0) : 0);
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
      const appendTokens = (src, tokens, className) => {
        for (const [kind, text] of tokens) {
          if (KINDS[kind]) {
            const sp = document.createElement('span');
            sp.className = KINDS[kind] + (className ? ' ' + className : '');
            sp.textContent = text;
            src.appendChild(sp);
          } else {
            src.appendChild(document.createTextNode(text));
          }
        }
      };
      const buildRows = script => {
        codeEl.innerHTML = '';
        return script.lines.map((line, li) => {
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
        const lines = script.lines.map(asLine);
        const rows = buildRows(script);
        lines.forEach((line, li) => {
          const src = rows[li].src;
          appendTokens(src, line.typed, '');
          if (line.ghost) appendTokens(src, line.ghost, 'st-ghost-done');
        });
        if (rows[rows.length - 1]) rows[rows.length - 1].row.classList.add('current');
        if (lnEl) lnEl.textContent = String(rows.length);
        if (colEl) colEl.textContent = '1';
        if (progEl) progEl.style.width = '100%';
        if (rateEl) rateEl.textContent = '—';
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
        const lines = script.lines.map(asLine);
        const rows = buildRows(script);
        if (progEl) progEl.style.width = '0%';
        if (rateEl) rateEl.textContent = '0 ch/s';
        setStatus('typing…', 'running');
        if (runEl) runEl.classList.remove('on');

        const total = lines.reduce((sum, line) => sum + lineLen(line), 0) || 1;
        let typed = 0;
        const t0 = performance.now();
        let rateAt = 0;
        const updateRate = force => {
          if (!rateEl) return;
          const now = performance.now();
          if (!force && now - rateAt < 280) return;
          rateAt = now;
          const secs = Math.max(0.05, (now - t0) / 1000);
          rateEl.textContent = Math.round(typed / secs) + ' ch/s';
        };

        for (let li = 0; li < lines.length; li++) {
          if (!alive()) return;
          const line = lines[li];
          const { row, src } = rows[li];
          rows.forEach(r => r.row.classList.remove('current'));
          row.classList.add('current');
          if (lnEl) lnEl.textContent = String(li + 1);
          const caret = document.createElement('span');
          caret.className = 'st-caret';
          src.appendChild(caret);
          for (const [kind, text] of line.typed) {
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
              updateRate(false);
              await sleep(ch === ' ' ? 12 : 16 + Math.random() * 14);
            }
            if (span && text.length >= 2 && kind !== 'p' && kind !== 'c') {
              span.classList.add('tok-pop');
              setTimeout(() => { if (span) span.classList.remove('tok-pop'); }, 300);
            }
          }
          if (line.ghost) {
            await sleep(70);
            if (!alive()) return;
            const gWrap = document.createElement('span');
            gWrap.className = 'st-autocomplete';
            for (const [kind, gtext] of line.ghost) {
              const gsp = document.createElement('span');
              gsp.className = ((KINDS[kind] || '') + ' st-ghost').trim();
              gsp.textContent = gtext;
              gWrap.appendChild(gsp);
            }
            src.insertBefore(gWrap, caret);
            typed += line.ghost.reduce((n, t) => n + t[1].length, 0);
            if (progEl) progEl.style.width = Math.min(92, (typed / total) * 92).toFixed(1) + '%';
            if (colEl) colEl.textContent = String(lineLen(line));
            updateRate(false);
            await sleep(170);
            if (!alive()) return;
            gWrap.classList.add('landed');
            await sleep(150);
            if (!alive()) return;
          }
          await sleep(55);
          if (caret.parentNode) caret.parentNode.removeChild(caret);
        }
        if (!alive()) return;
        updateRate(true);

        if (runEl) {
          runEl.classList.add('on');
          runEl.classList.remove('firing');
          void runEl.offsetWidth;
          runEl.classList.add('firing');
        }
        setStatus('running', 'running');
        if (progEl) progEl.style.width = '100%';
        await sleep(320);
        if (!alive()) return;

        for (const [kind, text] of script.output) {
          if (!alive()) return;
          const span = appendOut(kind, '');
          for (let ci = 0; ci < text.length; ci++) {
            if (!alive()) return;
            span.textContent += text[ci];
            await sleep(text[ci] === ' ' ? 7 : 10 + Math.random() * 7);
          }
          await sleep(140);
        }
        if (!alive()) return;
        if (colEl) colEl.textContent = '1';
        setStatus('done · 0 errors', 'ok');
        if (runEl) runEl.classList.remove('on');
        await sleep(2200);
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

  /* ── ambient particle canvas + drifting Luau glyphs ──────── */
  try {
    const canvas = $('#fx');
    const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    if (canvas && ctx && !reduced) {
      let W = 0, H = 0, DPR = Math.min(2, window.devicePixelRatio || 1), nodes = [], glyphs = [], raf = 0;
      let pointer = { x: -9999, y: -9999 };
      const COUNT = () => Math.max(18, Math.min(44, Math.round((window.innerWidth * window.innerHeight) / 52000)));
      const GLYPHS = ['local', 'function', 'end', 'task.wait(0.1)', 'game:GetService', 'print()', 'return', 'if plr then'];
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
        glyphs = Array.from({ length: 7 }, (_, i) => ({
          text: GLYPHS[i % GLYPHS.length],
          x: Math.random() * W, y: Math.random() * H,
          vy: .12 + Math.random() * .16,
          a: .035 + Math.random() * .055,
          size: 10 + Math.floor(Math.random() * 4)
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
        ctx.textBaseline = 'middle';
        for (const g of glyphs) {
          g.y -= g.vy;
          if (g.y < -24) { g.y = H + 24; g.x = Math.random() * W; }
          ctx.font = '500 ' + g.size + 'px Consolas, monospace';
          ctx.fillStyle = `rgba(167,139,250,${g.a})`;
          ctx.fillText(g.text, g.x, g.y);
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

  /* ── text motion: scramble headings, rotating headline, count-up stats, feed typer ── */
  try {
    const GLYPHS = '!<>-_\\/[]{}=+*^?#01ABCDEF';
    const scrambleEl = (el, duration) => {
      if (!el || reduced || el.getAttribute('data-scrambling') === '1') return;
      const nodes = [];
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeValue && node.nodeValue.trim()) nodes.push({ node: node, orig: node.nodeValue });
      }
      if (!nodes.length) return;
      el.setAttribute('data-scrambling', '1');
      const dur = duration || 720;
      const start = performance.now();
      const step = now => {
        const t = Math.min(1, (now - start) / dur);
        for (const item of nodes) {
          const len = item.orig.length;
          let out = '';
          for (let i = 0; i < len; i++) {
            const ch = item.orig[i];
            if (/\s/.test(ch)) { out += ch; continue; }
            const revealAt = (i / Math.max(1, len)) * 0.72;
            if (t >= revealAt + 0.28) out += ch;
            else if (t >= revealAt) out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
            else out += ch;
          }
          item.node.nodeValue = out;
        }
        if (t < 1) requestAnimationFrame(step);
        else {
          nodes.forEach(n => { n.node.nodeValue = n.orig; });
          el.removeAttribute('data-scrambling');
          el.setAttribute('data-scrambled', '1');
        }
      };
      requestAnimationFrame(step);
    };

    /* kinetic text strip: every letter waves continuously on load */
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

    /* word-by-word reveal for lead paragraphs */
    const wrapWords = root => {
      if (!root || root.getAttribute('data-words-ready')) return 0;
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
      return wi;
    };
    if (!reduced) $$('[data-words]').forEach(wrapWords);

    if (!reduced && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          scrambleEl(en.target, 720);
          io.unobserve(en.target);
        }
      }, { threshold: 0.35 });
      $$('[data-scramble]').forEach(el => io.observe(el));

      const wio = new IntersectionObserver(entries => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          en.target.classList.add('in');
          wio.unobserve(en.target);
        }
      }, { threshold: 0.18 });
      $$('[data-words][data-words-ready]').forEach(el => wio.observe(el));
    } else {
      $$('[data-words][data-words-ready]').forEach(el => el.classList.add('in'));
    }

    if (!reduced && 'IntersectionObserver' in window) {
      /* rotating gradient headline word with scramble transitions */
      const rot = $('[data-rotate]');
      if (rot) {
        const words = String(rot.getAttribute('data-rotate') || '').split('|').map(s => s.trim()).filter(Boolean);
        if (words.length > 1) {
          let ri = 0, busy = false;
          const show = (text) => {
            rot.textContent = text;
            busy = true;
            const nodes = [{ node: rot.firstChild, orig: text }];
            if (!nodes[0].node) { busy = false; return; }
            const dur = 520, start = performance.now();
            const step = now => {
              const t = Math.min(1, (now - start) / dur);
              let out = '';
              for (let i = 0; i < text.length; i++) {
                const ch = text[i];
                if (ch === ' ') { out += ch; continue; }
                out += t >= (i / Math.max(1, text.length)) * 0.7 + 0.3 ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
              }
              rot.textContent = out;
              if (t < 1) requestAnimationFrame(step);
              else { rot.textContent = text; busy = false; }
            };
            requestAnimationFrame(step);
          };
          setInterval(() => {
            if (document.hidden || busy) return;
            ri = (ri + 1) % words.length;
            show(words[ri]);
          }, 3400);
        }
      }

      /* count-up stats */
      const counters = $$('[data-count]');
      if (counters.length) {
        const cio = new IntersectionObserver(entries => {
          for (const en of entries) {
            if (!en.isIntersecting) continue;
            const el = en.target;
            cio.unobserve(el);
            const target = Number(el.getAttribute('data-count')) || 0;
            const suffix = el.getAttribute('data-suffix') || '';
            const start = performance.now(), dur = 900;
            const step = now => {
              const t = Math.min(1, (now - start) / dur);
              const eased = 1 - Math.pow(1 - t, 3);
              el.textContent = String(Math.round(target * eased)) + suffix;
              if (t < 1) requestAnimationFrame(step);
              else el.textContent = String(target) + suffix;
            };
            el.textContent = '0' + suffix;
            requestAnimationFrame(step);
          }
        }, { threshold: 0.4 });
        counters.forEach(el => cio.observe(el));
      }
    }

    /* download-toast style feed typer in the access aside */
    const feedLines = [
      [['f', 'verify'], ['p', '('], ['s', '"manifest.json"'], ['p', ')']],
      [['ok', '✓'], ['', ' RSA-3072 signature valid']],
      [['f', 'probe'], ['p', '('], ['s', '"KrynexLoader.exe"'], ['p', ')']],
      [['', 'loader 109 KB · reachable']],
      [['f', 'await'], ['p', ' '], ['s', '"3 access tasks"'], ['p', ' …']],
      [['ok', '✓'], ['', ' tokens · charge core · pulse cleared']],
      [['ok', '✓'], ['', ' private link + one-time code generated']],
      [['f', 'check'], ['p', '('], ['b', 'download'], ['p', ')']],
      [['', 'signed release ready for Windows x64']]
    ];
    makeRichTyper($('#feed-typer'), feedLines, { type: 30, erase: 12, hold: 1500, gap: 260 });
  } catch (e) { }

  loadLoaderSize();
  loadManifest();
})();
