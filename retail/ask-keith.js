// Static headers use native disclosure menus; JavaScript adds dismissal only.
(() => {
 const header=document.querySelector('header.tbk-static-header');if(!header)return;
 header.querySelectorAll('.tbk-services-panel').forEach(panel=>{if(panel.querySelector('a[href="/ecutek-brz-tuning.html"]'))return;const link=document.createElement('a');link.href='/ecutek-brz-tuning.html';link.textContent='EcuTek tuning · BRZ, FR-S, 86 & GR86';const overview=panel.querySelector('a[href="/shop.html"]');if(overview)overview.after(link);else panel.prepend(link);});
 const mobile=header.querySelector('.tbk-native-mobile-menu');
 const desktop=header.querySelector('.tbk-desktop-navigation .tbk-services-menu');
 function closeMenu(menu){
  if(!menu)return;
  menu.querySelectorAll('details[open]').forEach(branch=>branch.open=false);
  menu.open=false;
 }
 function dismissOutside(target){
  for(const menu of [mobile,desktop]){
   if(menu?.open&&!menu.contains(target))closeMenu(menu);
  }
 }
 header.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  const open=event.target.closest('details[open]');
  if(open){event.preventDefault();closeMenu(open);open.querySelector('summary').focus();}
 });
 header.addEventListener('click',event=>{
  if(event.target.closest('a[href]')){closeMenu(mobile);closeMenu(desktop);}
 });
 document.addEventListener('click',event=>dismissOutside(event.target));
 document.addEventListener('focusin',event=>dismissOutside(event.target));
 window.matchMedia?.('(max-width:1000px)')?.addEventListener?.('change',()=>{
  closeMenu(desktop);
  closeMenu(mobile);
 });
})();
// Shared logo-first header; native details supports keyboard and touch.
(() => {
 const header=document.querySelector('body.tbk-brand > header');if(!header||header.classList.contains('tbk-static-header'))return;
 const brand=header.querySelector('.brand');if(brand){brand.setAttribute('aria-label','Tuned by Keith — home');const wordmark=brand.querySelector('.brand-wordmark');if(wordmark)wordmark.remove();const logo=brand.querySelector('img');if(logo){logo.alt='Tuned by Keith';logo.width=96;logo.height=96;}}
 const nav=header.querySelector('nav');if(!nav)return;
 nav.setAttribute('aria-label','Main navigation');
 nav.innerHTML='<details class="tbk-services-menu"><summary>Services <span aria-hidden="true">⌄</span></summary><div class="tbk-services-panel"><a href="/shop.html">All services &amp; pricing</a><a href="/ecutek-brz-tuning.html">EcuTek · BRZ, FR-S, 86 &amp; GR86</a><a href="/subaru-wrx-sti-tuning.html">Subaru WRX &amp; STI</a><a href="/porsche-tuning.html">Porsche tuning</a><a href="/ford-tuning.html">Ford Focus, Fiesta &amp; Raptor</a><a href="/cobb-custom-tuning.html">COBB tuning</a><a href="/standalone-ecu-tuning.html">Standalone ECUs</a><a href="/dyno-tuning/">Dyno &amp; travel tuning</a></div></details><a href="/media.html">Builds &amp; results</a><a href="/tuning-knowledge.html">Tuning knowledge</a><a href="/about-keith-fields.html">About Keith</a><a class="button small" href="/shop.html#service-menu">Buy tuning</a>';
 document.querySelector('body > .service-nav')?.remove();
 const menu=nav.querySelector('details');document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});
 const style=document.createElement('style');style.textContent=`body.tbk-brand>header{padding:12px 6%;flex-wrap:nowrap;min-height:120px}body.tbk-brand>header>.brand img{width:96px!important;height:96px!important;max-width:none;object-fit:contain}body.tbk-brand>header>nav{gap:1.6rem;align-items:center}.tbk-services-menu{position:relative;border:0;margin:0;padding:0}.tbk-services-menu summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:.6rem;font-size:.9rem;font-weight:600;min-height:48px;padding:0}.tbk-services-menu summary::-webkit-details-marker{display:none}.tbk-services-panel{position:absolute;top:100%;left:0;z-index:50;min-width:260px;background:#132031;border:1px solid #435164;border-radius:8px;padding:12px;box-shadow:0 12px 40px #0008}.tbk-services-panel a{display:block!important;padding:10px 12px;min-height:44px;text-decoration:none;font-size:.9rem;color:#f5f7fa}.tbk-services-panel a:hover{background:#25354b;border-radius:4px}body.tbk-brand>header a:focus-visible,.tbk-services-menu summary:focus-visible{outline:2px solid #f58a38;outline-offset:4px}@media(max-width:1000px){body.tbk-brand.tbk-mobile-nav>header{padding:10px 6%;min-height:96px}body.tbk-brand>header>.brand img{width:76px!important;height:76px!important}body.tbk-brand.tbk-menu-open>header>nav{align-items:stretch;gap:0}.tbk-services-panel{position:static;min-width:0;box-shadow:none;margin-bottom:8px}.tbk-services-menu summary{width:100%;min-height:48px}body.tbk-brand #tbk-menu-toggle{background:transparent;color:#f5f7fa;border-color:#66758a;border-radius:6px}body.tbk-brand>header>nav>a{min-height:48px}}`;
 document.head.append(style);
})();
// Progressive enhancement: all links remain visible when JavaScript is unavailable.
(() => {
  const header = document.querySelector('body > header');
  const nav = header && header.querySelector('nav');
  const services = document.querySelector('body > .service-nav');
  if (!header || header.classList.contains('tbk-static-header') || !nav || document.getElementById('tbk-menu-toggle')) return;
  nav.id = nav.id || 'tbk-main-navigation';
  if (services) services.id = services.id || 'tbk-service-navigation';
  const button = document.createElement('button');
  button.id = 'tbk-menu-toggle'; button.type = 'button'; button.textContent = 'Menu';
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', [nav.id, services && services.id].filter(Boolean).join(' '));
  const setOpen = open => {
    document.body.classList.toggle('tbk-menu-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Close menu' : 'Menu';
  };
  button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
  header.insertBefore(button, nav);
  const closeOnLink = e => { if (e.target.closest('a[href]')) setOpen(false); };
  nav.addEventListener('click', closeOnLink);
  if (services) services.addEventListener('click', closeOnLink);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') { setOpen(false); button.focus(); }
  });
  const style = document.createElement('style');
  style.textContent = '#tbk-menu-toggle{display:none}@media(max-width:1000px){body.tbk-mobile-nav>header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem;padding-block:1rem}body.tbk-mobile-nav>header>.brand{max-width:calc(100% - 115px);font-size:1.2rem}#tbk-menu-toggle{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:70px;padding:.65rem .8rem;border:1px solid #59616b;border-radius:4px;background:#fff;color:#111720;font:600 .9rem/1.2 sans-serif}body.tbk-mobile-nav:not(.tbk-menu-open)>header>nav,body.tbk-mobile-nav:not(.tbk-menu-open)>.service-nav{display:none}body.tbk-mobile-nav.tbk-menu-open>header>nav{display:flex;flex-direction:column;align-items:stretch;width:100%;gap:0}body.tbk-mobile-nav.tbk-menu-open>header>nav>a{display:block;min-height:44px;padding:.65rem 0}body.tbk-mobile-nav.tbk-menu-open>header>nav>a.button{padding:.8rem;max-width:none}body.tbk-mobile-nav.tbk-menu-open>.service-nav{display:grid;grid-template-columns:1fr 1fr;gap:.25rem 1rem}body.tbk-mobile-nav>.service-nav>a{min-height:44px;display:flex!important;align-items:center}}';
  document.head.append(style);
  document.body.classList.add('tbk-mobile-nav');
})();

(() => {
  if (document.getElementById('ask-keith')) return;
  const style = document.createElement('style');
  style.textContent = `#ask-keith{position:fixed;right:20px;bottom:20px;z-index:1000;font:15px/1.5 'DM Sans',sans-serif;color:#111720}#ask-keith summary{list-style:none;cursor:pointer;background:var(--accent,#ff6a00);color:#111720;border:2px solid #111720;border-radius:12px;padding:12px 10px;font-weight:700;box-shadow:0 4px 20px #0003;min-height:48px;width:56px;height:56px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:7px;margin-left:auto}#ask-keith summary::-webkit-details-marker{display:none}#ask-keith summary:focus-visible,#ask-keith a:focus-visible,#ask-keith button:focus-visible{outline:3px solid #2371c8;outline-offset:4px}#ask-keith .ask-panel{position:absolute;right:0;bottom:66px;background:#fff;border:1px solid #dce0e5;border-radius:16px;padding:24px;width:340px;max-width:calc(100vw - 48px);max-height:calc(100dvh - 110px);overflow:auto;box-shadow:0 12px 40px #0003}#ask-keith h2{font:700 24px/1.2 'DM Sans',sans-serif;margin:0 35px 12px 0}#ask-keith p{margin:0 0 16px;font-size:15px}#ask-keith .ask-close{position:absolute;right:12px;top:12px;border:0;background:#edf0f3;border-radius:50%;width:44px;height:44px;font-size:24px;cursor:pointer;color:#111720}#ask-keith .ask-link{display:block;text-decoration:none;font-weight:700;border-radius:8px;padding:13px;margin:10px 0;text-align:center;background:var(--accent,#ff6a00);color:#111720}#ask-keith .ask-book{background:#111720;color:#fff}#ask-keith .ask-hours{font-size:13px;color:#59616b;margin-top:16px;margin-bottom:0}body{padding-bottom:86px}@media(max-width:1439px){body{padding-bottom:0}details#ask-keith.ask-contact, details#ask-keith.ask-contact:not([open]) {
    position: relative;
    right: auto;
    bottom: auto;
    z-index: auto;
    width: auto;
    margin: 0 max(6%, env(safe-area-inset-right)) calc(24px + env(safe-area-inset-bottom)) max(6%, env(safe-area-inset-left));
  }
  details#ask-keith.ask-contact > summary {
    width: 100%;
    height: auto;
    min-height: 52px;
    padding: 12px 16px;
    gap: 10px;
    white-space: nowrap;
  }#ask-keith summary::after{content:"Talk to Keith"}#ask-keith .ask-panel{position:relative;right:auto;bottom:auto;width:100%;box-sizing:border-box;max-width:none;max-height:none;margin-top:12px;padding:22px}#ask-keith h2{font-size:22px}}`;
  document.head.append(style);
  const box = document.createElement('details'); box.id = 'ask-keith'; box.className = 'ask-contact';
  const message = encodeURIComponent('Hi Keith! I found Tuned by Keith and would like to discuss my setup.\nVehicle/year:\nECU or tuning platform:\nModifications and fuel:\nGoals or questions:');
  box.innerHTML = `<summary aria-label="Talk to Keith" title="Talk to Keith"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/><path d="M8 10h8M8 14h5"/></svg></summary><section class="ask-panel" aria-label="Contact Keith"><button class="ask-close" type="button" aria-label="Close Ask Keith">×</button><h2>Talk to Keith.</h2><p>Tell me about your vehicle, tuning platform and goals.</p><a class="ask-link" href="/shop.html#request">Send a tuning inquiry →</a><a class="ask-link" href="mailto:keith@tunedbykeith.com?subject=Tuned%20by%20Keith%20inquiry">Email Keith directly ↗</a><a class="ask-link" href="tel:+17143674201">Call Keith: (714) 367-4201</a><a class="ask-link ask-book" href="https://calendar.google.com/calendar/u/0/appointments/schedules/AcZssZ1uwmWzZYBTlf0F6ZN7jSnhNaSlM-oJDkHatsmJCgnErI9C6S3hx7M77WzOxICKiBd8jdaE5WOm" target="_blank" rel="noopener noreferrer">Book a 30-minute appointment ↗</a><p class="ask-hours">Monday–Friday · 8 a.m.–6 p.m. Pacific<br>Choose the contact method that suits you. I’ll reply when available.</p></section>`;
  const close = () => { box.open=false; box.querySelector('summary').focus(); };
  box.querySelector('button').addEventListener('click',close);
  box.addEventListener('keydown',event => {if(event.key==='Escape'){event.preventDefault();close();}});
  const panel = box.querySelector('.ask-panel');
  panel.tabIndex = -1;
  box.addEventListener('toggle', () => {
    if (!box.open) return;
    panel.focus({preventScroll:true});
    // On phones and tablets the contact options expand below the launcher.
    // Bring them into view so opening the control has a visible result.
    if (window.matchMedia('(max-width:1439px)').matches) panel.scrollIntoView({block:'start',behavior:'instant'});
  });
  document.body.append(box);
})();

// Traffic measurement and inquiry attribution. Never send form contents to analytics.
(() => {
  const clean = value => String(value || '').replace(/[^a-zA-Z0-9_ .-]/g, '').slice(0, 100);
  const query = new URLSearchParams(location.search);
  // One consent-aware campaign store serves both inquiries and checkout.
  try { sessionStorage.removeItem('tbk-attribution'); } catch {}
  function analyticsAllowed(){
    try{
      return localStorage.getItem('tbk-analytics-choice')==='yes' &&
        navigator.globalPrivacyControl!==true && navigator.doNotTrack!=='1' &&
        query.get('tbk_test')!=='1' && query.get('tbk_owner')!=='1' &&
        !(query.get('utm_source')==='qa'&&query.get('utm_medium')==='test') &&
        sessionStorage.getItem('tbk-measurement-test')!=='1' &&
        localStorage.getItem('tbk-owner-exclude-v1')!=='1';
    }catch{return false;}
  }
  // Public campaign detail only: never retain click IDs, search queries or form text.
  // Capture after an explicit analytics + ad measurement choice, including a choice
  // made after this script loaded. Keep details separate from the existing UTM labels.
  const adDetailKey = 'tbk-google-ads-detail-v1';
  const adDetailRules = {
    utm_term: /^[a-zA-Z0-9][a-zA-Z0-9 _.-]{0,79}$/,
    ads_network: /^(g|s|a|d|x|ytv|yts|vp|gtv)$/,
    ads_device: /^(m|t|c)$/,
    ads_matchtype: /^(e|p|b|a)$/
  };
  // A history entry is not a new ad click. Keep the latest eligible session labels.
  let historyVisit = globalThis.performance?.getEntriesByType?.('navigation')?.[0]?.type === 'back_forward';
  globalThis.addEventListener?.('pageshow', e => { if (e?.persisted) historyVisit = true; });
  function inquiryAdDetails() {
    try {
      const excluded = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' ||
        (query.get('utm_source') === 'qa' && query.get('utm_medium') === 'test') ||
        query.get('tbk_test') === '1' || query.get('tbk_owner') === '1' ||
        sessionStorage.getItem('tbk-measurement-test') === '1' ||
        localStorage.getItem('tbk-owner-exclude-v1') === '1';
      if (excluded || localStorage.getItem('tbk-analytics-choice') !== 'yes' ||
          localStorage.getItem('tbk-ad-measurement-choice') !== 'yes') {
        sessionStorage.removeItem(adDetailKey);
        return {};
      }
      let saved = JSON.parse(sessionStorage.getItem(adDetailKey) || '{}');
      // Keep device, keyword and network labels with their original campaign.
      if (!historyVisit && ['utm_source','utm_medium','utm_campaign','utm_content','gclid','gbraid','wbraid','oppref'].some(k=>query.has(k))) {
        saved = {};
        if (query.get('utm_source') === 'google' && query.get('utm_medium') === 'cpc') {
          for (const name of Object.keys(adDetailRules)) saved[name] = query.get(name);
        }
      }
      const details = {};
      for (const [name, rule] of Object.entries(adDetailRules)) {
        if (typeof saved?.[name] === 'string' && rule.test(saved[name])) details[name] = saved[name];
      }
      sessionStorage.setItem(adDetailKey, JSON.stringify(details));
      return details;
    } catch { return {}; }
  }
  inquiryAdDetails();
  document.addEventListener('click', event => {
    if (event.target.closest('#tbk-analytics-choice button[data-choice]')) inquiryAdDetails();
  });
  // Keep the first landing page and most recent service guide with the inquiry.
  // Store only known public paths, never query strings, fragments or form values.
  const knownPages = new Set(["/virtual-dyno.html","/referrals.html","/boost-control-oscillation-explained.html","/common-emtron-trigger-setup-mistakes.html","/common-link-g4x-startup-problems.html","/ecu-calibration-support/","/emtron-calibration-support.html","/flex-fuel-calibration-strategy.html","/haltech-calibration-support.html","/how-to-build-a-stable-idle-calibration.html","/how-to-diagnose-sync-loss.html","/how-to-read-a-datalog-properly.html","/knowledge-base.html","/link-ecu-support.html","/motec-calibration-support.html","/motec-ref-sync-troubleshooting.html","/motorsport-can-bus-wiring-best-practices.html","/remote-calibration-support/","/speed-density-vs-maf.html","/standalone-ecu-support/","/subaru-flex-fuel-startup-strategy.html","/torque-management-calibration-strategy.html","/trackside-support/","/understanding-air-temp-sensor-placement.html","/understanding-boost-creep.html","/understanding-can-bus-termination.html","/understanding-canbus-communication.html","/understanding-closed-loop-fuel-control.html","/understanding-crankcase-pressure.html","/understanding-dbwire-throttle-control.html","/understanding-ethanol-content-sensor-behavior.html","/understanding-fuel-pressure-control.html","/understanding-iat-compensation-strategy.html","/understanding-injector-characterization.html","/understanding-injector-timing.html","/understanding-knock-control-strategy.html","/understanding-knock-sensor-noise.html","/understanding-launch-control-strategy.html","/understanding-map-sensor-scaling.html","/understanding-torque-intervention.html","/understanding-transient-fueling.html","/understanding-volumetric-efficiency-modeling.html","/understanding-wastegate-control.html","/why-dbw-throttle-closure-happens.html","/business-support.html","/armando-2015-wrx-motec-build.html","/krispy-2005-legacy-gt-haltech.html","/mary-2009-legacy-specb-build.html","/hks-supercharged-brz.html","/rocket-bunny-frs.html","/existing-order.html","/choosing-a-subaru-etuner.html","/nissan-gtr-tuning.html","/volkswagen-tuning.html","/audi-tuning.html","/honda-tuning.html","/skyline-haltech-tuning.html","/downloads/","/armando-wrx-dyno-video.html","/thomas-2021-sti-cobb-build.html","/2004-wrx-link-autocross.html", "/brett-2020-sti-haltech-nexus-s3.html", "/juan-2013-sti-haltech-build.html", "/corey-2005-sti-haltech-build.html", "/lucas-sti-dyno-video.html", "/david-sti-dyno-video.html", "/atlas-wrx-tuning.html", "/james-2024-wrx-build.html", "/", "/about-keith-fields.html", "/cobb-custom-tuning.html", "/dyno-tuning/", "/build-examples.html", "/2024-wrx-cinderelli-e70.html", "/2019-sti-bcp-turbo-93-octane.html", "/prepare-for-tuning-consultation.html", "/tuning-glossary.html", "/shop.html", "/cobb-green-speed.html", "/lucas-2018-sti-emtron.html", "/keith-2015-sti.html", "/2022-plus-wrx-etuning.html", "/2015-2021-wrx-etuning.html", "/ej-wrx-sti-etuning.html", "/emtron-tuning.html", "/haltech-tuning.html", "/motec-tuning.html", "/link-ecu-tuning.html", "/ecutek-brz-tuning.html", "/ecutek-tuning.html", "/porsche-tuning.html", "/subaru-wrx-sti-tuning.html", "/standalone-ecu-tuning.html", "/media.html", "/terms.html", "/privacy.html", "/orange-county-porsche-subaru-tuning.html", "/porsche-911-turbo-s-cobb-results.html", "/porsche-964-kinsler-engine-tuning.html", "/affiliates.html", "/chris-2020-sti-flex-fuel.html", "/chris-2016-wrx-fa20-build.html", "/tuning-knowledge.html", "/accessport-flashing-datalogging-guide.html", "/knowledge/cobb-accessport.html", "/knowledge/ecutek.html", "/knowledge/open-source.html", "/knowledge/emtron.html", "/knowledge/haltech.html", "/knowledge/link-ecu.html", "/knowledge/motec.html", "/knowledge/maxxecu.html", "/ford-tuning.html", "/jaycee-2017-focus-rs-build.html", "/thomas-2004-sti-haltech-build.html", "/thomas-2024-gr86-hks-turbo.html", "/infiniti-q50-q60-tuning.html", "/mary-2018-infiniti-q60-red-sport.html", "/david-2004-sti-link-build.html"]);
  const servicePages = new Set(["/audi-tuning.html","/honda-tuning.html","/nissan-gtr-tuning.html","/skyline-haltech-tuning.html","/volkswagen-tuning.html","/business-support.html","/ecu-calibration-support/","/emtron-calibration-support.html","/haltech-calibration-support.html","/link-ecu-support.html","/motec-calibration-support.html","/remote-calibration-support/","/standalone-ecu-support/","/trackside-support/","/atlas-wrx-tuning.html","/infiniti-q50-q60-tuning.html","/ford-tuning.html","/cobb-custom-tuning.html","/dyno-tuning/","/2022-plus-wrx-etuning.html","/2015-2021-wrx-etuning.html","/ej-wrx-sti-etuning.html","/emtron-tuning.html","/haltech-tuning.html","/motec-tuning.html","/link-ecu-tuning.html","/ecutek-brz-tuning.html","/ecutek-tuning.html","/porsche-tuning.html","/subaru-wrx-sti-tuning.html","/standalone-ecu-tuning.html","/orange-county-porsche-subaru-tuning.html"]);
  const subaruGuides = new Set(['/atlas-wrx-tuning.html','/2022-plus-wrx-etuning.html','/2015-2021-wrx-etuning.html','/ej-wrx-sti-etuning.html']);
  function updateJourney(){
    if(!analyticsAllowed()){
      try{sessionStorage.removeItem('tbk-journey');}catch{}
      return {};
    }
    const journey={};
    try {
      const saved=JSON.parse(sessionStorage.getItem('tbk-journey')||'{}');
      if(knownPages.has(saved?.landing_page))journey.landing_page=saved.landing_page;
      if(servicePages.has(saved?.service_page))journey.service_page=saved.service_page;
    }catch{}
    // The dyno has no analytics script. After consent on this destination,
    // retain only its public path if it was the first known page.
    if(!journey.landing_page && document.referrer){
      try {
        const from=new URL(document.referrer);
        if(from.origin===location.origin && from.pathname==='/virtual-dyno.html')journey.landing_page=from.pathname;
      }catch{}
    }
    if(!journey.landing_page&&knownPages.has(location.pathname))journey.landing_page=location.pathname;
    // Keep the specific guide when a visitor moves into the shared inquiry form.
    if(servicePages.has(location.pathname)&&!(location.pathname==='/subaru-wrx-sti-tuning.html'&&subaruGuides.has(journey.service_page)))journey.service_page=location.pathname;
    try{sessionStorage.setItem('tbk-journey',JSON.stringify(journey));}catch{}
    return journey;
  }
  function refreshJourney(){
    updateJourney();
    inquiryAdDetails();
  }
  updateJourney();
  window.addEventListener('pageshow',refreshJourney);
  window.addEventListener('storage',refreshJourney);
  document.addEventListener('click',event=>{
    if(event.target.closest('#tbk-analytics-choice button[data-choice]'))updateJourney();
  });
  document.querySelectorAll('form[data-workspace-inquiry]').forEach(form => {
    form.addEventListener('formdata',({formData})=>{
      const journey=updateJourney();
      formData.set('inquiry_page',location.pathname);
      for(const name of ['landing_page','service_page']){
        formData.delete(name);
        if(journey[name])formData.set(name,journey[name]);
      }
      // FormData may run before the bubble-phase submit listener.
      const details=inquiryAdDetails();
      for(const name of Object.keys(adDetailRules)){
        formData.delete(name);
        if(details[name])formData.set(name,details[name]);
      }
    });
    function updateAdDetails() {
      const details = inquiryAdDetails();
      for (const name of Object.keys(adDetailRules)) {
        let field = form.querySelector('input[data-tbk-ad-detail="' + name + '"]');
        if (!details[name]) { field?.remove(); continue; }
        if (!field) {
          field = document.createElement('input');
          field.type = 'hidden'; field.name = name;
          field.setAttribute('data-tbk-ad-detail', name);
          form.append(field);
        }
        field.value = details[name];
      }
    }
    updateAdDetails();
    form.addEventListener('submit', updateAdDetails);
    window.addEventListener('pageshow',updateAdDetails);
    window.addEventListener('storage',updateAdDetails);
    document.addEventListener('click',event=>{
      if(event.target.closest('#tbk-analytics-choice button[data-choice]'))updateAdDetails();
    });
  });
  if (location.hostname !== 'www.tunedbykeith.com' && location.hostname !== 'tunedbykeith.com') return;
  // Apply the same explicit QA/owner exclusion to Vercel's separate counter.
  // Query overrides take effect immediately; site-measurement.js persists them.
  const qaCampaign = query.get('utm_source') === 'qa' && query.get('utm_medium') === 'test';
  let internalVisit = qaCampaign || query.get('tbk_test') === '1' || query.get('tbk_owner') === '1';
  try {
    const testOption = query.get('tbk_test'), ownerOption = query.get('tbk_owner');
    const testVisit = testOption === '0' ? false : testOption === '1' || sessionStorage.getItem('tbk-measurement-test') === '1';
    const ownerVisit = ownerOption === '0' ? false : ownerOption === '1' || localStorage.getItem('tbk-owner-exclude-v1') === '1';
    internalVisit = qaCampaign || testVisit || ownerVisit;
  } catch { return; } // Do not measure when exclusion preferences cannot be read.
  if (internalVisit) return;
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  window.va('beforeSend', event => {
    const url = new URL(event.url);
    const tags = new URLSearchParams();
    let allowed=!historyVisit && analyticsAllowed();
    if(url.searchParams.get('utm_source')==='chatgpt'&&url.searchParams.get('utm_medium')==='paid'){
      try{
        allowed=allowed&&localStorage.getItem('tbk-ad-measurement-choice')==='yes'&&
          localStorage.getItem('tbk-openai-ad-measurement-v1')==='yes';
      }catch{allowed=false;}
    }
    if(allowed)for(const name of ['utm_source','utm_medium','utm_campaign','utm_content']){
      if(url.searchParams.has(name))tags.set(name,clean(url.searchParams.get(name)));
    }
    url.search = tags.toString(); url.hash = '';
    return { ...event, url: url.toString() };
  });
  if (!document.querySelector('script[src="/_vercel/insights/script.js"]')) {
    const script = document.createElement('script');
    script.src = '/_vercel/insights/script.js'; script.defer = true;
    document.head.append(script);
  }
})();

// Give existing customers a direct route to leave honest feedback.
(() => {
  const footer = document.querySelector('footer nav');
  if (!footer || footer.querySelector('[data-google-review]')) return;
  const link = document.createElement('a');
  link.href = 'https://g.page/r/CfxLTGqJjOFTEBM/review';
  link.textContent = 'Review Tuned by Keith on Google';
  link.dataset.googleReview = 'true';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  footer.append(link);
})();

// Keep customer policies accessible from every shared footer.
(() => {
 const footer = document.querySelector('footer nav');
 if (!footer) return;
 for (const [href, label] of [['/terms.html', 'Terms & refunds'], ['/privacy.html', 'Privacy']]) {
  if ([...footer.querySelectorAll('a')].some(a => new URL(a.href).pathname === href)) continue;
  const a = document.createElement('a'); a.href = href; a.textContent = label; footer.append(a);
 }
})();

// Load optional measurement and the inquiry return flow.
(() => {
 // Paid landing pages and their confirmation page load this independently.
 // Reuse that request instead of initializing measurement twice.
 if (document.querySelector('script[src^="/site-measurement.js"]')) return;
 const script = document.createElement('script');
 script.src = '/site-measurement.js?v=20261230-handoff'; script.defer = true;
 document.head.append(script);
})();



// Carry a known build reference into the inquiry email without copying user input.
(() => {
 const form = document.getElementById('inquiry-form') || document.getElementById('tune-intake');
 if (!form) return;
 const matchedBuild = {
  '/2015-2021-wrx-etuning.html':'chris-2016-wrx',
  '/ej-wrx-sti-etuning.html':'chris-2020-sti',
  '/2022-plus-wrx-etuning.html':'james-wrx'
 }[location.pathname];
 if (!matchedBuild && !['/porsche-tuning.html','/subaru-wrx-sti-tuning.html','/shop.html'].includes(location.pathname)) return;
 const labels = {'armando-wrx':'Armando’s 2015 WRX / MoTeC','thomas-2021-sti':'Thomas’s 2021 STI / COBB GTX3576R','corey-sti':'Corey’s 2005 STI / Haltech Elite 2500','chris-2020-sti':'Chris’s 2020 STI / stock-turbo flex fuel','chris-2016-wrx':'Chris’s 2016 WRX / FA20','thomas-sti':'Thomas’s 2005 STI / Haltech','juan-sti':'Juan’s 2013 STI / Haltech G30-900','brett-sti':'Brett’s 2020 STI / Haltech Nexus S3','david-link-sti':'David’s 2004 STI / Link ECU','jaycee-focus-rs':'Jaycee’s 2017 Focus RS','thomas-gr86':'Thomas’s 2024 GR86 / HKS turbo','mary-q60':'Mary’s 2018 Q60 Red Sport','911-cobb':'911 Turbo S / COBB results','macan-cobb':'Macan GTS / COBB','964-kinsler':'964 / Kinsler engine projects','james-wrx':'James’s WRX development','lucas-sti':'Lucas’s Emtron STI','link-wrx':'2004 WRX / Link ECU','cinderelli-wrx':'Cinderelli FA24 WRX','keith-sti':'Keith’s 2015 STI','2019-sti':'2019 STI / BCP turbo','krispy-lgt':'Krispy’s Legacy GT / Haltech','mary-legacy-specb':'Mary’s Legacy SpecB','rocket-bunny-frs':'Rocket Bunny FR-S / Emtron'};
 const keys = new URLSearchParams(location.search).getAll('build');
 const key = keys[0];
 if (!Object.hasOwn(labels,key)) return;
 if (matchedBuild) {
  if (keys.length !== 1 || key !== matchedBuild) return;
  // An editable inquiry reference only. The visitor supplies their own vehicle.
  const label = document.createElement('label');
  label.className = 'form-note';
  label.style.cssText = 'display:flex;align-items:center;gap:.75rem;min-height:44px';
  const ref = document.createElement('input');
  ref.type = 'checkbox'; ref.name = 'build_source'; ref.value = labels[key];
  ref.defaultChecked = true;
  ref.style.cssText = 'flex:none;width:1.25rem;height:1.25rem;min-height:0;margin:0';
  label.append(ref, 'Include ' + labels[key] + ' as a reference for Keith (optional)');
  form.prepend(label);
  form.addEventListener('formdata', ({formData}) => {
   if (!ref.checked) formData.delete('attribution_build');
  });
  return;
 }
 const note = document.createElement('p'); note.className = 'form-note'; note.textContent = 'Build that brought you here: ' + labels[key] + '. Tell me about your own car below.';
 form.prepend(note);
 const field = document.createElement('input'); field.type = 'hidden'; field.name = 'build_source'; field.value = labels[key]; form.append(field);
})();

// Shared social destinations: keep every main-site footer consistent.
(() => { const footer=document.querySelector('footer'); if(!footer || footer.querySelector('.tbk-social-links')) return; footer.insertAdjacentHTML('beforeend',"<nav class=\"tbk-social-links\" aria-label=\"Tuned by Keith social profiles\"><a href=\"https://www.instagram.com/tunedbykeith/\" target=\"_blank\" rel=\"noopener noreferrer\">Instagram ↗</a><a href=\"https://www.facebook.com/profile.php?id=61595876515622\" target=\"_blank\" rel=\"noopener noreferrer\">Facebook ↗</a></nav>"); })();

// Make the business phone available in every shared footer.
(() => { const nav=document.querySelector("footer nav"); if(!nav || nav.querySelector('a[href="tel:+17143674201"]')) return; const a=document.createElement("a"); a.href="tel:+17143674201"; a.textContent="Call Keith: (714) 367-4201"; nav.prepend(a); })();



// Preserve an accessible name for the standalone footer logo.
(()=>{const brand=document.querySelector('body.tbk-brand>footer>.brand');if(brand){brand.setAttribute('aria-label','Tuned by Keith — home');const image=brand.querySelector('img');if(image)image.alt='Tuned by Keith';}})();



// Carry a known Subaru service context into the inquiry without filling required customer details.
(() => {
 if (location.pathname !== '/subaru-wrx-sti-tuning.html') return;
 const form = document.querySelector('form#inquiry-form');
 if (!form) return;
 const contexts = {
  ej: { label: '2002–2014 WRX / 2004–2021 STI (EJ)', example: 'e.g. 2006 WRX or 2018 STI — your exact year and model' },
  fa20: { label: '2015–2021 WRX (FA20)', example: 'e.g. 2016 WRX — your exact year and model' },
  fa24: { label: '2022+ WRX (FA24)', example: 'e.g. 2024 WRX — your exact year and model' }
 };
 const key = new URLSearchParams(location.search).get('generation');
 if (!Object.hasOwn(contexts, key)) return;
 const context = contexts[key];
 const note = document.createElement('p');
 note.className = 'form-note';
 note.id = 'subaru-service-context';
 note.textContent = 'You came from: ' + context.label + ' tuning. Enter your own vehicle below; Keith will confirm compatibility.';
 form.prepend(note);
 const field = document.createElement('input');
 field.type = 'hidden'; field.name = 'service_context'; field.value = context.label;
 form.append(field);
 const vehicle = form.querySelector('input[name="vehicle"]');
 if (vehicle) { vehicle.placeholder = context.example; vehicle.setAttribute('aria-describedby', [vehicle.getAttribute('aria-describedby'), note.id].filter(Boolean).join(' ')); }
})();


// Preserve the current build when a reader uses the shared Ask Keith link.
(() => {
 const builds = {
  '/2019-sti-bcp-turbo-93-octane.html':'2019-sti',
  '/armando-2015-wrx-motec-build.html':'armando-wrx',
  '/thomas-2021-sti-cobb-build.html':'thomas-2021-sti',
  '/brett-2020-sti-haltech-nexus-s3.html':'brett-sti',
  '/corey-2005-sti-haltech-build.html':'corey-sti',
  '/2004-wrx-link-autocross.html':'link-wrx',
  '/juan-2013-sti-haltech-build.html':'juan-sti',
  '/thomas-2004-sti-haltech-build.html':'thomas-sti',
  '/lucas-2018-sti-emtron.html':'lucas-sti',
  '/keith-2015-sti.html':'keith-sti',
  '/chris-2016-wrx-fa20-build.html':'chris-2016-wrx',
  '/chris-2020-sti-flex-fuel.html':'chris-2020-sti',
  '/jaycee-2017-focus-rs-build.html':'jaycee-focus-rs',
  '/david-2004-sti-link-build.html':'david-link-sti',
  '/2024-wrx-cinderelli-e70.html':'cinderelli-wrx',
  '/james-2024-wrx-build.html':'james-wrx',
  '/thomas-2024-gr86-hks-turbo.html':'thomas-gr86',
  '/mary-2018-infiniti-q60-red-sport.html':'mary-q60',
  '/porsche-911-turbo-s-cobb-results.html':'911-cobb',
  '/porsche-964-kinsler-engine-tuning.html':'964-kinsler'
 };
 const build = builds[location.pathname];
 if (!build) return;
 document.querySelectorAll('a[href]').forEach(link => {
  const url = new URL(link.getAttribute('href'), location.href);
  if (url.origin !== location.origin || url.pathname !== '/shop.html' || url.hash !== '#request' || url.searchParams.has('build')) return;
  url.searchParams.set('build', build);
  link.href = url.pathname + url.search + url.hash;
 });
})();

/* Discreet owner shortcut; authentication remains on the admin portal. */
(function addAdminShortcut(){
 const footer=document.querySelector('footer');
 if(!footer||footer.querySelector('[data-admin-shortcut]'))return;
 const link=document.createElement('a');
 link.href='https://tbk-store-production.keith-787.workers.dev/manage';
 link.textContent='Admin';
 link.setAttribute('data-admin-shortcut','true');
 link.setAttribute('aria-label','Admin sign in — order management');
 link.rel='nofollow';
 link.style.cssText='display:inline-block;font-size:12px;font-weight:400;color:#a7b0bd;padding:10px 0;margin-top:12px;text-decoration:none';
 footer.append(link);
})();

// Put a purchase route beside the inquiry route without changing form submission.
(() => {
 const serviceIds={'Single-fuel AP tune':'ap-single','Flex-fuel AP tune':'ap-flex','Standalone single-fuel tune':'standalone-single','Standalone flex-fuel tune':'standalone-flex','Single-fuel AP retune':'ap-single-retune','Flex-fuel AP retune':'ap-flex-retune','Standalone single-fuel retune':'standalone-single-retune','Standalone flex-fuel retune':'standalone-flex-retune','Base map':'base-map'};
 document.querySelectorAll('form[data-workspace-inquiry]').forEach(form=>{
  // Business inquiries are scoped individually; keep their next step on the form.
  if(form.querySelector('[name="business"]')||form.dataset.projectReview==='true')return;
  // These forms already have an adjacent link to their own price comparison.
  const quick=form.closest('.quick-inquiry');
  const compare=location.pathname==='/subaru-wrx-sti-tuning.html'?'#subaru-accessport-options':
    ['/2015-2021-wrx-etuning.html','/ej-wrx-sti-etuning.html','/2022-plus-wrx-etuning.html'].includes(location.pathname)?'#order-options':'';
  if(compare&&quick?.querySelector('a[href="'+compare+'"]')&&document.getElementById(compare.slice(1))){
   const note=document.createElement('p');note.className='form-note purchase-invoice-note';
   const existing=document.createElement('a');existing.href='/existing-order.html';existing.textContent='Existing orders and payments';
   note.append('Have an invoice? Pay through its link to avoid a duplicate order. ',existing);
   form.append(note);
   return;
  }
  const box=document.createElement('aside');box.className='inquiry-purchase-path';box.setAttribute('aria-label','Buy tuning online');
  const title=document.createElement('strong');title.textContent='Ready to buy a listed tune?';
  const copy=document.createElement('p');copy.textContent='Choose your tune and pay online. Use the form for questions or custom work.';
  const link=document.createElement('a');link.className='button';link.href='/shop.html#service-menu';link.textContent='Buy tuning online';
  const invoice=document.createElement('p');invoice.className='purchase-invoice-note';invoice.textContent='Have an invoice? Pay through its link to avoid a duplicate order.';
  box.append(title,copy,link,invoice);
  const field=form.querySelector('[name="tuning_interest"]');
  if(!field){form.append(box);return;}
  const platform=location.pathname==='/shop.html'&&form.id==='tune-intake'?form.querySelector('[name="platform"]'):null;
  // A bare shop form also serves in-page links to #request. Set its order
  // once, independent of the initial hash and campaign parameters.
  function questionFirst(){
   if(!platform)return false;
   const params=new URLSearchParams(location.search);
   // Dedicated review, equipment and finder flows control their own layout.
   if(['finder','setup_review','equipment','hardware_option','standalone_scope','feature','vehicle'].some(key=>params.has(key)))return false;
   if(!params.has('build'))return !params.has('service')&&!params.has('platform');
   // Only the validated project handoff above creates this reference.
   return !!form.elements.build_source && params.getAll('build').length===1 &&
    params.getAll('service').length<=1 && params.getAll('platform').length<=1 &&
    [null,'standalone','standalone-project','cobb'].includes(params.get('service'));
  }
  if(questionFirst())form.append(box);else form.prepend(box);
  const conflict=id=>id?.startsWith('ap-')&&platform?.value&&platform.value!=='COBB Accessport';
  const update=()=>{
   const id=serviceIds[field.value.split(' — ')[0]];
   const direct=id&&!conflict(id);
   box.hidden=form.id==='tune-intake'&&/^Standalone\b/.test(field.value);
   box.style.display=box.hidden?'none':'';
   link.href=direct?'/checkout?service='+id+'#setup':'/shop.html#service-menu';
   link.textContent=direct?'Buy '+field.value:'Buy tuning online';
  };
  field.addEventListener('change',update);
  if(platform){
   platform.addEventListener('change',update);
   // The intake helper can also populate selections without a change event.
   const guard=()=>{if(conflict(new URL(link.href).searchParams.get('service')))update();};
   window.addEventListener('pageshow',guard);
   link.addEventListener('click',guard);
   link.addEventListener('auxclick',guard);
  }
  update();
 });
})();

// Return customers to their existing order instead of creating a duplicate purchase.
(() => {
 document.querySelectorAll('.tbk-services-panel, footer nav[aria-label="Footer navigation"]').forEach(nav=>{
  if(nav.querySelector('a[href="/existing-order.html"]'))return;
  const link=document.createElement('a');link.href='/existing-order.html';link.textContent='Existing orders & payments';nav.append(link);
 });
 const panel=document.querySelector('#ask-keith .ask-panel');
 if(panel&&!panel.querySelector('a[href="/existing-order.html"]')){
  const link=document.createElement('a');link.href='/existing-order.html';link.className='ask-link';link.textContent='My order, files or payment →';panel.querySelector('h2').after(link);
 }
})();

// Keep the verified YouTube channel available beside the other social profiles.
(()=>{const nav=document.querySelector("footer .tbk-social-links");if(!nav||nav.querySelector('a[href="https://www.youtube.com/@TunedByKeith"]'))return;const a=document.createElement("a");a.href="https://www.youtube.com/@TunedByKeith";a.textContent="YouTube ↗";a.target="_blank";a.rel="noopener noreferrer";nav.append(a);})();


(() => {
 const field=document.querySelector('form[data-project-review] [name="tuning_system"]');
 if(!field)return;
 function choose(link){
  const value=link?.dataset.tuningSystem;
  if(value&&Array.from(field.options).some(option=>option.value===value))field.value=value;
 }
 document.querySelectorAll('[data-tuning-system]').forEach(link=>link.addEventListener('click',()=>choose(link)));
 if(location.pathname!=='/honda-tuning.html')return;
 function selectSection(){
  const id=location.hash.slice(1);
  if(!['cobb','flashpro','hondata'].includes(id))return;
  if(id==='hondata'&&['Hondata KPro','Hondata s300'].includes(field.value))return;
  choose(document.getElementById(id)?.querySelector('[data-tuning-system]'));
 }
 selectSection();
 window.addEventListener('hashchange',selectSection);
})();

// One platform directory for legacy headers; static headers also contain these crawlable links.
(()=>{const menu="<a href=\"/shop.html\">All services &amp; pricing</a><a href=\"/existing-order.html\">Existing orders &amp; payments</a><details class=\"tbk-honda-menu tbk-platform-menu\"><summary>Subaru &amp; Toyota / Scion</summary><a href=\"/subaru-wrx-sti-tuning.html\">Subaru tuning overview</a><a href=\"/ej-wrx-sti-etuning.html\">EJ WRX &amp; STI</a><a href=\"/2015-2021-wrx-etuning.html\">2015\u20132021 WRX \u00b7 FA20</a><a href=\"/2022-plus-wrx-etuning.html\">2022+ WRX \u00b7 FA24</a><a href=\"/ecutek-brz-tuning.html\">BRZ, FR-S, 86 &amp; GR86 \u00b7 EcuTek</a><a href=\"/cobb-custom-tuning.html#make-toyota\">Toyota trucks &amp; SUVs \u00b7 COBB</a></details><details class=\"tbk-honda-menu tbk-platform-menu\"><summary>Nissan</summary><a href=\"/nissan-gtr-tuning.html\">R35 GT-R \u00b7 COBB</a><a href=\"/skyline-haltech-tuning.html\">Skyline \u00b7 Haltech</a></details><a href=\"/volkswagen-tuning.html\">Volkswagen \u00b7 Golf, GTI, GLI &amp; Golf R</a><a href=\"/audi-tuning.html\">Audi \u00b7 supported COBB models</a><a href=\"/ford-tuning.html\">Ford \u00b7 Focus, Fiesta &amp; Raptor</a><a href=\"/porsche-tuning.html\">Porsche \u00b7 modern &amp; vintage</a><details class=\"tbk-honda-menu tbk-platform-menu\"><summary>Honda &amp; Acura</summary><a href=\"/honda-tuning.html\">Honda &amp; Acura overview</a><a href=\"/honda-tuning.html#cobb\">COBB Accessport</a><a href=\"/honda-tuning.html#flashpro\">Hondata FlashPro</a><a href=\"/honda-tuning.html#hondata\">Hondata KPro &amp; s300</a></details><details class=\"tbk-honda-menu tbk-platform-menu\"><summary>BMW, Mazda &amp; Mitsubishi</summary><a href=\"/cobb-custom-tuning.html#make-bmw\">BMW \u00b7 supported COBB models</a><a href=\"/cobb-custom-tuning.html#make-mazda\">Mazda \u00b7 Mazdaspeed3 &amp; 6</a><a href=\"/cobb-custom-tuning.html#make-mitsubishi\">Mitsubishi \u00b7 Evo X</a></details><details class=\"tbk-honda-menu tbk-platform-menu\"><summary>Standalone ECU tuning</summary><a href=\"/standalone-ecu-tuning.html\">All standalone projects</a><a href=\"/haltech-tuning.html\">Haltech</a><a href=\"/link-ecu-tuning.html\">Link ECU</a><a href=\"/motec-tuning.html\">MoTeC</a><a href=\"/emtron-tuning.html\">Emtron</a><a href=\"/knowledge/maxxecu.html\">MaxxECU</a></details><a href=\"/cobb-custom-tuning.html\">COBB tuning overview</a><a href=\"/dyno-tuning/\">Dyno &amp; travel tuning</a>";document.querySelectorAll(".tbk-services-panel").forEach(panel=>{panel.innerHTML=menu;});})();

// Keep downloads reachable from shared customer footers, including older pages.
(()=>{const nav=document.querySelector('footer nav[aria-label="Footer navigation"]');if(!nav)return;const exists=[...nav.querySelectorAll('a[href]')].some(a=>{const url=new URL(a.getAttribute('href'),location.href);return url.pathname.replace(/\/index\.html$/,'/').replace(/\/$/,'')==='/downloads';});if(exists)return;const a=document.createElement('a');a.href='https://www.tunedbykeith.com/downloads/';a.textContent='Downloads';const phone=nav.querySelector('a[href="tel:+17143674201"]');if(phone)phone.after(a);else nav.prepend(a);})();

// Leave the static fallback intact and show each shared footer destination once.
(() => {
  const main = document.querySelector('body.tbk-brand > footer > div > nav.journey-footer-primary[aria-label="Footer navigation"]');
  const more = main?.nextElementSibling;
  if (!more?.matches('details.journey-footer-more')) return;
  const resources = more.querySelector(':scope > nav[aria-label="More resources and policies"]');
  if (!resources) return;
  const links = [...main.querySelectorAll(':scope > a[href]')];
  for (const extra of resources.querySelectorAll(':scope > a[href]')) {
    if (!extra.matches('[href="/existing-order.html"],[href="/privacy.html"],[href="/terms.html"],[data-google-review="true"]')) continue;
    if (extra === document.activeElement || extra.matches('[id],[download],[role],[aria-controls],.brand')) continue;
    const twin = links.find(a => a.href === extra.href && a.target === extra.target &&
      !a.matches('[download],[role],[aria-controls],.brand') && !a.closest('[hidden],[inert],[aria-hidden="true"]'));
    if (twin) extra.remove();
  }
})();
