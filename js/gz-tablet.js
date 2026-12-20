'use strict';
/* GOZEN · gz-tablet : confort tablette et PC pour la console Agent/Admin.
   - onglets de rubrique : l'onglet actif reste visible, fondus sur les bords qui défilent ;
   - claviers adaptés aux champs numériques ;
   Aucun contenu n'est modifié : uniquement des attributs et le défilement. Maquette · données simulées. */
(function gzt() {
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function edges(el) {
    const max = el.scrollWidth - el.clientWidth;
    const v = [];
    if (max > 2) { if (el.scrollLeft > 2) v.push('l'); if (el.scrollLeft < max - 2) v.push('r'); }
    const s = v.join(' ');
    if ((el.getAttribute('data-more') || '') !== s) { if (s) el.setAttribute('data-more', s); else el.removeAttribute('data-more'); }
  }

  function tune(el) {
    if (!el.__gzt) {
      el.__gzt = 1;
      el.addEventListener('scroll', () => edges(el), { passive: true });
    }
    const on = el.querySelector('[aria-current="page"],.on,.is-on');
    if (on && el.scrollWidth > el.clientWidth + 2) {
      const left = on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2;
      const target = Math.max(0, Math.min(left, el.scrollWidth - el.clientWidth));
      if (Math.abs(el.scrollLeft - target) > 2) el.scrollTo({ left: target, behavior: 'auto' });
    }
    edges(el);
  }

  let queued = false;
  function sweep() {
    queued = false;
    document.querySelectorAll('.cx .gzp-sectabs, .cx .cx-tabs').forEach(tune);
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(sweep); } }

  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', queue, { passive: true });
  window.addEventListener('orientationchange', queue);
  queue();

  /* clavier numérique sur les champs numériques (sans toucher aux autres) */
  document.addEventListener('focusin', (e) => {
    const t = e.target;
    if (!t || t.tagName !== 'INPUT' || t.type !== 'number' || t.hasAttribute('inputmode')) return;
    const step = String(t.getAttribute('step') || '1');
    t.setAttribute('inputmode', /^\d+$/.test(step) ? 'numeric' : 'decimal');
  });

  window.gzt = { sweep, reduced };
})();
