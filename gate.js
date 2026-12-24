/* KRYNEX access gate v8 — provider links, animated step state and UI helpers. */
(function () {
  'use strict';

  /* ── Provider links ─────────────────────────────────────────────────────
     FILL: paste the two links from your provider dashboards below.
     In each dashboard set the destination URL to:
       https://prime-bit1.github.io/krynex/download.html
     (so visitors land on the separate download page after the tasks).
     Keys must stay `boostellar` and `lootlabs`. */
  const PROVIDER_LINKS = {
    boostellar: 'https://bstlar.com/',
    lootlabs: 'https://loot-link.com/'
  };

  const PROVIDERS = {
    boostellar: {
      name: 'BoostStellar',
      title: 'BoostStellar opened in a new tab',
      text: 'Complete the short steps in the BoostStellar tab. When it forwards you, you land on the KRYNEX download page automatically. No tab or no redirect? Continue manually below.'
    },
    lootlabs: {
      name: 'LootLabs',
      title: 'LootLabs opened in a new tab',
      text: 'Complete the listed tasks in the LootLabs tab. Once the locker unlocks, it redirects you to the KRYNEX download page. No tab or no redirect? Continue manually below.'
    }
  };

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

  /* ── provider readiness ─────────────────────────────────── */
  try {
    const cards = $$('.provider-card[data-provider]');
    cards.forEach(card => {
      const key = card.getAttribute('data-provider');
      const url = PROVIDER_LINKS[key];
      if (url) card.setAttribute('href', url);
    });
  } catch (e) { }

  /* ── provider choice state + animated tracker ───────────── */
  try {
    const cards = $$('.provider-card[data-provider]');
    const state = $('#gate-state');
    const stateTitle = $('#gate-state-title');
    const stateText = $('#gate-state-text');
    const continueBtn = $('#gate-continue');
    const resetBtn = $('#gate-reset');
    const stepItems = $$('#gate-steps li');
    const heroFill = $('#gate-progress-fill');
    const fill = $('#gs-progress-fill');
    const logItems = $$('#gs-log span');
    const timerEl = $('#gs-timer');
    let timer = 0, startedAt = 0, anims = [];

    const setStep = n => {
      stepItems.forEach(li => {
        const step = Number(li.getAttribute('data-step'));
        li.classList.toggle('on', step === n);
        li.classList.toggle('done', step < n);
      });
      const pct = n >= 3 ? 100 : n === 2 ? 55 : 12;
      if (heroFill) heroFill.style.width = pct + '%';
    };

    const fmtClock = ms => {
      const s = Math.max(0, Math.floor(ms / 1000));
      return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    };
    const startTimer = () => {
      stopTimer();
      startedAt = Date.now();
      if (!timerEl) return;
      timerEl.textContent = '0:00';
      if (reduced) { timerEl.textContent = 'open in tab'; return; }
      timer = setInterval(() => {
        if (!state || state.hidden) return;
        if (timerEl) timerEl.textContent = fmtClock(Date.now() - startedAt);
      }, 1000);
    };
    const stopTimer = () => {
      if (timer) { clearInterval(timer); timer = 0; }
    };

    const clearAnims = () => {
      anims.forEach(fn => { try { fn(); } catch (e) { } });
      anims = [];
    };

    const runTracker = returning => {
      clearAnims();
      if (fill) { fill.style.width = '0%'; fill.classList.remove('done'); }
      logItems.forEach(li => li.classList.remove('on'));
      if (reduced) {
        if (fill) { fill.style.width = '100%'; fill.classList.add('done'); }
        logItems.forEach(li => li.classList.add('on'));
        return;
      }
      const t1 = setTimeout(() => { if (logItems[0]) logItems[0].classList.add('on'); }, 140);
      const t2 = setTimeout(() => { if (logItems[1]) logItems[1].classList.add('on'); }, returning ? 500 : 800);
      const t3 = setTimeout(() => { if (logItems[2]) logItems[2].classList.add('on'); }, returning ? 850 : 1350);
      const t4 = setTimeout(() => { if (fill) { fill.style.width = '100%'; fill.classList.add('done'); } }, returning ? 950 : 1500);
      anims.push(() => clearTimeout(t1), () => clearTimeout(t2), () => clearTimeout(t3), () => clearTimeout(t4));
      const steps = [28, 58, 86, 100];
      let si = 0;
      const stepper = setInterval(() => {
        if (!fill || si >= steps.length) { clearInterval(stepper); return; }
        fill.style.width = steps[si++] + '%';
      }, 380);
      anims.push(() => clearInterval(stepper));
      if (fill) fill.style.width = returning ? '100%' : '12%';
    };

    const showState = (key, returning) => {
      const info = PROVIDERS[key];
      if (!info || !state) return;
      if (stateTitle) stateTitle.textContent = info.title;
      if (stateText) stateText.textContent = info.text;
      if (continueBtn) continueBtn.setAttribute('href', 'download.html?via=' + encodeURIComponent(key));
      state.hidden = false;
      state.classList.remove('open');
      void state.offsetWidth;
      state.classList.add('open');
      state.setAttribute('data-provider', key);
      setStep(returning ? 3 : 2);
      startTimer();
      runTracker(returning);
      try {
        state.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      } catch (e) { }
    };

    const clearState = () => {
      clearAnims();
      stopTimer();
      if (state) { state.hidden = true; state.classList.remove('open'); }
      cards.forEach(c => c.classList.remove('picked'));
      setStep(1);
    };

    cards.forEach(card => {
      card.addEventListener('click', () => {
        const key = card.getAttribute('data-provider');
        cards.forEach(c => c.classList.toggle('picked', c === card));
        try { sessionStorage.setItem('krynex.gate.provider', key); } catch (e) { }
        showState(key, false);
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        try { sessionStorage.removeItem('krynex.gate.provider'); } catch (e) { }
        clearState();
        const grid = $('.provider-grid');
        if (grid) {
          try { grid.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); } catch (e) { }
        }
      });
    }

    /* Returning from a provider tab: restore the last choice and mark
       step 2 as completed if the visitor comes back to this page. */
    try {
      const last = sessionStorage.getItem('krynex.gate.provider');
      if (last && PROVIDERS[last]) {
        const card = cards.find(c => c.getAttribute('data-provider') === last);
        if (card) card.classList.add('picked');
        const params = new URLSearchParams(window.location.search);
        if (params.get('returned') === '1') showState(last, true);
      }
    } catch (e) { }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopTimer();
      else if (state && !state.hidden) startTimer();
    });
  } catch (e) { }
})();
