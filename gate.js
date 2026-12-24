/* KRYNEX access tasks v12 — token rebuild, tap-charge core, pulse memory, private link + one-time activation code. */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  /* Text motion stays on for everyone — no OS motion setting disables the site typing/reveal effects. */
  const reduced = false;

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

  /* ── word-by-word reveal ────────────────────────────────── */
  const revealWordsNow = el => {
    if (!el) return;
    if (el.hasAttribute && el.hasAttribute('data-words')) el.classList.add('in');
    if (el.querySelectorAll) el.querySelectorAll('[data-words]').forEach(n => n.classList.add('in'));
  };
  try {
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
      }, { threshold: 0.12 });
      $$('[data-words][data-words-ready]').forEach(el => wio.observe(el));
    } else {
      $$('[data-words][data-words-ready]').forEach(el => el.classList.add('in'));
    }
  } catch (e) { }

  /* ── scramble heading reveal ────────────────────────────── */
  const scrambleEl = el => {
    if (!el || el.getAttribute('data-scrambling') === '1') return;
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
    if ('IntersectionObserver' in window) {
      const sio = new IntersectionObserver(entries => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          scrambleEl(en.target);
          sio.unobserve(en.target);
        }
      }, { threshold: 0.3 });
      $$('[data-scramble]').forEach(el => sio.observe(el));
    } else {
      $$('[data-scramble]').forEach(el => scrambleEl(el));
    }
  } catch (e) { }

  /* ── terminal: looping teases until a task logs a line, then resumes looping ── */
  const TERM_LOOP = [
    'awaiting operator · 3 tasks queued',
    'task 01 · rebuild the Luau line',
    'task 02 · charge the link core',
    'task 03 · mirror the pulse sequence',
    'rewards · private 30-min link + one-time activation code'
  ];
  let termSeq = 0;
  let termTimer = 0;
  const termEl = () => $('#gate-term-text');
  function stopTerm() {
    clearTimeout(termTimer);
    termTimer = 0;
    return ++termSeq;
  }
  function typeOnce(text, delay, resumeLoop) {
    stopTerm();
    const my = termSeq;
    const el = termEl();
    if (!el) return;
    el.textContent = '';
    let i = 0;
    const step = () => {
      if (my !== termSeq) return;
      i++;
      el.textContent = text.slice(0, i);
      if (i < text.length) termTimer = setTimeout(step, 13 + Math.random() * 14);
      else if (resumeLoop) termTimer = setTimeout(() => { if (my === termSeq) startTermLoop(260); }, 6500);
    };
    termTimer = setTimeout(step, delay == null ? 120 : delay);
  }
  function startTermLoop(delay) {
    stopTerm();
    const my = termSeq;
    const el = termEl();
    if (!el) return;
    let li = 0;
    const nextLine = () => {
      if (my !== termSeq) return;
      const text = TERM_LOOP[li % TERM_LOOP.length];
      el.textContent = '';
      let i = 0;
      const type = () => {
        if (my !== termSeq) return;
        i++;
        el.textContent = text.slice(0, i);
        if (i < text.length) termTimer = setTimeout(type, 20 + Math.random() * 20);
        else termTimer = setTimeout(erase, 1700);
      };
      const erase = () => {
        if (my !== termSeq) return;
        let cur = text;
        const step = () => {
          if (my !== termSeq) return;
          cur = cur.slice(0, -1);
          el.textContent = cur;
          if (cur.length) termTimer = setTimeout(step, 8);
          else {
            li++;
            termTimer = setTimeout(nextLine, 240);
          }
        };
        step();
      };
      termTimer = setTimeout(type, 200);
    };
    termTimer = setTimeout(nextLine, delay == null ? 320 : delay);
  }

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
        ? 'All tasks complete — your private link and activation code are ready.'
        : n === 0 ? 'Complete every task to generate your link and activation code.'
          : 'Keep going — ' + (3 - n) + ' task' + (3 - n === 1 ? '' : 's') + ' left.';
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
    2: '[ok] task 2/3 · power core charged to 100%',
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
      typeOnce('[ok] access granted · generating private link + one-time code…', 120, false);
      if (progressNote) progressNote.textContent = 'All tasks complete — generating your private link and activation code…';
      setTimeout(showUnlocked, 620);
    } else {
      typeOnce(TASK_LOGS[n] || ('[ok] task ' + n + '/3 cleared'), 120, true);
    }
  };

  /* ── task 1: rebuild the Luau line (guided tap in reference order) ── */
  try {
    const slotsEl = $('#token-slots');
    const bankEl = $('#token-bank');
    const hintBtn = $('#token-hint');
    const resetBtn = $('#token-reset');
    const hint = $('#task-1-hint');
    const TOKENS = [
      { id: 'local', label: 'local', cls: 'tok-k' },
      { id: 'P', label: 'P', cls: '' },
      { id: '=', label: '=', cls: 'tok-p' },
      { id: 'game:GetService', label: 'game:GetService', cls: 'tok-f' },
      { id: '("Players")', label: '("Players")', cls: 'tok-s' }
    ];
    const ANSWER = TOKENS.map(t => t.id);
    const SLOT_HINTS = ['keyword', 'name', 'equals', 'service', 'call'];
    const byId = {};
    TOKENS.forEach(t => { byId[t.id] = t; });
    const placed = [];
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
        slot.disabled = true;
        if (placed[i]) {
          slot.classList.add('filled');
          renderSpans(slot, byId[placed[i]]);
        } else {
          slot.classList.add('empty');
          if (i === placed.length && !locked) slot.classList.add('next');
          const n = document.createElement('i');
          n.textContent = String(i + 1);
          const em = document.createElement('em');
          em.textContent = SLOT_HINTS[i];
          slot.appendChild(n);
          slot.appendChild(em);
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
          const want = byId[ANSWER[placed.length]];
          if (!want) return;
          if (tok.id !== want.id) {
            b.classList.remove('wrong');
            void b.offsetWidth;
            b.classList.add('wrong');
            setTimeout(() => b.classList.remove('wrong'), 420);
            if (hint) {
              hint.textContent = 'Not that one yet — tap "' + want.label + '" next (follow the target line). The next slot is highlighted.';
              hint.classList.remove('ok');
            }
            return;
          }
          placed.push(tok.id);
          if (hint) { hint.textContent = ''; hint.classList.remove('ok'); }
          if (placed.length === ANSWER.length) {
            locked = true;
            if (slotsEl) slotsEl.classList.add('valid');
            renderSlots();
            renderBank();
            if (hintBtn) hintBtn.disabled = true;
            if (resetBtn) resetBtn.disabled = true;
            completeTask(1, 'Valid Luau — the line grabs the Players service.');
            return;
          }
          renderSlots();
          renderBank();
          const next = byId[ANSWER[placed.length]];
          if (next && hint) hint.textContent = 'Nice — next tap "' + next.label + '".';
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
          if (bankEl) bankEl.querySelectorAll('.token-btn.hinted').forEach(b => b.classList.remove('hinted'));
          renderSlots();
          renderBank();
          if (hint) { hint.textContent = ''; hint.classList.remove('ok'); }
        });
      }

      if (hintBtn) {
        hintBtn.addEventListener('click', () => {
          if (locked) return;
          const next = byId[ANSWER[placed.length]];
          if (!next) return;
          const btn = bankEl.querySelector('.token-btn[data-token="' + CSS.escape(next.id) + '"]');
          if (btn) {
            bankEl.querySelectorAll('.token-btn.hinted').forEach(b => b.classList.remove('hinted'));
            btn.classList.add('hinted');
            setTimeout(() => btn.classList.remove('hinted'), 2400);
          }
          if (hint) {
            hint.textContent = 'Next token: "' + next.label + '" — tap it to fill slot ' + (placed.length + 1) + '.';
            hint.classList.remove('ok');
          }
        });
      }
    }
  } catch (e) { }

  /* ── task 2: charge the link core (10 steady taps, no timing) ── */
  try {
    const core = $('#charge-core');
    const ring = $('#charge-ring-fg');
    const pctEl = $('#charge-pct');
    const labelEl = $('#charge-label');
    const tapsEl = $('#charge-taps');
    const barFill = $('#charge-bar-fill');
    const hint = $('#task-2-hint');
    const CIRC = 2 * Math.PI * 52;
    const PER_TAP = 10;
    let charge = 0, taps = 0, finished = false;

    if (ring) {
      ring.style.strokeDasharray = CIRC.toFixed(2);
      ring.style.strokeDashoffset = CIRC.toFixed(2);
    }
    const paint = () => {
      if (pctEl) pctEl.textContent = Math.floor(charge) + '%';
      if (ring) ring.style.strokeDashoffset = (CIRC * (1 - charge / 100)).toFixed(2);
      if (barFill) barFill.style.width = charge.toFixed(1) + '%';
      if (tapsEl) tapsEl.textContent = String(taps);
    };
    paint();

    if (core) {
      core.addEventListener('click', () => {
        if (finished) return;
        taps++;
        charge = Math.min(100, charge + PER_TAP);
        paint();
        core.classList.remove('tap');
        void core.offsetWidth;
        core.classList.add('tap');
        if (hint) { hint.textContent = ''; hint.classList.remove('ok'); }
        if (charge >= 100) {
          finished = true;
          charge = 100;
          paint();
          core.classList.add('charged');
          core.disabled = true;
          if (labelEl) labelEl.textContent = 'CHARGED';
          completeTask(2, 'Fully charged — the download link is energized.');
        }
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
    const setStatus = text => { if (statusEl) statusEl.textContent = text; };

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
              armed = false;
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

  /* ── unlock reveal + private link + one-time activation code + countdown ── */
  let countdownTimer = 0;
  let unlockUrl = '';
  let activationCode = '';
  function pauseCountdown(message) {
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = 0; }
    const countEl = $('#unlock-count');
    if (countEl && message) countEl.textContent = message;
  }
  async function copyText(text, fallbackInput) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { }
    try {
      if (fallbackInput) {
        fallbackInput.focus();
        fallbackInput.select();
        return document.execCommand('copy');
      }
    } catch (e) { }
    return false;
  }
  async function showUnlocked() {
    try {
      if (!window.KrynexUnlock) throw new Error('unlock helper missing');
      const key = window.KrynexUnlock.makeKey();
      const codeInput = $('#activation-code');
      let code = '';
      try {
        code = await window.KrynexUnlock.makeCode();
        activationCode = code;
      } catch (e) {
        if (codeInput) codeInput.value = 'Code generation failed';
        if (progressNote) progressNote.textContent = 'Activation code could not be generated: ' + (e && e.message ? e.message : e);
      }
      if (code && codeInput) codeInput.value = code;
      unlockUrl = window.KrynexUnlock.makeUrl(key, code);
      const input = $('#unlock-link');
      const open = $('#open-unlock-link');
      const copyBtn = $('#copy-unlock-link');
      const copyCodeBtn = $('#copy-activation-code');
      const countEl = $('#unlock-count');
      if (input) input.value = unlockUrl;
      if (open) open.setAttribute('href', unlockUrl);
      if (copyBtn) copyBtn.disabled = false;
      if (copyCodeBtn) copyCodeBtn.disabled = !code;
      if (unlockedPanel) {
        unlockedPanel.hidden = false;
        unlockedPanel.classList.remove('open');
        void unlockedPanel.offsetWidth;
        unlockedPanel.classList.add('open');
        try {
          revealWordsNow(unlockedPanel);
          const h2 = unlockedPanel.querySelector('[data-scramble]');
          if (h2) scrambleEl(h2);
        } catch (e) { }
        try { unlockedPanel.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { }
      }
      if (countEl) countEl.textContent = 'Opening your private download link in 5…';
      let secs = 5;
      if (countdownTimer) clearInterval(countdownTimer);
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

      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          const ok = await copyText(unlockUrl, input);
          copyBtn.textContent = ok ? 'Copied' : 'Press Ctrl+C';
          copyBtn.classList.toggle('copied', ok);
          setTimeout(() => { copyBtn.textContent = 'Copy link'; copyBtn.classList.remove('copied'); }, 2000);
          pauseCountdown(ok ? 'Link copied — auto-open paused. Open it whenever you are ready.' : 'Link selected — copy it with Ctrl+C.');
        });
      }
      if (copyCodeBtn) {
        copyCodeBtn.addEventListener('click', async () => {
          if (!activationCode) return;
          const ok = await copyText(activationCode, codeInput);
          copyCodeBtn.textContent = ok ? 'Copied' : 'Press Ctrl+C';
          copyCodeBtn.classList.toggle('copied', ok);
          setTimeout(() => { copyCodeBtn.textContent = 'Copy code'; copyCodeBtn.classList.remove('copied'); }, 2000);
          pauseCountdown(ok
            ? 'Activation code copied — auto-open paused. Keep the code safe; it works once.'
            : 'Activation code selected — copy it with Ctrl+C.');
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
    startTermLoop(420);
  } catch (e) { }
})();
