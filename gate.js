/* KRYNEX access tasks v10 — three interactive unlock tasks and private download link. */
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

  /* ── scramble heading reveal ────────────────────────────── */
  try {
    if (!reduced && 'IntersectionObserver' in window) {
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

  const completeTask = (n, message) => {
    if (done[n]) return;
    done[n] = true;
    if (cards[n]) cards[n].classList.add('done');
    if (states[n]) states[n].textContent = 'done';
    const hint = $('#task-' + n + '-hint');
    if (hint && message) { hint.textContent = message; hint.classList.add('ok'); }
    updateProgress();
    if (countDone() === 3) {
      if (progressNote) progressNote.textContent = 'All tasks complete — generating your private link…';
      setTimeout(showUnlocked, 520);
    }
  };

  /* ── task 1: patch the Luau script ──────────────────────── */
  try {
    const opts = $$('#task-1-opts .tok-opt');
    const hint = $('#task-1-hint');
    const blank = $('#task-1-blank');
    opts.forEach(btn => {
      btn.addEventListener('click', () => {
        if (done[1]) return;
        const val = btn.getAttribute('data-val');
        if (val === 'local') {
          btn.classList.add('correct');
          opts.forEach(b => { b.disabled = true; });
          if (blank) { blank.textContent = 'local'; blank.classList.add('filled'); }
          completeTask(1, 'Correct — local declares the variable.');
        } else {
          btn.classList.remove('wrong');
          void btn.offsetWidth;
          btn.classList.add('wrong');
          if (hint) {
            hint.classList.remove('ok');
            hint.textContent = 'Not quite — that keyword cannot declare a variable.';
          }
          setTimeout(() => btn.classList.remove('wrong'), 600);
        }
      });
    });
  } catch (e) { }

  /* ── task 2: hold to charge ─────────────────────────────── */
  try {
    const btn = $('#hold-btn');
    const ring = $('#hold-ring-fg');
    const pctEl = $('#hold-pct');
    const labelEl = $('#hold-label');
    const hint = $('#task-2-hint');
    const HOLD_MS = 2400;
    const CIRC = 2 * Math.PI * 52;
    if (ring) {
      ring.style.strokeDasharray = CIRC.toFixed(2);
      ring.style.strokeDashoffset = CIRC.toFixed(2);
    }
    let holding = false, startedAt = 0, raf = 0, finished = false;
    const setPct = p => {
      const pct = Math.max(0, Math.min(100, p));
      if (pctEl) pctEl.textContent = Math.round(pct) + '%';
      if (ring) ring.style.strokeDashoffset = (CIRC * (1 - pct / 100)).toFixed(2);
    };
    const stopLoop = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } };
    const tick = () => {
      if (!holding) return;
      const elapsed = performance.now() - startedAt;
      const pct = Math.min(100, (elapsed / HOLD_MS) * 100);
      setPct(pct);
      if (pct >= 100) {
        holding = false;
        finished = true;
        stopLoop();
        if (btn) { btn.classList.remove('holding'); btn.classList.add('charged'); }
        if (labelEl) labelEl.textContent = 'LOCKED';
        completeTask(2, 'Stabilized — the link is fully charged.');
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const startHold = e => {
      if (finished || holding || done[2]) return;
      if (e && e.type === 'pointerdown') { try { e.preventDefault(); } catch (err) { } }
      holding = true;
      startedAt = performance.now();
      if (btn) btn.classList.add('holding');
      if (labelEl) labelEl.textContent = 'CHARGING';
      if (hint) { hint.textContent = ''; hint.classList.remove('ok'); }
      raf = requestAnimationFrame(tick);
    };
    const endHold = () => {
      if (!holding) return;
      holding = false;
      stopLoop();
      if (btn) btn.classList.remove('holding');
      if (!finished && !done[2]) {
        const elapsed = performance.now() - startedAt;
        setPct(0);
        if (labelEl) labelEl.textContent = 'HOLD';
        if (hint && elapsed > 160) hint.textContent = 'Released early — hold all the way to 100%.';
      }
    };
    if (btn) {
      btn.addEventListener('pointerdown', startHold);
      btn.addEventListener('pointerup', endHold);
      btn.addEventListener('pointercancel', endHold);
      btn.addEventListener('pointerleave', endHold);
      btn.addEventListener('contextmenu', e => e.preventDefault());
      btn.addEventListener('keydown', e => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); startHold(); }
      });
      btn.addEventListener('keyup', e => {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); endHold(); }
      });
      window.addEventListener('blur', endHold);
    }
  } catch (e) { }

  /* ── task 3: align key wheels ───────────────────────────── */
  try {
    const CHARS = ['K', 'R', 'Y', 'N', 'E', 'X', '2', '4', '7'];
    const wheels = $$('#wheels .wheel');
    const targetEl = $('#wheel-target');
    const verifyBtn = $('#wheel-verify');
    const hint = $('#task-3-hint');
    const idx = wheels.map(() => Math.floor(Math.random() * CHARS.length));
    const target = Array.from({ length: 3 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]);
    if (idx.every((v, i) => CHARS[v] === target[i])) idx[0] = (idx[0] + 1) % CHARS.length;

    const current = () => idx.map(i => CHARS[i]);
    const renderWheels = () => {
      wheels.forEach((w, i) => {
        const ch = w.querySelector('.wheel-char');
        if (ch) { ch.textContent = CHARS[idx[i]]; }
      });
    };
    if (targetEl) targetEl.textContent = target.join('-');
    renderWheels();

    wheels.forEach((w, wi) => {
      w.querySelectorAll('button[data-dir]').forEach(b => {
        b.addEventListener('click', () => {
          if (done[3]) return;
          const dir = Number(b.getAttribute('data-dir')) || 1;
          idx[wi] = (idx[wi] + dir + CHARS.length) % CHARS.length;
          const ch = w.querySelector('.wheel-char');
          if (ch) {
            ch.textContent = CHARS[idx[wi]];
            ch.classList.remove('pop');
            void ch.offsetWidth;
            ch.classList.add('pop');
          }
          if (hint) { hint.textContent = ''; hint.classList.remove('ok'); }
        });
      });
    });

    if (verifyBtn) {
      verifyBtn.addEventListener('click', () => {
        if (done[3]) return;
        if (current().join('') === target.join('')) {
          wheels.forEach(w => { w.classList.add('locked'); w.querySelectorAll('button').forEach(b => { b.disabled = true; }); });
          verifyBtn.disabled = true;
          completeTask(3, 'Code aligned — unlock key accepted.');
        } else {
          if (hint) {
            hint.classList.remove('ok');
            hint.textContent = 'Not matching yet — adjust the wheels to the target code.';
          }
          if (targetEl) {
            targetEl.classList.remove('wobble');
            void targetEl.offsetWidth;
            targetEl.classList.add('wobble');
          }
        }
      });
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
})();
