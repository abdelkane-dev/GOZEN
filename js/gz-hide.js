'use strict';
/* GOZEN — « ce que je n'ai pas le droit de faire, je ne le vois pas » (Bloc 11).
   Après chaque rendu de la console, tout bouton, onglet ou lien dont l'action serait refusée
   par le garde central (js/gz-guard.js, GZG2_POLICY) est retiré de l'écran, au lieu d'être grisé.
   Le garde reste en place : une tentative par le code (console du navigateur, HTML modifié)
   est refusée, journalisée et signalée comme avant. */
const GZH_GONE = [];
const GZH_ROOT = { closest: () => ({ id: 'root-control' }) };
function gzhAllowed(el) {
  const name = el.getAttribute('data-a'); if (!name || name === 'noop') return true;
  const d = Object.assign({}, el.dataset);
  if ((name === 'k_page' || name === 'k_tab') && d.p) { try { if (!canAccess(d.p)) return false; } catch (e) { return false; } }
  if (typeof gzg2Check !== 'function') return true;
  let r; try { r = gzg2Check(name, d, GZH_ROOT); } catch (e) { r = null; }
  return !r;
}
function gzhStrip(html) {
  const k = S.ui.control; if (!k || !k.authed || k.locked) return html;
  const t = document.createElement('template'); t.innerHTML = html;
  let n = 0;
  t.content.querySelectorAll('[data-a]').forEach(el => { if (!gzhAllowed(el)) { GZH_GONE.push(el.getAttribute("data-a") + ":" + (el.dataset.p || el.dataset.v || "")); el.remove(); n++; } });
  GZH_GONE.length = 0;
  if (!n) return html;
  /* conteneurs devenus vides (barres d'actions, groupes d'onglets) */
  t.content.querySelectorAll('.adm-act-b, .gzq-acts, .cx-actions, .cx-ph-r, .cx-head-r').forEach(c => { if (!c.children.length && !c.textContent.trim()) c.remove(); });
  return t.innerHTML;
}
(function () {
  const r0 = R.control;
  R.control = function () { return gzhStrip(r0.apply(this, arguments)); };
})();
