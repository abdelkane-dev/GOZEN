/* GOZEN maquette — couche sécurité simulée (front-end uniquement).
   Montre les parcours prévus : OTP SMS, biométrie (Face ID / empreinte), TOTP, clé d'accès,
   verrouillage de session, re-confirmation des actions sensibles, contrôle d'accès par rôle et par agence.
   En production : WebAuthn/passkeys, TOTP RFC 6238, JWT courts + refresh rotatif, permissions Django côté serveur. */
'use strict';

const pendingBio = {};   // action en attente de confirmation biométrique, par application (non persistée)

/* Demande une confirmation biométrique avant une action sensible. */
function requireBio(app, purpose, fn) {
  pendingBio[app] = fn;
  S.ui[app].sheet = { type: 'bio', purpose };
  commit();
}
function bioSheetHTML(app, purpose, dark) {
  const scanning = S.ui[app].bioScan;
  return `<div style="text-align:center;padding:6px 0 4px">
    <div style="width:92px;height:92px;margin:6px auto 14px;border-radius:28px;display:grid;place-items:center;background:${dark ? 'var(--navy)' : 'var(--burgundy-50)'};color:${dark ? 'var(--champ)' : 'var(--burgundy)'};${scanning ? 'animation:pulseBio 1s infinite' : ''}">
      <svg viewBox="0 0 48 48" width="54" height="54" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 16V9a3 3 0 0 1 3-3h7M32 6h7a3 3 0 0 1 3 3v7M42 32v7a3 3 0 0 1-3 3h-7M16 42H9a3 3 0 0 1-3-3v-7"/><path d="M17 18v3M31 18v3M24 19v8h-2M18 32c3.5 3 8.5 3 12 0"/></svg></div>
    <h2 class="h2">${scanning ? 'Vérification en cours…' : 'Confirmez avec Face ID'}</h2>
    <p class="small muted" style="margin:6px 0 16px">${esc(purpose)}</p>
    <button class="btn ${dark ? 'dark' : 'brand'} block" data-a="bioScan" data-app="${app}" ${scanning ? 'disabled' : ''}>${scanning ? 'Analyse du visage (simulée)' : 'Utiliser Face ID'}</button>
    <button class="btn light block" style="margin-top:8px" data-a="bioScan" data-app="${app}" data-finger="1" ${scanning ? 'disabled' : ''}>Utiliser l’empreinte digitale</button>
    <button class="small muted" style="margin-top:12px" data-a="bioCancel" data-app="${app}">Annuler</button>
    <p class="tiny faint" style="margin-top:10px">Biométrie simulée. Les données biométriques restent sur l’appareil et ne sont jamais envoyées à GOZEN.</p></div>`;
}
Object.assign(A, {
  bioScan: d => {
    const app = d.app; S.ui[app].bioScan = true; commit();
    setTimeout(() => {
      S.ui[app].bioScan = false; S.ui[app].sheet = null;
      const fn = pendingBio[app]; pendingBio[app] = null;
      S.sec.log.unshift({ ts: now(), app, ev: d.finger ? 'Empreinte validée' : 'Face ID validé' });
      commit(); if (fn) fn();
    }, 1100);
  },
  bioCancel: d => { pendingBio[d.app] = null; S.ui[d.app].sheet = null; S.ui[d.app].bioScan = false; commit(); toast(d.app, 'Action annulée : confirmation biométrique requise.', 'bad'); },
  lockApp: d => { S.ui[d.app].locked = true; S.ui[d.app].sheet = null; commit(); },
  unlockApp: d => requireBio(d.app, 'Déverrouiller la session GOZEN', () => { S.ui[d.app].locked = false; commit(); }),
});

/* Écran verrouillé (après inactivité ou verrouillage manuel) */
function lockScreen(app, name, dark) {
  return statusBar(dark ? 'dark' : 'burg') + `<div class="scroll" data-key="${app}-lock" style="background:${dark ? 'var(--navy)' : 'var(--burgundy)'};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:30px">
  ${logoMark(64, dark ? '#2A3648' : '#7A1828')}
  <h1 class="h1" style="margin:18px 0 6px;color:#fff">Session verrouillée</h1><p style="color:#D9DEE6;margin:0 0 28px">${esc(name)}, confirmez votre identité pour continuer.</p>
  <button class="btn block" style="background:#fff;color:${dark ? 'var(--navy)' : 'var(--burgundy)'};max-width:300px" data-a="unlockApp" data-app="${app}">Déverrouiller avec Face ID</button>
  <p class="tiny" style="color:#AEB7C4;margin-top:18px">Verrouillage automatique après 5 minutes d’inactivité.</p></div>`;
}

/* Contrôle d'accès GOZEN Control : rôle + périmètre agence */
const ROLE_PERMS = {
  admin: ['*'],
  agent: ['a_home', 'a_desk', 'a_onboard', 'a_dossiers', 'a_zen', 'a_cash', 'a_disputes', 'a_motos', 'a_ops', 'a_tickets', 'a_fiche', 'a_guide', 'a_audit_self'],
};
function canAccess(page) {
  const k = S.ui.control, role = k.role;
  if (role === 'admin') return true;
  if (!page.startsWith('a_')) return false;
  const staff = (S.staff || []).find(x => x.email === k.email);
  if (!staff || !staff.active) return false;
  if (page === 'a_wallet') return true;
  const profiles = {
    lead: ['a_home','a_desk','a_onboard','a_dossiers','a_zen','a_cash','a_ops','a_motos','a_disputes','a_tickets','a_fiche','a_guide'],
    cash: ['a_home','a_desk','a_zen','a_cash','a_fiche','a_guide'],
    onboard: ['a_home','a_desk','a_onboard','a_dossiers','a_tickets','a_fiche','a_guide'],
    ops: ['a_home','a_ops','a_motos','a_tickets','a_fiche','a_guide'],
    support: ['a_home','a_desk','a_disputes','a_tickets','a_fiche','a_guide'],
    multi: ['a_home','a_desk','a_zen','a_cash','a_ops','a_motos','a_tickets','a_fiche','a_guide']
  };
  return (profiles[staff.profile] || ROLE_PERMS.agent).includes(page);
}
function inScope(agencyId) { return S.ui.control.role === 'admin' || agencyId === S.ui.control.agency; }
function denyAccess(page) {
  audit('Tentative d’accès refusée : ' + page, 'Contrôle d’accès');
  S.sec.alerts.unshift({ id: seq('AL'), ts: now(), level: 'warn', text: `${currentActor().name} a tenté d’ouvrir « ${page} » sans permission` });
}
/* TOTP simulé : change toutes les 30 s, affiché dans « l’application d’authentification » de démo */
function totpNow() { const t = Math.floor(Date.now() / 30000); return String((t * 7919 + 482913) % 1000000).padStart(6, '0'); }
