// Captures de tous les écrans. Lancer le site (python3 -m http.server) puis : node tools/captures.js <dossier> <préfixes|all> [largeur hauteur]
const { chromium } = require('playwright');
const [out, filt = 'all', W = '390', H = '844'] = process.argv.slice(2);
const LC = `const u=C(); u.current='C-01'; u.authed=true; u.locked=false; u.screen='home'; u.sheet=null;`;
const LP = `const u=PU(); u.current='P-01'; u.authed=true; u.locked=false; u.screen='home'; u.sheet=null;`;
const LK = (role, email, ag, page) => `Object.assign(K(),{authed:true,locked:false,role:'${role}',agency:'${ag}',email:'${email}',page:'${page}',sheet:null,bell:false,navOpen:false});`;
const ADM = p => LK('admin', 'k.keita@gozen.ml', 'AG-ACI', p);
const AG = p => LK('agent', 'awa.traore@gozen.ml', 'AG-ACI', p);
const ORD = st => `${LC} A.c_start({svc:'colis'}); C().draft.to='badalabougou'; C().draft.recName='Awa'; C().draft.recPhone='70 11 22 33'; C().draft.step=${st};`;
const ACT = `${LP} const m=S.missions.find(m=>m.status==='open'); acceptMission(m.id,'P-01'); PU().screen='exec';`;
const SC = {
  c01_welcome: ['client', `C().authed=false; C().screen='welcome'`],
  c02_login: ['client', `C().authed=false; C().screen='login'`],
  c03_otp: ['client', `C().authed=false; C().auth.phone='76 12 34 56'; C().screen='otp'`],
  c04_signup: ['client', `C().authed=false; C().signup={first:'',last:''}; C().screen='signup'`],
  c05_lock: ['client', `${LC} C().locked=true`],
  c06_home: ['client', LC],
  c07_services: ['client', `${LC} C().screen='services'`],
  c08_order1: ['client', `${ORD(1)}`],
  c09_order2: ['client', ORD(2)], c10_order3: ['client', ORD(3)], c11_order4: ['client', ORD(4)], c12_order5: ['client', ORD(5)],
  c13_order6: ['client', ORD(6)], c14_order7: ['client', ORD(7)], c15_order8: ['client', ORD(8)],
  c16_track: ['client', `${LC} const m=createOrder(Object.assign({},C().draft||{}, {step:8,service:'colis',from:'aci',to:'badalabougou',veh:'std',pay:'orange',size:'m',recName:'Awa',recPhone:'70 11 22 33',note:'',budget:'',promo:''})); acceptMission(m.id,'P-01'); C().active=m.id; C().screen='track';`],
  c17_trackdone: ['client', `${LC} const m=S.missions.find(m=>m.clientId==='C-01'&&m.status==='done'); C().active=m.id; C().screen='track';`],
  c18_orders: ['client', `${LC} C().screen='orders'`],
  c19_addresses: ['client', `${LC} C().screen='addresses'`],
  c20_loyalty: ['client', `${LC} C().screen='loyalty'`],
  c21_profile: ['client', `${LC} C().screen='profile'`],
  c22_notifs: ['client', `${LC} C().screen='notifs'`],
  c23_menu: ['client', `${LC} C().sheet={type:'menu'}`],
  c24_support: ['client', `${LC} C().screen='profile'; C().sheet={type:'support'}`],
  c25_settings: ['client', `${LC} C().screen='profile'; C().sheet={type:'settings'}`],
  c26_payments: ['client', `${LC} C().screen='profile'; C().sheet={type:'payments'}`],
  c27_wallet: ['client', `${LC} C().screen='wallet'`],
  c28_walletempty: ['client', `${LC} C().current='C-02'; C().screen='wallet'`],
  c29_topup: ['client', `${LC} C().screen='wallet'; C().sheet={type:'topup'}`],
  c30_move: ['client', `${LC} C().screen='wallet'; C().sheet={type:'move',id:'ZW-2'}`],
  c31_zenhelp: ['client', `${LC} C().screen='wallet'; C().sheet={type:'zenhelp'}`],
  c32_ordersship: ['client', `${LC} C().screen='orders'; C().ofilter='deliv'`],
  c33_notifsunread: ['client', `${LC} C().screen='notifs'; C().ntab='unread'`],
  c34_faq: ['client', `${LC} C().screen='profile'; C().faq=1; C().sheet={type:'support'}`],
  c35_claims: ['client', `${LC} S.tickets.unshift({id:'TK-900',type:'reclamation',from:'client',who:'Aminata Coulibaly',missionId:'GZ-1054',subject:'Mon envoi est en retard',status:'progress',ts:Date.now()-3600000}); C().screen='profile'; C().supTab='claims'; C().sheet={type:'support'}`],
  c36_order7zen: ['client', `${ORD(7)}`],
  c37_homewallet: ['client', `${LC}`],
  c38_profile: ['client', `${LC} C().screen='profile'`],
  c39_pinfo: ['client', `${LC} C().screen='profile'; A.c_pOpen()`],
  c40_pinfoerr: ['client', `${LC} C().screen='profile'; A.c_pOpen(); C().pf.dob='31/02/1990'; C().pf.email='abc'; A.c_pSave()`],
  c41_pid: ['client', `${LC} C().current='C-04'; C().screen='profile'; C().sheet={type:'pid'}`],
  c42_pemerg: ['client', `${LC} C().screen='profile'; C().sheet={type:'pemerg'}`],
  c43_psec: ['client', `${LC} C().screen='profile'; C().sheet={type:'psec'}`],
  c44_pdev: ['client', `${LC} C().screen='profile'; C().sheet={type:'pdev'}`],
  c45_plog: ['client', `${LC} C().screen='profile'; C().sheet={type:'plog'}`],
  c46_ppin: ['client', `${LC} C().screen='profile'; A.c_pinOpen()`],
  c47_privacy: ['client', `${LC} C().screen='profile'; C().sheet={type:'privacy'}`],
  c48_pdel: ['client', `${LC} C().screen='profile'; C().dl={word:'sup',err:'Tapez le mot SUPPRIMER pour confirmer.'}; C().sheet={type:'pdel'}`],
  c49_pref: ['client', `${LC} C().screen='profile'; C().sheet={type:'pref'}`],
  c50_pbiz: ['client', `${LC} C().screen='profile'; profOf().biz={on:true,name:'Kanté Import',nif:''}; C().sheet={type:'pbiz'}`],
  c51_pstats: ['client', `${LC} C().screen='profile'; C().sheet={type:'pstats'}`],
  c52_plegal: ['client', `${LC} C().screen='profile'; C().sheet={type:'plegal'}`],
  c53_pphoto: ['client', `${LC} C().screen='profile'; C().sheet={type:'pphoto'}`],
  c54_profdel: ['client', `${LC} C().screen='profile'; profOf().delAt=Date.now()+30*864e5`],
  p01_login: ['partner', `PU().authed=false; PU().screen='login'`],
  p02_otp: ['partner', `PU().authed=false; PU().auth.phone='76 45 12 08'; PU().screen='otp'`],
  p03_ob1: ['partner', `PU().authed=false; A.p_startOb()`],
  ...Object.fromEntries([2,3,4,5,6,7,8,9].map(i => ['p0' + (3 + i - 1 > 9 ? '' : '') + 'ob' + i, ['partner', `PU().authed=false; A.p_startOb(); PU().ob.step=${i}`]])),
  p10_home: ['partner', LP],
  p11_missions: ['partner', `${LP} PU().screen='missions'`],
  p12_detail: ['partner', `${LP} PU().screen='missions'; PU().sheet={type:'detail',id:S.missions.find(m=>m.status==='open').id}`],
  p13_exec: ['partner', ACT],
  p14_wallet: ['partner', `${LP} PU().screen='wallet'`],
  p15_buy: ['partner', `${LP} PU().screen='wallet'; PU().sheet={type:'buy'}`],
  p16_earnings: ['partner', `${LP} PU().screen='earnings'`],
  p17_progress: ['partner', `${LP} PU().screen='progress'`],
  p18_vehicles: ['partner', `${LP} PU().screen='vehicles'`],
  p19_dossier: ['partner', `${LP} PU().screen='dossier'`],
  p20_profile: ['partner', `${LP} PU().screen='profile'`],
  p21_notifs: ['partner', `${LP} PU().screen='notifs'`],
  p22_lock: ['partner', `${LP} PU().locked=true`],
  p23_avail: ['partner', `${LP} PU().screen='availability'`],
  p24_decline: ['partner', `${LP} PU().screen='missions'; const mm=S.missions.find(m=>m.status==='open'); PU().sheet={type:'decline',id:mm.id}`],
  p25_payout: ['partner', `${LP} PU().screen='earnings'; PU().sheet={type:'payout'}`],
  p26_declined: ['partner', `${LP} PU().screen='missions'; const mm=S.missions.find(m=>m.status==='open'); declineMission(mm.id,'P-01','Trop loin de moi'); PU().filters.type='declined'`],
  p27_rental: ['partner', `${LP} PU().screen='vehicles'; requestRental('P-01', S.motos.find(x=>x.status==='available').id,'jour')`],
  p28_exec_drop: ['partner', `${ACT} setStage(S.missions.find(m=>m.partnerId==='P-01'&&m.status==='accepted'),'at_dest')`],
  p29_done: ['partner', `${ACT} const q=S.missions.find(m=>m.partnerId==='P-01'&&m.status==='accepted'); setStage(q,'at_dest'); PU().proof[q.id]={drop:true,sig:'x',pickup:true}; PU().code=q.otp; A.p_finish({id:q.id})`],
  p30_home2: ['partner', `${LP} PU().screen='home'`],
  p31_profile: ['partner', `${LP} PU().screen='profile'`],
  p32_info: ['partner', `${LP} PU().screen='pinfo'`],
  p33_infoedit: ['partner', `${LP} PU().screen='pinfo'; A.p_sheet({t:'info'}); PU().draft.birth='31/02/1990'; A.p_saveInfo()`],
  p34_docs: ['partner', `${LP} PU().screen='dossier'`],
  p35_docup: ['partner', `${LP} PU().screen='dossier'; A.p_docOpen({k:'casier'}); A.p_docPhoto()`],
  p36_veh: ['partner', `${LP} PU().screen='vehicles'`],
  p37_pay: ['partner', `${LP} PU().screen='ppay'`],
  p38_perf: ['partner', `${LP} PU().screen='pperf'`],
  p39_train: ['partner', `${LP} PU().screen='ptrain'`],
  p40_sec: ['partner', `${LP} PU().screen='psec'`],
  p41_priv: ['partner', `${LP} PU().screen='ppriv'`],
  p42_help: ['partner', `${LP} PU().screen='phelp'`],
  p43_report: ['partner', `${LP} PU().screen='phelp'; A.p_sheet({t:'report',id:'accident'})`],
  p44_pin: ['partner', `${LP} PU().screen='psec'; A.p_sheet({t:'pin'}); PU().draft.pin='12'; A.p_savePin()`],
  p45_payacct: ['partner', `${LP} PU().screen='ppay'; A.p_sheet({t:'payacct'})`],
  p46_emerg: ['partner', `${LP} PU().screen='pinfo'; A.p_sheet({t:'emerg'})`],
  k00_login: ['control', `K().authed=false`],
  ...Object.fromEntries(['d_home','d_fleet','d_missions','d_users','d_staff','d_agencies','d_finance','d_pricing','d_analytics','d_notifs','d_security'].map(p => ['k_' + p, ['control', ADM(p)]])),
  ...Object.fromEntries(['a_home','a_desk','a_ops','a_cash','a_zen','a_dossiers','a_onboard','a_motos','a_tickets','a_disputes'].map(p => ['k_' + p, ['control', AG(p)]])),
  k_drawer_mission: ['control', `${ADM('d_missions')} K().sheet={type:'mission',id:S.missions[0].id}`],
  k_denied: ['control', `${AG('d_home')}`],
  k_a_deskq: ['control', `${AG('a_desk')} K().deskTab='queue';`],
  k_d_posts: ['control', `${ADM('d_agencies')} K().agTab='posts';`],
  k_d_postform: ['control', `${ADM('d_agencies')} K().agTab='posts'; A.k_postOpen({});`],
  k_a_fiche: ['control', `${AG('a_fiche')} K().fiche={t:'client',id:'C-03'};`],
  k_a_fiche_search: ['control', `${AG('a_fiche')} K().fq='aminata';`],
  k_a_tool: ['control', `${AG('a_fiche')} K().fiche={t:'client',id:'C-03'}; A.k_tOpen({act:'refund'});`],
  k_a_toolover: ['control', `${AG('a_fiche')} K().fiche={t:'client',id:'C-03'}; A.k_tOpen({act:'refund'}); const m=K().tl.vals.mission; Object.assign(K().tl.vals,{kind:'other',ref:'Recharge Zen',amount:'15000',reason:'Double débit'}); A.k_tNext();`],
  k_a_partner: ['control', `${AG('a_fiche')} K().fiche={t:'partner',id:'P-01'};`],
  k_a_guide: ['control', AG('a_guide')],
  k_a_denied_forced: ['control', `${AG('a_home')} K().page='d_home';`],
  k_d_fiche: ['control', `${ADM('d_fiche')} K().fiche={t:'partner',id:'P-01'};`],
  k_d_approvals: ['control', ADM('d_approvals')],
  k_d_agents: ['control', ADM('d_agents')],
  k_d_audit: ['control', ADM('d_audit')],
  k_d_guide: ['control', ADM('d_guide')],
  k_dark_home: ['control', `${ADM('d_home')} K().theme='dark';`],
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [name, [app, setup]] of Object.entries(SC)) {
    if (filt !== 'all' && !filt.split(',').some(f => name.startsWith(f))) continue;
    const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +W > 800 ? 1 : 2, isMobile: +W < 800, hasTouch: +W < 800, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/tile|cartocdn|openstreetmap|fonts|ERR_TUNNEL/.test(m.text())) errs.push(name + ' console: ' + m.text().slice(0, 120)); });
    await p.goto('http://localhost:8000/?app=' + app); await p.waitForTimeout(600);
    if (+W >= 800 && app !== 'control') await p.evaluate(`S.ui.view='${app}'; renderStage && renderStage()`);
    if (+W >= 800 && app === 'control') await p.evaluate(`S.ui.view='control'; renderStage && renderStage()`);
    try { await p.evaluate(`(()=>{${setup}})(); commit();`); } catch (e) { errs.push(name + ' setup: ' + e.message.split('\n')[0]); }
    await p.waitForTimeout(app === 'control' ? 1000 : 1000);
    // vrai débordement : la page ou un écran défile horizontalement (les carrousels et cartes rognés ne comptent pas)
    const ov = await p.evaluate(() => { const w = innerWidth; let n = document.scrollingElement.scrollWidth > w + 1 ? 1 : 0;
      document.querySelectorAll('.gz-view, .cx-main, .app-root, .gzapp').forEach(e => { if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'hidden') n++; }); return n; });
    if (ov) errs.push(name + ` : défilement horizontal (${ov})`);
    await p.screenshot({ path: `${out}/${name}.png` }); await ctx.close();
  }
  console.log(errs.join('\n') || 'aucune erreur'); await b.close();
})();
