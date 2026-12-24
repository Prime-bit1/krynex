/* KRYNEX access tasks v11 — token puzzle, timing lock, pulse memory and private download link. */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const reduced = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();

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

  /* ── word-by-word reveal ────────────────────────────────── */
  const revealWordsNow = el => {
    if (!el) return;
    if (el.hasAttribute && el.hasAttribute('data-words')) el.classList.add('in');
    if (el.querySelectorAll) el.querySelectorAll('[data-words]').forEach(n => n.classList.add('in'));
  };
  try {
    if (!reduced) {
      const roots = $$('[data-words]');
      roots.forEach(el => {
        if (el.getAttribute('data-words-ready')) return;
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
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
        if (wi > 0) el.setAttribute('data-words-ready', '1');
      });
      if ('IntersectionObserver' in window) {
        const wio = new IntersectionObserver(entries => {
          for (const en of entries) {
            if (!en.isIntersecting) continue;
            en.target.classList.add('in');
            wio.unobserve(en.target);
          }
        }, { threshold: 0.15 });
        $$('[data-words-ready]').forEach(el => wio.observe(el));
      } else {
        $$('[data-words-ready]').forEach(el => el.classList.add('in'));
      }
    }
  } catch (e) { }

  /* ── scramble heading reveal ────────────────────────────── */
  const scrambleEl = el => {
    if (!el || reduced || el.getAttribute('data-scrambling') === '1') return;
    const GLYPHS = '!<>-_\\/[]{}=+*^?#01ABCDEF';
    const nodes = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.trim()) nodes.push({ node: node, orig: node.nodeValue });
    }
    if (!nodes.length) return;
    el.setAttribute('data-scrambling', '1');
    el.setAttribute('data-scrambled', '1');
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
      else {
        nodes.forEach(n => { n.node.nodeValue = n.orig; });
        el.removeAttribute('data-scrambling');
      }
    };
    requestAnimationFrame(step);
  };
  try {
    if (!reduced && 'IntersectionObserver' in window) {
      const sio = new IntersectionObserver(entries => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          scrambleEl(en.target);
          sio.unobserve(en.target);
        }
      }, { threshold: 0.3 });
      $$('[data-scramble]').forEach(el => sio.observe(el));
    }
  } catch (e) { }

  /* ── console line typer ─────────────────────────────────── */
  let termRun = 0;
  const typeTerminal = (text, delay) => {
    const el = $('#gate-term-text');
    if (!el) return;
    const my = ++termRun;
    if (reduced) { el.textContent = text; return; }
    el.textContent = '';
    let i = 0;
    const step = () => {
      if (my !== termRun) return;
      i++;
      el.textContent = text.slice(0, i);
      if (i < text.length) setTimeout(step, 15 + Math.random() * 18);
    };
    setTimeout(step, delay || 0);
  };

  /* ── task state ─────────────────────────────────────────── */
  const done = { 1: false, 2: false, 3: false };
  const cards = { 1: $('#task-1'), 2: $('#task-2'), 3: $('#task-3') };
  const states = { 1: $('#task-1-state'), 2: $('#task-2-state'), 3: $('#task-3-state') };
  const stepItems = $$('#gate-steps li');
  const progressFill = $('#gate-progress-fill');
  const taskCount = $('#task-count');
  const taskEyebrow = $('#task-eyebrow');
  const progressNote = $('#task-progress-note');
  const unlockedPanel = $('#gate-unlocked');

  const countDone = () => Number(done[1]) + Number(done[2]) + Number(done[3]);
  const updateProgress = () => {
    const n = countDone();
    if (taskCount) taskCount.textContent = String(n);
    if (taskEyebrow) taskEyebrow.textContent = n + ' of 3 tasks complete';
    if (progressFill) progressFill.style.width = (n / 3 * 100) + '%';
    if (progressNote) {
      progressNote.textContent = n === 3
        ? 'All tasks complete — your private link is ready.'
        : n === 0 ? 'Complete every task to generate your link.' : 'Keep going — ' + (3 - n) + ' task' + (3 - n === 1 ? '' : 's') + ' left.';
    }
    let activeSet = false;
    stepItems.forEach(li => {
      const step = Number(li.getAttribute('data-step'));
      const isDone = !!done[step];
      li.classList.toggle('done', isDone);
      let isActive = false;
      if (!isDone && !activeSet) { isActive = true; activeSet = true; }
      li.classList.toggle('on', isActive);
    });
  };

  const TASK_LOGS = {
    1: '[ok] task 1/3 · line rebuilt → local P = game:GetService("Players")',
    2: '[ok] task 2/3 · 3 signal phases locked',
    3: '[ok] task 3/3 · pulse sequence mirrored'
  };

  const completeTask = (n, message) => {
    if (done[n]) return;
    done[n] = true;
    if (cards[n]) cards[n].classList.add('done');
    if (states[n]) states[n].textContent = 'done';
    const hint = $('#task-' + n + '-hint');
    if (hint && message) { hint.textContent = message; hint.classList.add('ok'); }
    updateProgress();
    if (countDone() === 3) {
      typeTerminal('[ok] access granted · generating private link…', 120);
      if (progressNote) progressNote.textContent = 'All tasks complete — generating your private link…';
      setTimeout(showUnlocked, 620);
    } else {
      typeTerminal(TASK_LOGS[n] || ('[ok] task ' + n + '/3 cleared'), 120);
    }
  };

  /* ── task 1: rebuild the Luau line ──────────────────────── */
  try {
    const slotsEl = $('#token-slots');
    const bankEl = $('#token-bank');
    const checkBtn = $('#token-check');
    const resetBtn = $('#token-reset');
    const hint = $('#task-1-hint');
    const TOKENS = [
      { id: 'local', label: 'local', cls: 'tok-k' },
      { id: 'P', label: 'P', cls: '' },
      { id: '=', label: '=', cls: 'tok-p' },
      { id: 'game:GetService', label: 'game:GetService', cls: 'tok-f' },
      { id: '("Players")', label: '("Players")', cls: 'tok-s' },
      { id: 'return', label: 'return', cls: 'tok-k' },
      { id: 'print', label: 'print', cls: 'tok-f' }
    ];
    const ANSWER = ['local', 'P', '=', 'game:GetService', '("Players")'];
    const byId = {};
    TOKENS.forEach(t => { byId[t.id] = t; });
    const placed = []; // array of token ids, ordered
    let locked = false;

    const order = TOKENS.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }

    const renderSpans = (el, tok) => {
      el.textContent = '';
      const sp = document.createElement('span');
      if (tok.cls) sp.className = tok.cls;
      sp.textContent = tok.label;
      el.appendChild(sp);
    };

    const renderSlots = () => {
      if (!slotsEl) return;
      slotsEl.innerHTML = '';
      for (let i = 0; i < ANSWER.length; i++) {
        const slot = document.createElement('button');
        slot.type = 'button';
        slot.className = 'slot';
        slot.setAttribute('data-slot', String(i));
        if (locked) slot.disabled = true;
        if (placed[i]) {
          slot.classList.add('filled');
          renderSpans(slot, byId[placed[i]]);
          slot.title = 'Tap to remove';
          slot.addEventListener('click', () => {
            if (locked) return;
            placed.splice(i, 1);
            renderSlots(); renderBank();
            if (hint) { hint.textContent = ''; hint.classList.remove('ok'); }
          });
        } else {
          slot.classList.add('empty');
          const n = document.createElement('i');
          n.textContent = String(i + 1);
          slot.appendChild(n);
        }
        slotsEl.appendChild(slot);
      }
    };

    const renderBank = () => {
      if (!bankEl) return;
      bankEl.innerHTML = '';
      order.forEach(oi => {
        const tok = TOKENS[oi];
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'token-btn';
        b.setAttribute('data-token', tok.id);
        renderSpans(b, tok);
        const used = placed.includes(tok.id);
        if (used) b.classList.add('used');
        if (used || locked) b.disabled = true;
        b.addEventListener('click', () => {
          if (locked) return;
          if (placed.length >= ANSWER.length) {
            if (hint) { hint.textContent = 'All five slots are full — tap a slot to remove a token.'; hint.classList.remove('ok'); }
            return;
          }
          placed.push(tok.id);
          renderSlots(); renderBank();
          if (hint) { hint.textContent = ''; hint.classList.remove('ok'); }
        });
        bankEl.appendChild(b);
      });
    };

    if (slotsEl && bankEl) {
      renderSlots();
      renderBank();

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (locked) return;
          placed.length = 0;
          renderSlots(); renderBank();
          if (hint) { hint.textContent = ''; hint.classList.remove('ok'); }
        });
      }

      if (checkBtn) {
        checkBtn.addEventListener('click', () => {
          if (locked) return;
          if (placed.length < ANSWER.length) {
            if (hint) { hint.textContent = 'Fill all five slots first — ' + (ANSWER.length - placed.length) + ' left.'; hint.classList.remove('ok'); }
            if (slotsEl) {
              slotsEl.classList.remove('shake');
              void slotsEl.offsetWidth;
              slotsEl.classList.add('shake');
              setTimeout(() => slotsEl.classList.remove('shake'), 420);
            }
            return;
          }
          const good = placed.every((id, i) => id === ANSWER[i]);
          if (good) {
            locked = true;
            if (slotsEl) slotsEl.classList.add('valid');
            renderSlots();
            renderBank();
            if (checkBtn) checkBtn.disabled = true;
            if (resetBtn) resetBtn.disabled = true;
            completeTask(1, 'Valid Luau — the line grabs the Players service.');
          } else {
            if (hint) { hint.textContent = 'Not quite — that line would error in Luau. Reorder and try again.'; hint.classList.remove('ok'); }
            if (slotsEl) {
              slotsEl.classList.remove('shake');
              void slotsEl.offsetWidth;
              slotsEl.classList.add('shake');
              setTimeout(() => slotsEl.classList.remove('shake'), 420);
            }
          }
        });
      }
    }
  } catch (e) { }

  /* ── task 2: lock 3 timing phases ───────────────────────── */
  try {
    const track = $('#timing-track');
    const zoneEl = $('#timing-zone');
    const needle = $('#timing-needle');
    const btn = $('#timing-btn');
    const hint = $('#task-2-hint');
    const phaseEl = $('#timing-phase');
    const hitsEl = $('#timing-hits');
    const widthEl = $('#timing-width');
    const PHASES = [
      { period: 2.1, width: 22 },
      { period: 1.8, width: 17 },
      { period: 1.5, width: 13 }
    ];
    let phase = 0, hits = 0, finished = false, raf = 0, t0 = 0;
    let zoneStart = 0, zoneWidth = PHASES[0].width;
    let needlePos = 50;

    const randZone = width => {
      const min = 4;
      const max = 96 - width;
      return min + Math.random() * Math.max(0, max - min);
    };
    const paintZone = () => {
      if (zoneEl) {
        zoneEl.style.left = zoneStart.toFixed(2) + '%';
        zoneEl.style.width = zoneWidth.toFixed(2) + '%';
      }
      if (widthEl) widthEl.textContent = String(zoneWidth);
    };
    const paintNeedle = pos => {
      needlePos = pos;
      if (needle) needle.style.left = pos.toFixed(2) + '%';
    };
    const paintMeta = () => {
      if (phaseEl) phaseEl.textContent = String(Math.min(3, hits + 1));
      if (hitsEl) hitsEl.textContent = String(hits);
    };

    const loop = now => {
      if (finished) return;
      if (reduced) { paintNeedle(50); return; }
      const cfg = PHASES[phase];
      const elapsed = (now - t0) / 1000;
      const pos = (Math.sin(elapsed * (Math.PI * 2) / cfg.period) + 1) / 2 * 100;
      paintNeedle(pos);
      raf = requestAnimationFrame(loop);
    };
    const startPhase = () => {
      const cfg = PHASES[phase];
      zoneWidth = cfg.width;
      zoneStart = reduced ? (50 - cfg.width / 2) : randZone(cfg.width);
      paintZone();
      paintMeta();
      if (btn) btn.textContent = 'Lock phase ' + (phase + 1);
      if (reduced) { paintNeedle(50); return; }
      t0 = performance.now();
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    };
    const flash = cls => {
      if (!track) return;
      track.classList.remove(cls);
      void track.offsetWidth;
      track.classList.add(cls);
      setTimeout(() => track.classList.remove(cls), 380);
    };

    if (track && zoneEl && needle && btn) {
      startPhase();
      btn.addEventListener('click', () => {
        if (finished) return;
        const inside = needlePos >= zoneStart && needlePos <= zoneStart + zoneWidth;
        if (!inside) {
          flash('miss');
          if (hint) { hint.textContent = 'Missed — press when the needle is inside the green zone.'; hint.classList.remove('ok'); }
          return;
        }
        flash('hit');
        hits++;
        if (hitsEl) hitsEl.textContent = String(hits);
        if (hits >= 3) {
          finished = true;
          if (raf) cancelAnimationFrame(raf);
          if (needle) needle.style.left = '50%';
          if (btn) { btn.disabled = true; btn.textContent = 'All phases locked'; }
          if (hint) { hint.textContent = ''; hint.classList.remove('ok'); }
          completeTask(2, 'Signal locked — all three phases stabilized.');
          return;
        }
        phase = hits;
        if (hint) { hint.textContent = ''; hint.classList.remove('ok'); }
        startPhase();
      });
    }
  } catch (e) { }

  /* ── task 3: mirror the pulse sequence ──────────────────── */
  try {
    const grid = $('#pulse-grid');
    const tiles = $$('#pulse-grid button');
    const dots = $$('#pulse-dots i');
    const stepEl = $('#pulse-step');
    const statusEl = $('#pulse-status');
    const replayBtn = $('#pulse-replay');
    const hint = $('#task-3-hint');
    const LEN = 5;
    let seq = [];
    let inputIndex = 0;
    let playing = false;
    let finished = false;
    let timer = 0;
    let started = false;
    let armed = false;

    const reshuffle = () => {
      const pool = tiles.map((_, i) => i);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      seq = pool.slice(0, LEN);
    };
    const resetDots = () => {
      dots.forEach(d => d.classList.remove('on'));
      if (stepEl) stepEl.textContent = '0';
    };
    const setStatus = (text) => { if (statusEl) statusEl.textContent = text; };

    const play = () => {
      if (finished) return;
      clearTimeout(timer);
      playing = true;
      armed = false;
      inputIndex = 0;
      resetDots();
      if (grid) grid.classList.remove('shake');
      if (hint) { hint.textContent = ''; hint.classList.remove('ok'); }
      setStatus('Watch the sequence…');
      let i = 0;
      const next = () => {
        if (finished) { playing = false; return; }
        if (i >= seq.length) {
          playing = false;
          armed = true;
          setStatus('Your turn — tap the order.');
          return;
        }
        const tile = tiles[seq[i]];
        tile.classList.add('lit');
        timer = setTimeout(() => {
          tile.classList.remove('lit');
          i++;
          timer = setTimeout(next, 130);
        }, 430);
      };
      timer = setTimeout(next, 520);
    };

    if (tiles.length === 9 && grid) {
      reshuffle();
      tiles.forEach(tile => {
        tile.addEventListener('click', () => {
          if (finished) return;
          if (playing || !armed) {
            if (hint) { hint.textContent = 'Wait for the sequence to finish playing.'; hint.classList.remove('ok'); }
            return;
          }
          const idx = Number(tile.getAttribute('data-i'));
          if (idx === seq[inputIndex]) {
            tile.classList.add('hit');
            setTimeout(() => tile.classList.remove('hit'), 240);
            inputIndex++;
            if (dots[inputIndex - 1]) dots[inputIndex - 1].classList.add('on');
            if (stepEl) stepEl.textContent = String(inputIndex);
            if (inputIndex >= seq.length) {
              finished = true;
              playing = false;
              clearTimeout(timer);
              tiles.forEach(t => t.classList.add('cleared'));
              setStatus('Sequence matched.');
              completeTask(3, 'Pulse mirrored — sequence accepted.');
            }
          } else {
            inputIndex = 0;
            resetDots();
            tile.classList.add('wrong');
            setTimeout(() => tile.classList.remove('wrong'), 460);
            grid.classList.add('shake');
            if (hint) { hint.textContent = 'Wrong tile — watch the sequence again.'; hint.classList.remove('ok'); }
            setStatus('Wrong pulse — replaying…');
            playing = true;
            armed = false;
            clearTimeout(timer);
            timer = setTimeout(() => play(), 760);
          }
        });
      });

      if (replayBtn) {
        replayBtn.addEventListener('click', () => {
          if (finished) return;
          play();
        });
      }

      const startOnce = () => {
        if (started || finished) return;
        started = true;
        setStatus('Get ready…');
        play();
      };
      if ('IntersectionObserver' in window) {
        const pio = new IntersectionObserver(entries => {
          for (const en of entries) {
            if (!en.isIntersecting) continue;
            startOnce();
            pio.disconnect();
          }
        }, { rootMargin: '-30% 0px -30% 0px', threshold: 0.45 });
        pio.observe($$('#task-3')[0] || grid);
      } else {
        startOnce();
      }
    }
  } catch (e) { }

  /* ── unlock reveal + private link + countdown ───────────── */
  let countdownTimer = 0;
  let unlockUrl = '';
  function pauseCountdown(message) {
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = 0; }
    const countEl = $('#unlock-count');
    if (countEl && message) countEl.textContent = message;
  }
  function showUnlocked() {
    try {
      if (!window.KrynexUnlock) throw new Error('unlock helper missing');
      const key = window.KrynexUnlock.makeKey();
      unlockUrl = window.KrynexUnlock.makeUrl(key);
      const input = $('#unlock-link');
      const open = $('#open-unlock-link');
      const copyBtn = $('#copy-unlock-link');
      const countEl = $('#unlock-count');
      if (input) input.value = unlockUrl;
      if (open) open.setAttribute('href', unlockUrl);
      if (copyBtn) copyBtn.disabled = false;
      if (unlockedPanel) {
        unlockedPanel.hidden = false;
        unlockedPanel.classList.remove('open');
        void unlockedPanel.offsetWidth;
        unlockedPanel.classList.add('open');
        try {
          revealWordsNow(unlockedPanel);
          const h2 = unlockedPanel.querySelector('[data-scramble]');
          if (h2 && !reduced) {
            scrambleEl(h2);
          }
        } catch (e) { }
        try { unlockedPanel.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); } catch (e) { }
      }
      if (countEl) countEl.textContent = 'Opening your private download link in 5…';
      let secs = 5;
      if (countdownTimer) clearInterval(countdownTimer);
      if (!reduced) {
        countdownTimer = setInterval(() => {
          secs--;
          if (secs <= 0) {
            clearInterval(countdownTimer);
            countdownTimer = 0;
            if (countEl) countEl.textContent = 'Opening your private download link…';
            window.location.assign(unlockUrl);
            return;
          }
          if (countEl) countEl.textContent = 'Opening your private download link in ' + secs + '…';
        }, 1000);
      } else if (countEl) {
        countEl.textContent = 'Link ready — open it whenever you are.';
      }

      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          let ok = false;
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(unlockUrl); ok = true; }
          } catch (e) { ok = false; }
          if (!ok && input) {
            try { input.focus(); input.select(); ok = document.execCommand('copy'); } catch (e) { ok = false; }
          }
          copyBtn.textContent = ok ? 'Copied' : 'Press Ctrl+C';
          copyBtn.classList.toggle('copied', ok);
          setTimeout(() => { copyBtn.textContent = 'Copy link'; copyBtn.classList.remove('copied'); }, 2000);
          pauseCountdown(ok ? 'Link copied — auto-open paused. Open it whenever you are ready.' : 'Link selected — copy it with Ctrl+C.');
        });
      }
      const stay = $('#pause-unlock');
      if (stay) {
        stay.addEventListener('click', () => {
          pauseCountdown('Auto-open paused. Use Open download page when you are ready.');
        });
      }
    } catch (e) {
      if (progressNote) progressNote.textContent = 'Could not generate the link: ' + (e && e.message ? e.message : e);
    }
  }

  /* ── boot ───────────────────────────────────────────────── */
  try {
    updateProgress();
    typeTerminal('awaiting operator · 3 tasks queued', 500);
  } catch (e) { }
})();
