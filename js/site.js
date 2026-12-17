/* GOZEN · site public. Petit script, sans dépendance.
   - Panneau « Se connecter » : client ou pilote.
   - Téléphone : redirection vers l'application. Ordinateur : boutons des magasins + maquette.
   - ?go=client|pilote sur téléphone : redirection automatique. */
(function () {
  'use strict';

  /* Application installée (écran d'accueil du téléphone) : jamais le site public, on ouvre directement l'application. */
  if (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true) { location.replace('index.html'); return; }

  /* Thème : celui du téléphone ou de l'ordinateur par défaut ; le choix manuel est retenu. */
  const TK = 'gozen-site-theme';
  try { const t = localStorage.getItem(TK); if (t === 'dark' || t === 'light') document.documentElement.dataset.theme = t; } catch (e) { /* stockage indisponible */ }
  document.addEventListener('click', function (e) {
    const b = e.target.closest && e.target.closest('[data-theme-toggle]'); if (!b) return;
    const cur = document.documentElement.dataset.theme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = cur === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = next;
    try { localStorage.setItem(TK, next); } catch (err) { /* rien */ }
  });

  const APP_URL = { client: 'index.html?app=client', pilote: 'index.html?app=pilote' };

  function isPhone() {
    const ua = navigator.userAgent || '';
    return /Android|iPhone|iPod|Mobile|Windows Phone|Opera Mini/i.test(ua) || window.matchMedia('(max-width: 820px)').matches;
  }

  // Redirection automatique depuis un lien ?go=
  const go = new URLSearchParams(location.search).get('go');
  if (go && APP_URL[go] && isPhone()) { location.replace(APP_URL[go]); return; }

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    const sheet = document.getElementById('connexion');
    if (!sheet) return;
    const card = sheet.querySelector('.sheet-card');
    const desk = sheet.querySelector('[data-desk]');
    const deskT = sheet.querySelector('[data-desk-t]');
    const tryBtn = sheet.querySelector('[data-try]');
    const whoBtns = sheet.querySelectorAll('.who-btn');
    let lastFocus = null;

    function select(who) {
      whoBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.who === who)); });
      if (!who || !APP_URL[who]) { desk.hidden = true; return; }
      deskT.textContent = who === 'pilote'
        ? 'Ouvrez l\u2019application GOZEN Pilote sur votre téléphone.'
        : 'Ouvrez l\u2019application GOZEN sur votre téléphone.';
      tryBtn.href = APP_URL[who];
      desk.hidden = false;
    }

    function open(who) {
      lastFocus = document.activeElement;
      sheet.classList.add('open');
      select(isPhone() ? null : who);
      card.focus();
    }

    function close() {
      sheet.classList.remove('open');
      if (location.hash === '#connexion') history.replaceState(null, '', location.pathname + location.search);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    document.addEventListener('click', function (e) {
      const opener = e.target.closest('[data-open="connexion"]');
      if (opener) { e.preventDefault(); open(opener.dataset.who || null); return; }
      if (e.target.closest('[data-close]')) { e.preventDefault(); close(); return; }
      const who = e.target.closest('.who-btn');
      if (who) {
        if (isPhone()) return; // le lien mène à l'application
        e.preventDefault();
        select(who.dataset.who);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (!sheet.classList.contains('open')) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') {
        const f = Array.prototype.filter.call(sheet.querySelectorAll('a[href],button'), function (el) { return el.offsetParent !== null; });
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === card)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // Lien direct vers #connexion
    if (location.hash === '#connexion') open(null);
  });
})();
