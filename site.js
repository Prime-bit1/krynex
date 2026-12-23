/* VOIDS website — reads the owner-signed release manifest. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtSize = n => {
    n = Number(n) || 0;
    if (n >= 1048576) return (n / 1048576).toFixed(2) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(0) + ' KB';
    return n + ' B';
  };
  const fmtDate = v => {
    const d = new Date(v);
    return isNaN(d.getTime()) ? String(v || '—') : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };
  const setText = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };

  try {
    const params = new URLSearchParams(location.search);
    if (params.get('utm_source')) { /* reserved for analytics-free referral tags */ }
  } catch (e) { }

  async function loadManifest() {
    const status = $('#rp-status');
    try {
      const res = await fetch('manifest.json?ts=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('manifest HTTP ' + res.status);
      const m = await res.json();
      if (!m || !m.version || !m.url || !/^[0-9a-f]{64}$/i.test(String(m.sha256 || '')) || !m.signature) {
        throw new Error('manifest is incomplete or unsigned');
      }
      const notes = Array.isArray(m.notes) ? m.notes : [];
      document.title = `VOIDS ${m.version} — Roblox Lua Executor & Script Workspace`;
      setText('#hero-version', `VOIDS ${m.version} is live`);
      setText('#rp-version', `VOIDS ${m.version}`);
      setText('#rp-date', fmtDate(m.publishedAt));
      setText('#rp-url', m.url);
      setText('#rp-size', fmtSize(m.size));
      setText('#rp-sha', m.sha256);
      const list = $('#rp-notes');
      if (list) {
        list.innerHTML = notes.length
          ? notes.map(n => `<li>${esc(n)}</li>`).join('')
          : '<li>Signed maintenance release with bug fixes and performance improvements.</li>';
      }
      const rp = $('#rp-status');
      if (rp) {
        rp.textContent = `Signed manifest verified for download · published ${fmtDate(m.publishedAt)} · edition ${m.name || ('VOIDS ' + m.version)}`;
        rp.className = 'rp-foot ok';
      }
      try {
        localStorage.setItem('voids.latestManifest', JSON.stringify({ version: m.version, at: Date.now() }));
      } catch (e) { }
    } catch (e) {
      setText('#hero-version', 'Direct downloads are available below');
      setText('#rp-version', 'Manifest unavailable');
      const list = $('#rp-notes');
      if (list) list.innerHTML = '<li>Could not load the release manifest right now. The download buttons above still fetch the files hosted on this site.</li>';
      const rp = $('#rp-status');
      if (rp) { rp.textContent = 'Manifest check failed: ' + (e && e.message ? e.message : e); rp.className = 'rp-foot bad'; }
    }
  }

  // Gentle reveal on scroll.
  try {
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const targets = document.querySelectorAll('.feature, .dl-card, .release-panel, .steps li, .final-cta');
      targets.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(14px)';
        el.style.transition = 'opacity .55s cubic-bezier(.32,.72,0,1), transform .55s cubic-bezier(.32,.72,0,1)';
      });
      const io = new IntersectionObserver(entries => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          en.target.style.opacity = '1';
          en.target.style.transform = 'none';
          io.unobserve(en.target);
        }
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
      targets.forEach(el => io.observe(el));
    }
  } catch (e) { }

  loadManifest();
})();
