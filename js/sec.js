/* GOZEN maquette — couche sécurité simulée (front-end uniquement).
   Montre les parcours prévus : OTP SMS, biométrie (Face ID / empreinte), TOTP, clé d'accès,
   verrouillage de session, re-confirmation des actions sensibles, contrôle d'accès par rôle et par agence.
   En production : WebAuthn/passkeys, TOTP RFC 6238, JWT courts + refresh rotatif, permissions Django côté serveur. */
'use strict';

const pendingBio = {};   // action en attente de confirmation biométrique, par application (non persistée)

/* Demande une confirmation biométrique avant une action sensible. */
const BIO_OK_AT = {};     // une validation réussie couvre les actions sensibles pendant 60 s
const BIO_GRACE_MS = 60000;
function requireBio(app, purpose, fn) {
  if (BIO_OK_AT[app] && Date.now() - BIO_OK_AT[app] < BIO_GRACE_MS && S.ui[app].authed) { fn(); return; }
  pendingBio[app] = fn;
  S.ui[app].sheet = { type: 'bio', purpose };
  commit();
}
/* Biométrie simulée mais visible :
   - Face ID : la caméra frontale s'affiche dans un cadre (aucune image enregistrée ni envoyée) ; sans caméra, un visage animé la remplace.
   - Empreinte : le doigt reste posé sur le capteur, l'anneau se remplit, puis la validation tombe.
   Les flux caméra sont des poignées d'exécution, jamais sauvegardés dans S. */
const BIO_STREAM = {}; const BIO_TIMER = {};
const bioUI = app => S.ui[app];
function bioModeOf(app) { const u = bioUI(app); return u.bioMode || (app !== 'control' && S.ui.os === 'android' ? 'finger' : 'face'); }
function bioStop(app) { const st = BIO_STREAM[app]; if (st) { st.getTracks().forEach(t => t.stop()); BIO_STREAM[app] = null; } clearTimeout(BIO_TIMER[app]); BIO_TIMER[app] = 0; }
function bioAttach() {
  for (const app of ['client', 'partner', 'control']) {
    const v = document.querySelector(`video[data-keep="bio-video-${app}"]`);
    if (v && BIO_STREAM[app] && v.srcObject !== BIO_STREAM[app]) { v.srcObject = BIO_STREAM[app]; v.play?.().catch(() => {}); }
  }
}
window.afterRender = bioAttach;
const FP_SVG = '<svg viewBox="0 0 48 48" width="64" height="64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M14 10.5a18 18 0 0 1 20 0M9.5 17a17 17 0 0 1 29 0"/><path d="M12 30c0-8 5-13 12-13s12 5 12 13"/><path d="M17 36c-1-3-1-5-1-7 0-5 3.5-8 8-8s8 3 8 8c0 3-.5 6-2 9"/><path d="M21 40c-1.5-3.5-2-7-2-10 0-3 2-5 5-5s5 2 5 5c0 4-1 7-2.5 10"/><path d="M24 30c0 4-.5 8-2.5 12"/></svg>';
const FACE_SVG = '<svg class="bio-face-sim" viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="bfg" cx="50%" cy="38%" r="60%"><stop offset="0" stop-color="#E9C9A8"/><stop offset="1" stop-color="#B9875E"/></radialGradient></defs><rect width="120" height="120" fill="#2A2F3A"/><ellipse cx="60" cy="56" rx="27" ry="33" fill="url(#bfg)"/><path d="M33 50c0-20 12-30 27-30s27 10 27 30c-6-9-14-13-27-13s-21 4-27 13z" fill="#1E1A18"/><ellipse cx="50" cy="58" rx="3" ry="2.2" fill="#2A1E18"/><ellipse cx="70" cy="58" rx="3" ry="2.2" fill="#2A1E18"/><path d="M56 72q4 3 8 0" stroke="#7A4A3A" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M22 120c4-18 20-26 38-26s34 8 38 26z" fill="#941F32"/></svg>';
function bioPanelHTML(app, purpose, dark) {
  const u = bioUI(app); const mode = bioModeOf(app); const ph = u.bioPhase || 'idle'; const ios = app === 'control' || S.ui.os !== 'android';
  const faceName = ios ? 'Face ID' : 'Visage';
  const tabs = `<div class="bio-tabs" role="tablist" aria-label="Méthode biométrique">${[['face', faceName], ['finger', 'Empreinte']].map(([k, l]) => `<button role="tab" aria-selected="${mode === k}" data-a="bioMode" data-app="${app}" data-v="${k}" ${ph === 'scan' ? 'disabled' : ''}>${l}</button>`).join('')}</div>`;
  const title = ph === 'ok' ? 'Identité confirmée' : mode === 'face' ? (ph === 'scan' ? 'Analyse du visage…' : `Confirmez avec ${faceName}`) : (u.bioHold ? 'Gardez le doigt posé…' : 'Posez votre doigt sur le capteur');
  const face = `<div class="bio-cam ph-${ph}${u.bioCam === 'on' ? ' is-live' : ''}">${u.bioCam === 'on' ? `<video class="bio-video" data-keep="bio-video-${app}" autoplay muted playsinline></video>` : FACE_SVG}<span class="bio-corners" aria-hidden="true"></span>${ph === 'scan' ? '<span class="bio-scanline" aria-hidden="true"></span><span class="bio-mesh" aria-hidden="true"></span>' : ''}${ph === 'ok' ? `<span class="bio-ok">${ic('check', 'lg')}</span>` : ''}</div>
    <p class="bio-hint">${ph === 'idle' ? 'Placez votre visage dans le cadre, à environ 30 cm.' : ph === 'scan' ? (u.bioCam === 'on' ? 'Caméra frontale active · rien n’est enregistré.' : 'Caméra indisponible : visage simulé pour la démonstration.') : 'Visage reconnu.'}</p>
    ${ph === 'idle' ? `<button class="btn ${dark ? 'dark' : 'brand'} block bio-go" data-a="bioFace" data-app="${app}">Lancer ${faceName}</button>` : ''}`;
  const finger = `<button type="button" class="bio-finger ph-${ph}${u.bioHold ? ' is-hold' : ''}" data-hold="${app}" aria-label="Capteur d’empreinte : maintenez appuyé pour valider"><svg class="bio-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle class="p" cx="60" cy="60" r="54"/></svg>${ph === 'ok' ? ic('check', 'lg') : FP_SVG}</button>
    <p class="bio-hint">${ph === 'ok' ? 'Empreinte reconnue.' : u.bioHold ? 'Lecture en cours, ne bougez pas.' : 'Maintenez le doigt appuyé environ une seconde.'}${u.bioFail && ph !== 'ok' ? ' <b>Doigt levé trop tôt, réessayez.</b>' : ''}</p>`;
  if (u.bioPin && ph !== 'ok') return `<div class="bio-panel${dark ? ' dark' : ''}"><h2 class="h2 bio-title">Valider avec le code PIN</h2><p class="small muted bio-purpose">${esc(purpose)}</p>
    <label class="bio-pin"><span class="sr">Code PIN à 4 chiffres</span><input id="bio-pin-${app}" class="num" type="password" inputmode="numeric" autocomplete="one-time-code" maxlength="4" placeholder="••••" value="2580" aria-describedby="bio-pin-h-${app}"></label>
    <p class="bio-hint" id="bio-pin-h-${app}">${u.bioPinErr ? '<b>Code incorrect.</b> ' : ''}Code de démonstration : 2580.</p>
    <button class="btn ${dark ? 'dark' : 'brand'} block bio-go" data-a="bioPinOk" data-app="${app}">Valider</button>
    <div class="bio-alt"><button class="bio-cancel" data-a="bioPinBack" data-app="${app}">Réessayer la biométrie</button><button class="bio-cancel" data-a="bioCancel" data-app="${app}">Annuler</button></div></div>`;
  return `<div class="bio-panel${dark ? ' dark' : ''}">${tabs}<h2 class="h2 bio-title" aria-live="polite">${title}</h2><p class="small muted bio-purpose">${esc(purpose)}</p>${mode === 'face' ? face : finger}
    ${ph !== 'ok' ? `<div class="bio-alt"><button class="bio-cancel" data-a="bioPinOpen" data-app="${app}" ${ph === 'scan' ? 'disabled' : ''}>Valider avec le code PIN</button><button class="bio-cancel" data-a="bioCancel" data-app="${app}">Annuler</button></div>` : ''}
    <p class="tiny faint bio-legal">Biométrie simulée. En production : Face ID, Touch ID ou empreinte Android via le système du téléphone ; aucune donnée biométrique ne quitte l’appareil.</p></div>`;
}
function bioSheetHTML(app, purpose, dark) { return bioPanelHTML(app, purpose, dark); }
function bioSuccess(app) {
  const u = bioUI(app); bioStop(app); u.bioPhase = 'ok'; u.bioHold = false; u.bioFail = false; u.bioScan = false; u.bioPin = false; BIO_OK_AT[app] = Date.now();
  S.sec.log.unshift({ ts: now(), app, ev: bioModeOf(app) === 'finger' ? 'Empreinte validée' : 'Visage validé' }); commit();
  setTimeout(() => {
    u.bioPhase = 'idle'; u.bioCam = '';
    const fn = pendingBio[app] || (app === 'control' && !S.ui.control.authed && S.ui.control.login?.step === 3 && typeof ctlLoginFinish === 'function' ? ctlLoginFinish : null);
    pendingBio[app] = null; if (u.sheet?.type === 'bio') u.sheet = null;
    commit(); if (fn) fn();
  }, REDUCED() ? 150 : 750);
}
/* empreinte : appui maintenu (souris, doigt, ou clavier Entrée/Espace) */
const FP_HOLD_MS = 1100;
function fpStart(app) { const u = bioUI(app); if (u.bioPhase === 'ok') return; u.bioHold = true; u.bioFail = false; u.bioPhase = 'scan'; commit(); clearTimeout(BIO_TIMER[app]); BIO_TIMER[app] = setTimeout(() => bioSuccess(app), FP_HOLD_MS); }
function fpEnd(app) { const u = bioUI(app); if (!u.bioHold) return; if (BIO_TIMER[app]) { clearTimeout(BIO_TIMER[app]); BIO_TIMER[app] = 0; if (u.bioPhase !== 'ok') { u.bioPhase = 'idle'; u.bioFail = true; } } u.bioHold = false; commit(); }
document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-hold]'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} fpStart(b.dataset.hold); });
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, e => { const b = e.target.closest?.('[data-hold]'); const app = b?.dataset.hold || ['client', 'partner', 'control'].find(a => S.ui[a].bioHold); if (app) fpEnd(app); });
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-hold]')) e.preventDefault(); });
document.addEventListener('keydown', e => { const b = e.target.closest?.('[data-hold]'); if (b && (e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); fpStart(b.dataset.hold); } });
document.addEventListener('keyup', e => { const b = e.target.closest?.('[data-hold]'); if (b && (e.key === 'Enter' || e.key === ' ')) fpEnd(b.dataset.hold); });
Object.assign(A, {
  bioMode: d => { const u = bioUI(d.app); bioStop(d.app); u.bioMode = d.v; u.bioPhase = 'idle'; u.bioCam = ''; u.bioFail = false; commit(); },
  bioFace: async d => {
    const app = d.app, u = bioUI(app); u.bioPhase = 'scan'; u.bioScan = true; u.bioCam = ''; commit();
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('no-cam');
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } }, audio: false });
      if (u.bioPhase !== 'scan') { st.getTracks().forEach(t => t.stop()); return; }
      BIO_STREAM[app] = st; u.bioCam = 'on';
    } catch (_) { u.bioCam = 'off'; }
    commit(); clearTimeout(BIO_TIMER[app]); BIO_TIMER[app] = setTimeout(() => bioSuccess(app), u.bioCam === 'on' ? 2600 : 2000);
  },
  bioScan: d => d.finger ? fpStart(d.app) : A.bioFace(d),
  bioPinOpen: d => { const u = bioUI(d.app); bioStop(d.app); clearTimeout(BIO_TIMER[d.app]); Object.assign(u, { bioPin: true, bioPinErr: false, bioPhase: 'idle', bioHold: false, bioCam: '' }); commit(); setTimeout(() => document.getElementById('bio-pin-' + d.app)?.focus(), 30); },
  bioPinBack: d => { const u = bioUI(d.app); u.bioPin = false; u.bioPinErr = false; commit(); },
  bioPinOk: d => { const el = document.getElementById('bio-pin-' + d.app); const u = bioUI(d.app); if ((el?.value || '') !== '2580') { u.bioPinErr = true; commit(); S.sec.log.unshift({ ts: now(), app: d.app, ev: 'Code PIN refusé' }); return; } u.bioPinErr = false; S.sec.log.unshift({ ts: now(), app: d.app, ev: 'Code PIN validé (repli biométrie)' }); bioSuccess(d.app); },
  bioCancel: d => { const u = bioUI(d.app); bioStop(d.app); pendingBio[d.app] = null; if (u.sheet?.type === 'bio') u.sheet = null; Object.assign(u, { bioScan: false, bioPhase: 'idle', bioHold: false, bioCam: '', bioFail: false, bioPin: false, bioPinErr: false }); commit(); toast(d.app, 'Action annulée : confirmation biométrique requise.', 'bad'); },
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
  if (page === 'a_wallet' || page === 'a_map') return true; // carte en direct : tous les agents, limitée à leur agence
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
