/* KRYNEX access gate — provider links, step state and UI helpers. */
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

  /* ── provider choice state ──────────────────────────────── */
  try {
    const cards = $$('.provider-card[data-provider]');
    const state = $('#gate-state');
    const stateTitle = $('#gate-state-title');
    const stateText = $('#gate-state-text');
    const continueBtn = $('#gate-continue');
    const resetBtn = $('#gate-reset');
    const stepItems = $$('#gate-steps li');

    const setStep = n => {
      stepItems.forEach(li => {
        const step = Number(li.getAttribute('data-step'));
        li.classList.toggle('on', step === n);
        li.classList.toggle('done', step < n);
      });
    };

    const showState = key => {
      const info = PROVIDERS[key];
      if (!info || !state) return;
      if (stateTitle) stateTitle.textContent = info.title;
      if (stateText) stateText.textContent = info.text;
      if (continueBtn) continueBtn.setAttribute('href', 'download.html?via=' + encodeURIComponent(key));
      state.hidden = false;
      state.setAttribute('data-provider', key);
      setStep(2);
      try {
        state.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      } catch (e) { }
    };

    cards.forEach(card => {
      card.addEventListener('click', () => {
        const key = card.getAttribute('data-provider');
        cards.forEach(c => c.classList.toggle('picked', c === card));
        showState(key);
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (state) state.hidden = true;
        cards.forEach(c => c.classList.remove('picked'));
        setStep(1);
        const grid = $('.provider-grid');
        if (grid) {
          try { grid.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); } catch (e) { }
        }
      });
    }

    /* Returning from a provider tab: keep the last choice in session and
       mark step 2 as completed if the visitor comes back to this page. */
    try {
      const last = sessionStorage.getItem('krynex.gate.provider');
      if (last && PROVIDERS[last]) {
        const card = cards.find(c => c.getAttribute('data-provider') === last);
        if (card) card.classList.add('picked');
      }
      cards.forEach(card => {
        card.addEventListener('click', () => {
          try { sessionStorage.setItem('krynex.gate.provider', card.getAttribute('data-provider')); } catch (e) { }
        });
      });
    } catch (e) { }
  } catch (e) { }
})();
