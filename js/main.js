/* GOZEN maquette — studio de présentation : choisit l'application affichée et orchestre les rendus. */
'use strict';

const VIEWS = [['duo', 'Client + Partenaire'], ['client', 'GOZEN Client'], ['partner', 'GOZEN Partner'], ['control', 'GOZEN Control']];
const GUIDES = {
  client: ['GOZEN Client', 'L’application des particuliers et entreprises qui commandent un trajet, une livraison ou des courses.', [
    ['Créer un compte', 'Numéro, code SMS 2580, puis Face ID. Chaque numéro a son propre compte.'],
    ['Commander une livraison', '8 étapes : service, collecte, destination, détails, véhicule, prix, paiement, confirmation.'],
    ['Suivre en temps réel', 'Carte, ETA, partenaire, plaque, messages, partage du suivi.'],
    ['Confirmer la réception', 'Code de réception, photo et signature, puis note du partenaire.'],
    ['Fidélité', 'Niveaux Bronze à Platinum, récompenses et parrainage.']]],
  partner: ['GOZEN Partner', 'L’application de terrain des Partenaires GOZEN : missions, Zen, revenus.', [
    ['Se connecter', '76 45 12 08 (Moussa), code 2580, puis Face ID.'],
    ['Acheter des Zen', 'Forfaits payés par Orange Money, Moov Money ou au guichet d’une agence.'],
    ['Accepter une mission', 'Vérification du solde, réservation des Zen, mission verrouillée.'],
    ['Exécuter', 'Navigation, photo de collecte, code du destinataire, signature.'],
    ['S’inscrire', 'Bouton « Devenir Partenaire » : 9 étapes, puis validation en agence.']]],
};

function renderStage() {
  const v = S.ui.view; const stage = $('#stage');
  if (!S.ui.os) S.ui.os = /Android/i.test(navigator.userAgent) ? 'android' : 'ios';
  const os = S.ui.os;
  let osw = $('#os-switch');
  if (!osw) { osw = document.createElement('div'); osw.id = 'os-switch'; osw.className = 'os-switch'; osw.setAttribute('role', 'group'); osw.setAttribute('aria-label', 'Habillage du téléphone'); const tools = $('.studio-tools'); tools.insertBefore(osw, tools.querySelector('[data-a="resetDemo"]')); }
  osw.hidden = v === 'control';
  osw.innerHTML = [['ios', 'iPhone'], ['android', 'Android']].map(([k, l]) => `<button data-a="os" data-v="${k}" aria-pressed="${os === k}">${l}</button>`).join('');
  $('#studio-brand').innerHTML = `${logoMark(34)}<div><div class="wm">GOZEN</div><small>Commandez. Déplacez-vous. Livrez.</small></div>`;
  $('#studio-tabs').innerHTML = VIEWS.map(([k, l]) => `<button data-a="view" data-v="${k}" aria-pressed="${v === k}">${l}</button>`).join('');
  stage.className = 'stage' + (v === 'control' ? ' control-mode' : '') + (v === 'duo' ? ' duo' : '');
  const phone = (app, label) => `<div class="device" data-app="${app}"><div class="device-label">${label}</div><div class="phone os-${os}"><div class="screen"><div class="app-root" id="root-${app}"></div><div class="toast-wrap" data-toasts="${app}" aria-live="polite"></div></div></div></div>`;
  const steps = list => `<div class="g-steps">${list.map(([t, d], i) => `<div class="g-step"><span class="g-no">${i + 1}</span><div><b>${t}</b><span>${d}</span></div></div>`).join('')}</div>`;
  if (v === 'duo') stage.innerHTML = phone('client', 'GOZEN Client') + `<aside class="guide" style="width:300px"><h1>Une commande, deux applications.</h1><p>Le suivi GPS, les Zen et les notifications se mettent à jour des deux côtés, en direct.</p>${steps([['Commandez', 'Dans GOZEN Client, à gauche : service, trajet, paiement.'], ['Acceptez', 'Dans GOZEN Partner, à droite : la mission arrive, les Zen sont réservés.'], ['Suivez', 'Carte, ETA et preuve de livraison côté client.']])}<div class="note">Paiements, SMS, biométrie et GPS sont simulés dans le navigateur. Rien n’est réel.</div><button class="btn light sm" style="margin-top:16px" data-a="view" data-v="control">Voir le centre de contrôle</button></aside>` + phone('partner', 'GOZEN Partner');
  else if (v === 'control') stage.innerHTML = `<div id="root-control"></div><div class="toast-wrap" data-toasts="control" aria-live="polite"></div>`;
  else { const g = GUIDES[v]; stage.innerHTML = `<aside class="guide"><h1>${g[0]}</h1><p>${g[1]}</p>${steps(g[2])}<div class="note">Données de démonstration. Paiements, SMS, biométrie et GPS simulés.</div></aside>` + phone(v, g[0]); }
  renderApps();
}
function renderApps() {
  for (const app of ['client', 'partner', 'control']) {
    const el = document.getElementById('root-' + app); if (!el) continue;
    try { paint(el, R[app]()); } catch (e) { console.error(e); el.innerHTML = `<div class="empty">Erreur d’affichage : ${esc(e.message)}</div>`; }
  }
  if (typeof hookPartnerCanvas === 'function' && document.getElementById('sigpad')) hookPartnerCanvas();
}
Object.assign(A, {
  os: d => { S.ui.os = d.v === 'android' ? 'android' : 'ios'; save(); renderStage(); },
  view: d => { S.ui.view = d.v; save(); renderStage(); window.scrollTo(0, 0); },
  resetDemo: () => { if (!confirm('Réinitialiser toutes les données de la démonstration ?')) return; localStorage.removeItem(STORE_KEY); S = seed(); save(); renderStage(); },
});

S = load() || seed();
// sécurité : à chaque ouverture, les sessions reprennent verrouillées
if (S.ui.client.authed) S.ui.client.locked = true;
if (S.ui.partner.authed) S.ui.partner.locked = true;
if (S.ui.control.authed) S.ui.control.locked = true;
for (const k of ['client', 'partner', 'control']) { if (S.ui[k].sheet?.type === 'bio' || S.ui[k].sheet?.type === 'paying') S.ui[k].sheet = null; S.ui[k].bioScan = false; }
renderStage();
setInterval(tick, 300);
