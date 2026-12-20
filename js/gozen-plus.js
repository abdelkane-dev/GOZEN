'use strict';
/* GOZEN+ (20/12/2026) : tarif du soir réglable par l'Admin.
   Chargé après les modules control-* : enrichit la page Tarifs sans toucher aux fichiers d'origine. */

/* ---------- Admin › Tarifs : panneau « Tarif du soir » ---------- */
const dPricingV1 = PAGES.d_pricing;
PAGES.d_pricing = function () {
  const html = dPricingV1();
  const c = nightCfg(); const k = K();
  if (!k.night) k.night = { pct: Math.round(c.pct * 100), riskPct: Math.round(c.riskPct * 100), from: c.from, to: c.to };
  const n = k.night; const lab = { from: 'Début du tarif du soir (heure)', to: 'Fin du tarif du soir (heure)', pct: 'Hausse partout en pourcentage', riskPct: 'Hausse en zone à risque en pourcentage' };
  const inp = (f, v, w = 70) => `<input class="input sm num" style="width:${w}px" data-bind="ui.control.night.${f}" value="${esc(v)}" inputmode="numeric" aria-label="${lab[f]}">`;
  const mode = c.force || 'auto';
  const panelHtml = panel('Tarif du soir', `<div class="kv"><span>Tarif du soir actif</span><button class="toggle" role="switch" aria-checked="${c.on}" aria-label="Activer le tarif du soir" data-a="k_nightOn"></button></div>
    <div class="kv"><span>De (heure)</span>${inp('from', n.from)}</div><div class="kv"><span>À (heure)</span>${inp('to', n.to)}</div>
    <div class="kv"><span>Hausse partout (%)</span>${inp('pct', n.pct)}</div><div class="kv"><span>Hausse zones à risque (%)</span>${inp('riskPct', n.riskPct)}</div>
    <div class="kv"><span></span><button class="btn sm primary" data-a="k_nightSave">Appliquer le tarif du soir</button></div>
    <div class="kv"><span>Démonstration</span><span class="seg sm" role="radiogroup" aria-label="Mode de démonstration">${[['auto', 'Selon l’heure'], ['on', 'Forcer le soir'], ['off', 'Forcer le jour']].map(([k, l]) => `<button role="radio" aria-checked="${mode === k}" aria-pressed="${mode === k}" data-a="k_nightForce" data-v="${k}">${l}</button>`).join('')}</span></div>
    <h3 class="cx-h3">Zones à risque le soir</h3><div class="gzp-chips">${Object.entries(ZONES).map(([k, z]) => `<button class="gzp-chip${c.risky.includes(k) ? ' on' : ''}" aria-pressed="${c.risky.includes(k)}" data-a="k_nightRisk" data-z="${k}">${esc(z.name)}</button>`).join('')}</div>
    <p class="cx-note">Le prix reste fixé avant la commande, comme chez Heetch. Liste de démonstration : à valider par GOZEN avec les agences.</p>`);
  return html.replace('<div class="cx-savebar"', panelHtml + '<div class="cx-savebar"');
};
const nightSave = patch => { S.settings.night = Object.assign(nightCfg(), patch); };
Object.assign(A, {
  k_nightOn: () => { if (K().role !== 'admin') { denyAccess('Modification des tarifs'); commit(); return; } nightSave({ on: !nightCfg().on }); audit('Tarif du soir ' + (nightCfg().on ? 'activé' : 'désactivé'), 'Tarifs'); commit(); },
  k_nightForce: d => { if (K().role !== 'admin') { denyAccess('Modification des tarifs'); commit(); return; } if (!['auto', 'on', 'off'].includes(d.v)) return; nightSave({ force: d.v }); commit(); toast('control', d.v === 'on' ? 'Démonstration : tarif du soir appliqué' : d.v === 'off' ? 'Démonstration : tarif de jour appliqué' : 'Tarif selon l’heure réelle', 'info'); },
  k_nightRisk: d => { if (K().role !== 'admin') { denyAccess('Modification des tarifs'); commit(); return; } if (!ZONES[d.z]) return; const r = new Set(nightCfg().risky); r.has(d.z) ? r.delete(d.z) : r.add(d.z); nightSave({ risky: [...r] }); audit(`Zone ${zoneName(d.z)} ${r.has(d.z) ? 'ajoutée aux' : 'retirée des'} zones à risque le soir`, 'Tarifs'); commit(); },
  k_nightSave: () => {
    if (K().role !== 'admin') { denyAccess('Modification des tarifs'); commit(); return; }
    const nd = K().night || {}; const h = v => Math.min(23, Math.max(0, Math.round(Number(v) || 0))); const p = v => Math.min(100, Math.max(0, Number(String(v).replace(',', '.')) || 0)) / 100;
    requireBio('control', 'Appliquer le tarif du soir', () => { nightSave({ from: h(nd.from), to: h(nd.to), pct: p(nd.pct), riskPct: p(nd.riskPct) }); K().night = null; audit(`Tarif du soir : +${Math.round(nightCfg().pct * 100)} % (zones à risque +${Math.round(nightCfg().riskPct * 100)} %) de ${nightCfg().from} h à ${nightCfg().to} h`, 'Tarifs'); commit(); toast('control', 'Tarif du soir appliqué aux nouvelles commandes'); });
  },
});
