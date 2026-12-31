// Optional Google Analytics. No Google tag loads until the visitor opts in.

(() => {

  if (!['www.tunedbykeith.com', 'tunedbykeith.com'].includes(location.hostname)) return;

  const id = 'G-NTVQD1HRNV';

  const adsId = 'AW-18533496599';

  const inquiryConversion = adsId + '/mp7TCMiNoKcdEJfuuoVF';

  let adsStarted = false;

  function startAds() {

    if (adsStarted || choice !== 'yes' || adsChoice !== 'yes' || privacySignal || internalVisit) return;

    tag('config', adsId, {...page(), send_page_view:false, allow_ad_personalization_signals:false});

    adsStarted = true;

  }

  const key = 'tbk-analytics-choice';

  const replayKey = 'tbk-replay-choice-v1';

  let replayChoice = '';

  try { replayChoice = localStorage.getItem(replayKey) || ''; } catch {}

  const adsKey = 'tbk-ad-measurement-choice';

  let adsChoice = '';

  try { adsChoice = localStorage.getItem(adsKey) || ''; } catch {}

  const openAIConsentKey = 'tbk-openai-ad-measurement-v1';

  const openAIReturnKey = 'tbk-openai-subaru-return';

  const openAIClickKey = 'tbk-openai-click-v1';

  // Tab-scoped and deliberately limited to the existing one-hour inquiry window.

  const openAIClickLifetime = 60 * 60 * 1000;

  const subaruPath = '/subaru-wrx-sti-tuning.html';

  const inquiryReturnPath = '/inquiry-received.html';

  const receiptParameter = 'subaru_inquiry_receipt';

  const clickReferenceFormat = /^[A-Za-z0-9._~=-]{1,2048}$/;



  function openAIMeasurementAllowed() {

    try {

      return !internalVisit && !privacySignal && !qaCampaign &&

        testQuery.get('tbk_test') !== '1' && testQuery.get('tbk_owner') !== '1' &&

        navigator.globalPrivacyControl !== true && navigator.doNotTrack !== '1' &&

        sessionStorage.getItem(testKey) !== '1' && localStorage.getItem(ownerKey) !== '1' &&

        localStorage.getItem(key) === 'yes' && localStorage.getItem(adsKey) === 'yes' &&

        localStorage.getItem(openAIConsentKey) === 'yes';

    } catch { return false; }

  }



  function clearOpenAIMeasurement() {

    try {

      sessionStorage.removeItem(openAIClickKey);

      sessionStorage.removeItem(openAIReturnKey);

    } catch {}

  }



  function savedOpenAIClick() {

    if (!openAIMeasurementAllowed()) { clearOpenAIMeasurement(); return ''; }

    try {

      const saved = JSON.parse(sessionStorage.getItem(openAIClickKey) || 'null');

      const age = Date.now() - saved?.time;

      if (!saved || !clickReferenceFormat.test(saved.click || '') ||

          !Number.isFinite(age) || age < 0 || age > openAIClickLifetime) {

        sessionStorage.removeItem(openAIClickKey);

        return '';

      }

      return saved.click;

    } catch { return ''; }

  }



  // A history entry is not a new ad click. Keep the latest eligible session labels.
  let historyVisit = globalThis.performance?.getEntriesByType?.('navigation')?.[0]?.type === 'back_forward';
  globalThis.addEventListener?.('pageshow', e => { if (e?.persisted) historyVisit = true; });

  function captureOpenAIClick() {

    if (!openAIMeasurementAllowed()) { clearOpenAIMeasurement(); return; }

    if (historyVisit) { savedOpenAIClick(); return; }

    const query = new URLSearchParams(location.search);

    // Match attribution() on what constitutes a new campaign. An ordinary
    // internal link or confirmation URL must preserve an eligible reference.
    const labels = ['utm_source','utm_medium','utm_campaign','utm_content'];
    const hasLabels = labels.some(k => query.has(k));
    const hasGoogleClick = ['gclid','gbraid','wbraid'].some(k => query.has(k));
    if (!query.has('oppref') && !hasLabels && !hasGoogleClick) {
      savedOpenAIClick();
      return;
    }
    // A lone reference is valid. Never choose between duplicate values or
    // attach a previous click to another campaign's incomplete tags.
    const taggedChannel = query.has('utm_source') || query.has('utm_medium');
    if (hasGoogleClick || query.getAll('oppref').length !== 1 ||
        labels.some(k => query.getAll(k).length > 1) ||
        (taggedChannel && (query.get('utm_source') !== 'chatgpt' || query.get('utm_medium') !== 'paid'))) {
      clearOpenAIMeasurement();
      return;
    }

    const click = query.get('oppref') || '';

    if (!clickReferenceFormat.test(click)) { clearOpenAIMeasurement(); return; }

    try {

      const saved = JSON.parse(sessionStorage.getItem(openAIClickKey) || 'null');

      // Revisiting the landing URL must not extend the original expiry.

      if (saved?.click === click) { savedOpenAIClick(); return; }

      sessionStorage.setItem(openAIClickKey, JSON.stringify({click, time:Date.now()}));

    } catch {}

  }



  function recordSavedSubaruLead(event) {
    const paths=[subaruPath,'/2022-plus-wrx-etuning.html','/2015-2021-wrx-etuning.html','/ej-wrx-sti-etuning.html'];
    const {inquiryId,formId,subaruSetup}=event.detail||{};
    const subaruForm=paths.includes(location.pathname) && formId==='inquiry-form';
    const sharedForm=(location.pathname==='/shop.html' && formId==='tune-intake') ||
      (['/','/index.html'].includes(location.pathname) && formId==='inquiry-form');
    if(event.detail?.openAIAtSave===false || !inquiryId || !(subaruForm || (sharedForm && subaruSetup===true)))return;
    try {
      const click=savedOpenAIClick();
      if(!click)return;
      const {time}=JSON.parse(sessionStorage.getItem(openAIClickKey));
      // Saving near expiry does not start a second hour of click retention.
      sessionStorage.setItem(openAIReturnKey,JSON.stringify({eventId:inquiryId,click,time,workspace_saved:true}));
      event.detail.subaruLeadReceipt=true;
    } catch {}
  }
  window.addEventListener('tuning_inquiry_saved',recordSavedSubaruLead);

  function reportSubaruLead() {

    if (location.pathname !== inquiryReturnPath) return;

    const receipt = testQuery.get(receiptParameter);

    if (!receipt) return;

    try {

      const pending = JSON.parse(sessionStorage.getItem(openAIReturnKey) || 'null');

      if (!pending || pending.workspace_saved !== true || pending.eventId !== receipt) return;

      sessionStorage.removeItem(openAIReturnKey);

      const age = Date.now() - pending.time;

      if (!openAIMeasurementAllowed() || !Number.isFinite(age) || age < 0 || age > 3600000) return;

      if (document.referrer && !document.referrer.startsWith(location.origin + '/')) return;

      if (!clickReferenceFormat.test(pending.click || '') || pending.click!==savedOpenAIClick()) return;

      const eventUrl = new URL('https://bzr.openai.com/v1/sdk/events');

      eventUrl.search = new URLSearchParams({

        pid:'6rrY2Phe9muYxo3uN8TTAH', event:'lead_created', event_id:pending.eventId,

        oppref:pending.click, 'data[type]':'customer_action'

      });

      const pixel = new Image(1, 1);

      pixel.alt = '';

      pixel.hidden = true;

      pixel.referrerPolicy = 'no-referrer';

      pixel.src = eventUrl.href;

      document.body.append(pixel);

    } catch {}

  }



  const pendingKey = 'tbk-inquiry-pending';

  const purchaseConsentKey='tbk-purchase-measurement-v1',purchaseAdsConsentKey='tbk-purchase-ad-consent-v1',purchaseTokensKey='tbk-purchase-context-tokens';

  const purchaseEndpoint='https://tbk-store-production.keith-787.workers.dev/api/analytics-context';

  // Explicit QA sessions use separate event names and mark form submissions.

  const testKey = 'tbk-measurement-test';

  const testQuery = new URLSearchParams(location.search);

  const testOption = testQuery.get('tbk_test');

  const qaCampaign = testQuery.get('utm_source') === 'qa' && testQuery.get('utm_medium') === 'test';

  let isTest = testOption === '1';

  try {

    if (testOption === '1' || qaCampaign) sessionStorage.setItem(testKey, '1');

    if (testOption === '0' && !qaCampaign) sessionStorage.removeItem(testKey);

    isTest = sessionStorage.getItem(testKey) === '1';

  } catch {}

  // Explicit per-browser owner exclusion survives new tabs and sessions.

  const ownerKey = 'tbk-owner-exclude-v1';

  const ownerOption = new URLSearchParams(location.search).get('tbk_owner');

  let isOwner = ownerOption === '1';

  try {

    if (ownerOption === '1') localStorage.setItem(ownerKey, '1');

    if (ownerOption === '0') localStorage.removeItem(ownerKey);

    isOwner = localStorage.getItem(ownerKey) === '1';

  } catch {}

  const internalVisit = isTest || isOwner;

  if (internalVisit) window['ga-disable-' + id] = true;

  let choice = '';

  try { choice = localStorage.getItem(key) || ''; } catch {}

  const privacySignal = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';

  if (privacySignal) { choice = 'no'; adsChoice = 'no'; replayChoice = 'no'; }



  // Replay is a separate opt-in. Never load it on checkout, admin, unknown or QA URLs.

  const replayPages = new Set(['/', '/index.html', '/porsche-tuning.html', '/subaru-wrx-sti-tuning.html',

    '/2022-plus-wrx-etuning.html', '/2015-2021-wrx-etuning.html', '/ej-wrx-sti-etuning.html',

    '/porsche-911-turbo-s-cobb-results.html', '/porsche-964-kinsler-engine-tuning.html',

    '/lucas-2018-sti-emtron.html', '/2024-wrx-cinderelli-e70.html',

    '/keith-2015-sti.html', '/2019-sti-bcp-turbo-93-octane.html',

    '/build-examples.html', '/about-keith-fields.html', '/media.html', '/dyno-tuning/']);

  function replaySafe() {

    if (internalVisit || privacySignal || !replayPages.has(location.pathname)) return false;

    const url = new URL(location.href);

    if (url.hash && !['#main','#see-the-work','#inquiry-form','#dyno-results','#request'].includes(url.hash)) return false;

    for (const [name, value] of url.searchParams) {

      if (!['utm_source','utm_medium','utm_campaign','utm_content','build'].includes(name) ||

          !/^[a-zA-Z0-9_.-]{1,100}$/.test(value)) return false;

    }

    try {

      const from = new URL(document.referrer);

      if (from.search || from.hash) return false;

      if (from.origin === location.origin && !replayPages.has(from.pathname)) return false;

    } catch {}

    return true;

  }

  let replayStarted = false, replayStopped = false;

  function stopReplay() {

    if (!replayStarted || replayStopped) return;

    window.clarity('consentv2', {ad_Storage:'denied', analytics_Storage:'denied'});

    window.clarity('stop');

    replayStopped = true;

    for (const cookie of document.cookie.split(';')) {

      const name = cookie.split('=')[0].trim();

      if (!['_clck','_clsk'].includes(name)) continue;

      for (const domain of ['', '; domain=' + location.hostname, '; domain=.tunedbykeith.com']) {

        document.cookie = name + '=; Max-Age=0; path=/' + domain + '; SameSite=Lax; Secure';

      }

    }

  }

  function startReplay() {

    if (replayStarted || replayStopped || choice !== 'yes' || replayChoice !== 'yes' || !replaySafe()) return;

    document.body.setAttribute('data-clarity-mask', 'true');

    window.clarity = window.clarity || function(){ (window.clarity.q = window.clarity.q || []).push(arguments); };

    window.clarity('consentv2', {ad_Storage:'denied', analytics_Storage:'granted'});

    const script = document.createElement('script');

    script.async = true;

    script.src = 'https://www.clarity.ms/tag/z407ezspwl';

    replayStarted = true;

    document.head.append(script);

  }

  window.addEventListener('hashchange', () => { if (!replaySafe()) stopReplay(); });

  window.addEventListener('popstate', () => { if (!replaySafe()) stopReplay(); });

  window.addEventListener('storage', e => {

    if ([key, replayKey].includes(e.key) && e.newValue !== 'yes') stopReplay();

  });



  let started = false;

  window.dataLayer = window.dataLayer || [];

  function tag() { window.dataLayer.push(arguments); }

  let referrer = '';

  try { referrer = new URL(document.referrer).origin + '/'; } catch {}

  // FormSubmit is a workflow return, not a new acquisition source.

  const formReturn = referrer === 'https://formsubmit.co/' || referrer === 'https://www.formsubmit.co/';

  // Keep deliberate campaign labels while excluding arbitrary query strings.

  const campaign = {};

  const query = new URLSearchParams(location.search);

  for (const [param, field] of Object.entries({utm_source:'campaign_source', utm_medium:'campaign_medium', utm_campaign:'campaign_name', utm_content:'campaign_content'})) {

    const value = historyVisit ? '' : query.get(param) || '';

    if (/^[a-zA-Z0-9_.-]{1,100}$/.test(value)) campaign[field] = value;

  }

  // Only an explicit ad-measurement opt-in permits click identifiers. Never forward arbitrary queries.

  function measuredLocation() {

    const url = new URL(location.origin + location.pathname);

    if (!historyVisit && choice === 'yes' && adsChoice === 'yes' && !privacySignal && !isTest) {

      for (const name of ['gclid', 'gbraid', 'wbraid']) {

        const value = query.get(name) || '';

        if (/^[A-Za-z0-9_-]{1,256}$/.test(value)) url.searchParams.set(name, value);

      }

    }

    return url.href;

  }

  function consentState() {

    const analytics = choice === 'yes' && !privacySignal;

    const ads = analytics && adsChoice === 'yes' && !isTest;

    return {analytics_storage:analytics?'granted':'denied', ad_storage:ads?'granted':'denied',

      ad_user_data:ads?'granted':'denied', ad_personalization:'denied'};

  }

  tag('consent', 'default', {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});

  const page = () => ({page_location: measuredLocation(), page_referrer: referrer, page_title: document.title, ...(formReturn ? {ignore_referrer:true} : {})});

  const inquiryPages = new Set(['/audi-tuning.html','/honda-tuning.html','/nissan-gtr-tuning.html','/volkswagen-tuning.html','/business-support.html','/ej-wrx-sti-etuning.html', '/2015-2021-wrx-etuning.html', '/2022-plus-wrx-etuning.html', '/porsche-tuning.html', '/subaru-wrx-sti-tuning.html', '/shop.html', '/', '/index.html', '/dyno-tuning/']);

  // Public project references only. A video and its build story share one ID.
  const projects = [
    ['juan-sti','subaru','/juan-2013-sti-haltech-build.html'],
    ['brett-sti','subaru','/brett-2020-sti-haltech-nexus-s3.html'],
    ['thomas-sti','subaru','/thomas-2004-sti-haltech-build.html'],
    ['thomas-2021-sti','subaru','/thomas-2021-sti-cobb-build.html'],
    ['corey-sti','subaru','/corey-2005-sti-haltech-build.html'],
    ['david-link-sti','subaru','/david-2004-sti-link-build.html','/david-sti-dyno-video.html'],
    ['chris-2020-sti','subaru','/chris-2020-sti-flex-fuel.html'],
    ['chris-2016-wrx','subaru','/chris-2016-wrx-fa20-build.html'],
    ['james-wrx','subaru','/james-2024-wrx-build.html'],
    ['lucas-sti','subaru','/lucas-2018-sti-emtron.html','/lucas-sti-dyno-video.html'],
    ['cinderelli-wrx','subaru','/2024-wrx-cinderelli-e70.html'],
    ['keith-sti','subaru','/keith-2015-sti.html'],
    ['2019-sti','subaru','/2019-sti-bcp-turbo-93-octane.html'],
    ['link-wrx','subaru','/2004-wrx-link-autocross.html'],
    ['armando-wrx','subaru','/armando-2015-wrx-motec-build.html','/armando-wrx-dyno-video.html'],
    ['krispy-lgt','subaru','/krispy-2005-legacy-gt-haltech.html'],
    ['mary-legacy-specb','subaru','/mary-2009-legacy-specb-build.html'],
    ['thomas-gr86','toyota','/thomas-2024-gr86-hks-turbo.html'],
    ['rocket-bunny-frs','scion','/rocket-bunny-frs.html'],
    ['mary-q60','infiniti','/mary-2018-infiniti-q60-red-sport.html'],
    ['jaycee-focus-rs','ford','/jaycee-2017-focus-rs-build.html'],
    ['911-cobb','porsche','/porsche-911-turbo-s-cobb-results.html'],
    ['964-kinsler','porsche','/porsche-964-kinsler-engine-tuning.html'],
    ['macan-cobb','porsche']
  ];
  const buildVehicles = new Map();
  const pageBuilds = new Map();
  for (const [id,make,...paths] of projects) {
    buildVehicles.set(id,make);
    for (const path of paths) pageBuilds.set(path,id);
  }
  const builds = new Set(buildVehicles.keys());
  const sourceBuild = builds.has(query.get('build')) && query.getAll('build').length === 1 ? query.get('build') : '';
  const context = {inquiry_page:location.pathname, ...(sourceBuild ? {build_source:sourceBuild} : {})};
  const attributionKey='tbk-campaign-attribution';
  // General pages such as existing-order must never imply a make.
  const vehicleForPage = new Map([
    ['/audi-tuning.html','audi'], ['/honda-tuning.html','honda'],
    ['/nissan-gtr-tuning.html','nissan'], ['/skyline-haltech-tuning.html','nissan'],
    ['/volkswagen-tuning.html','volkswagen'], ['/ford-tuning.html','ford'],
    ['/porsche-tuning.html','porsche'], ['/subaru-wrx-sti-tuning.html','subaru'],
    ['/ej-wrx-sti-etuning.html','subaru'], ['/2015-2021-wrx-etuning.html','subaru'],
    ['/2022-plus-wrx-etuning.html','subaru'], ['/atlas-wrx-tuning.html','subaru'],
    ['/subaru-flex-fuel-startup-strategy.html','subaru'], ['/choosing-a-subaru-etuner.html','subaru'],
    ['/hks-supercharged-brz.html','subaru']
  ]);
  const knownVehicles = new Set([...vehicleForPage.values(),...buildVehicles.values()]);

  function analyticsAllowedNow(){
    try {
      return choice==='yes' && !privacySignal && !internalVisit && navigator.globalPrivacyControl!==true &&
        navigator.doNotTrack!=='1' && localStorage.getItem(key)==='yes' &&
        localStorage.getItem(ownerKey)!=='1' && sessionStorage.getItem(testKey)!=='1';
    } catch { return false; }
  }

  function attribution(){
    if(!analyticsAllowedNow()){
      try{sessionStorage.removeItem(attributionKey);}catch{}
      return {};
    }
    let saved={};
    try {
      const old=JSON.parse(sessionStorage.getItem(attributionKey)||'{}');
      for(const k of ['source','medium','campaign','content','vehicle','build']){
        if(typeof old?.[k]==='string' && /^[a-zA-Z0-9_.-]{1,100}$/.test(old[k]))saved[k]=old[k];
      }
    } catch {}
    // A fresh campaign replaces the previous one, even without a creative.
    if (!historyVisit && ['utm_source','utm_medium','utm_campaign','utm_content','gclid','gbraid','wbraid','oppref'].some(k=>query.has(k))) saved={};
    if (!knownVehicles.has(saved.vehicle)) delete saved.vehicle;
    if (!builds.has(saved.build)) delete saved.build;
    const build = sourceBuild || pageBuilds.get(location.pathname);
    const vehicle = buildVehicles.get(build) || vehicleForPage.get(location.pathname) ||
      buildVehicles.get(saved.build) || saved.vehicle;
    if (saved.build && buildVehicles.get(saved.build) !== vehicle) delete saved.build;
    const a = {...saved};
    if (vehicle) a.vehicle = vehicle;
    if (build) a.build = build;
    if (!historyVisit) {
      for(const [k,v]of Object.entries(campaign))a[{campaign_source:'source',campaign_medium:'medium',campaign_name:'campaign',campaign_content:'content'}[k]]=v;
    }
    if(a.source==='chatgpt' && a.medium==='paid' && !openAIMeasurementAllowed()){
      for(const k of ['source','medium','campaign','content'])delete a[k];
    }
    try{sessionStorage.setItem(attributionKey,JSON.stringify(a))}catch{}
    return a;
  }

  // Only approved public labels accompany the existing anonymous context.
  // No ad click reference, customer fields or extra tracking request.
  function contextEndpoint(adMeasurement){
    if(!adMeasurement || !openAIMeasurementAllowed())return purchaseEndpoint;
    const a=attribution();
    if(a.source!=='chatgpt'||a.medium!=='paid')return purchaseEndpoint;
    const current=a.campaign==='tbk_subaru_setup_review'&&['fa20_experience','ej_flex_fuel'].includes(a.content);
    const earlier=['tbk_remote_etuning','tbk_vb_wrx_100_test'].includes(a.campaign)&&!a.content;
    if(!current&&!earlier)return purchaseEndpoint;
    const target=new URL(purchaseEndpoint);
    for(const k of ['source','medium','campaign','content'])if(a[k])target.searchParams.set('utm_'+k,a[k]);
    return target.href;
  }

  function funnelContext(){const a=attribution();return {...(a.vehicle?{vehicle_group:a.vehicle}:{}),...(a.build?{build_source:a.build}:{}),...(a.campaign?{promotion_campaign:a.campaign}:{})};}



  function event(name, params = {}) {

    if (started && analyticsAllowedNow()) tag('event', isTest ? 'test_' + name : name, {...page(), ...funnelContext(), ...params});

  }

  function needsMeasurementChoice() {

    if (choice !== 'yes') return !choice;

    if (internalVisit || privacySignal) return false;

    // An older analytics choice does not grant the newer purchase measurement permission.

    try { return localStorage.getItem(purchaseConsentKey) === null || (adsChoice === 'yes' && localStorage.getItem(purchaseAdsConsentKey) === null); } catch { return false; }

  }

  function purchaseGranted() {

    try{return choice==='yes'&&started&&!internalVisit&&!privacySignal&&navigator.globalPrivacyControl!==true&&navigator.doNotTrack!=='1'&&localStorage.getItem(key)==='yes'&&localStorage.getItem(purchaseConsentKey)==='yes'&&localStorage.getItem(ownerKey)!=='1'&&sessionStorage.getItem(testKey)!=='1';}catch{return false;}

  }

  function savedPurchaseTokens(){try{const a=JSON.parse(sessionStorage.getItem(purchaseTokensKey)||'[]');return Array.isArray(a)?a.filter(t=>/^[a-f0-9]{64}$/.test(t)).slice(-16):[];}catch{return [];}}

  function measurementDeadline(ms){
    if(typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function')return AbortSignal.timeout(ms);
    const controller=new AbortController();
    setTimeout(()=>controller.abort(),ms);
    return controller.signal;
  }

  async function revokePurchaseContexts(){

    const tokens=savedPurchaseTokens();const revoked=new Set();

    await Promise.all(tokens.map(async token=>{try{const r=await fetch(purchaseEndpoint,{method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'revoke',token}),signal:measurementDeadline(1500)});if(r.ok)revoked.add(token);}catch{}}));

    try{sessionStorage.setItem(purchaseTokensKey,JSON.stringify(savedPurchaseTokens().filter(token=>!revoked.has(token))));}catch{}

  }

  function purchaseAdsGranted(){
    try{return purchaseGranted()&&adsChoice==='yes'&&localStorage.getItem(adsKey)==='yes'&&localStorage.getItem(purchaseAdsConsentKey)==='yes';}catch{return false;}
  }

  async function restrictPurchaseAds(tokens=savedPurchaseTokens()){
    const results=await Promise.all(tokens.map(async token=>{try{const r=await fetch(purchaseEndpoint,{method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'restrict_ads',token}),signal:measurementDeadline(1500)});return r.ok;}catch{return false;}}));
    return results.every(Boolean);
  }

  async function purchaseContext(outcome={}){

    if(!purchaseGranted())return null;
    // Keep the original 700 ms tag limit and 1600 ms combined budget. A fast
    // ID lookup leaves more time for the cross-origin preflight and POST.
    const deadline=performance.now()+1600;
    outcome.status='ids_unavailable';

    const get=name=>new Promise(resolve=>{let done=false;const finish=value=>{if(!done){done=true;resolve(value);}};setTimeout(()=>finish(null),700);tag('get',id,name,finish);});

    const [client_id,session_id]=await Promise.all([get('client_id'),get('session_id')]);

    if(!purchaseGranted()||!/^\d{1,20}\.\d{1,20}$/.test(String(client_id||''))||!/^\d{1,16}$/.test(String(session_id||'')))return null;

    try{

      const ad_measurement=purchaseAdsGranted();
      const remaining=Math.floor(deadline-performance.now());
      if(remaining<1){outcome.status='timeout';return null;}
      outcome.status='unavailable';
      const r=await fetch(contextEndpoint(ad_measurement),{method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify({analytics:true,ad_measurement,ad_measurement_version:ad_measurement?'purchase-ads-v1':undefined,version:'purchase-v1',client_id:String(client_id),session_id:String(session_id),is_test:false,is_owner:false,privacy_signal:false}),signal:measurementDeadline(remaining)});
      if(!r.ok){outcome.status='rejected';return null;}
      const data=await r.json();if(!/^[a-f0-9]{64}$/.test(data.token||''))return null;

      try{sessionStorage.setItem(purchaseTokensKey,JSON.stringify([...savedPurchaseTokens(),data.token].slice(-16)));}catch{}

      if(!purchaseGranted()){void revokePurchaseContexts();return null;}
      if(ad_measurement&&!purchaseAdsGranted()){
        if(!await restrictPurchaseAds([data.token]))return null;
        if(!purchaseGranted()){void revokePurchaseContexts();return null;}
      }
      return data.token;

    }catch(error){
      if(error?.name==='TimeoutError'||error?.name==='AbortError')outcome.status='timeout';
      return null;
    }

  }

  // Google qualified-lead reporting follows its own consent. Declining
  // OpenAI ad measurement must not disable an independently allowed channel.
  function leadMeasurementAllowed() {
    try { return purchaseGranted() && adsChoice === 'yes' && localStorage.getItem(adsKey) === 'yes'; } catch { return false; }
  }
  window.addEventListener('tuning_inquiry_prepare', event => {
    if (!event.detail || !leadMeasurementAllowed()) return;
    event.detail.measurement = purchaseContext().then(token => leadMeasurementAllowed() ? token : null);
  });

  function confirmation() {

    if (location.pathname !== '/inquiry-received.html' || choice !== 'yes') return;

    let pending;

    try { pending = JSON.parse(sessionStorage.getItem(pendingKey) || 'null'); } catch { return; }

    const receipt = new URLSearchParams(location.search).get('inquiry_receipt');

    const sameSiteSave = pending?.workspace_saved === true && (!referrer || referrer.startsWith(location.origin + '/'));
    if (!sameSiteSave || !receipt || pending?.receipt !== receipt || internalVisit || privacySignal) return;

    const time = pending?.time;

    if (!Number.isFinite(time) || time <= 0 || Date.now() - time > 60 * 60 * 1000 || time > Date.now()) return;

    try { sessionStorage.removeItem(pendingKey); } catch { return; }

    // A receipt proves save success, independently of permission to report it.
    if (pending.analyticsAtSave !== true) return;
    if (pending.adsAtSave === true && adsStarted && adsChoice === 'yes' && !privacySignal && !internalVisit) {

      tag('event', 'conversion', {...page(), send_to:inquiryConversion, value:1.0, currency:'USD', transaction_id:receipt});

    }

    // A return from the form workflow, not proof of email delivery or a paid order.

    event('inquiry_confirmation', {form_name: 'website_inquiry', ...(inquiryPages.has(pending.inquiry_page) ? {inquiry_page:pending.inquiry_page} : {}), ...(builds.has(pending.build_source) ? {build_source:pending.build_source} : {})});

  }

  function start() {

    if (choice !== 'yes' || privacySignal || internalVisit) return;

    startReplay();

    tag('consent', 'update', consentState());

    if (started) { startAds(); window['ga-disable-' + id] = false; tag('config', id, {...page(), ...(historyVisit ? {} : campaign), send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false}); return; }

    started = true;

    window['ga-disable-' + id] = false;

    tag('js', new Date());

    tag('config', id, {...page(), ...campaign, send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false});

    const script = document.createElement('script');

    script.async = true;

    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;

    document.head.append(script);

    startAds();

    event('page_view');

    if (analyticsAllowedNow()) confirmation();

  }

  function removeCookies(adsOnly = false) {

    for (const cookie of document.cookie.split(';')) {

      const name = cookie.split('=')[0].trim();

      if (!(adsOnly ? /^_gcl_/.test(name) : /^(_ga(?:_|$)|_gcl_)/.test(name))) continue;

      for (const domain of ['', '; domain=' + location.hostname, '; domain=.tunedbykeith.com']) {

        document.cookie = name + '=; Max-Age=0; path=/' + domain + '; SameSite=Lax; Secure';

      }

    }

  }

  const style = document.createElement('style');

  style.textContent = '#tbk-analytics-choice{position:fixed;bottom:0;left:0;right:0;z-index:999;background:#fff;color:#111720;border-top:1px solid #66717c;padding:10px max(16px,env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));box-shadow:0 -2px 12px #0001;max-height:70dvh;overflow:hidden;box-sizing:border-box;font:13px/1.4 sans-serif;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:auto auto minmax(0,1fr);gap:8px}#tbk-analytics-choice[hidden]{display:none}html:has(#tbk-analytics-choice:not([hidden])){scroll-padding-bottom:calc(var(--tbk-consent-height,190px) + 20px)}#tbk-analytics-choice p{margin:0;color:#111720}#tbk-analytics-choice .tbk-consent-intro,#tbk-analytics-choice details{grid-column:1/-1}#tbk-analytics-choice .tbk-consent-intro{grid-row:1}#tbk-analytics-choice details{grid-row:3;min-height:0;overflow:auto;overscroll-behavior:contain;font-size:12px}#tbk-analytics-choice summary{cursor:pointer;width:fit-content;text-decoration:underline;padding:4px 0}#tbk-analytics-choice details p{margin:8px 0}#tbk-analytics-choice a{color:#873216}#tbk-analytics-choice button{grid-row:2;font:inherit;padding:8px 6px;min-height:44px;border:1px solid #66717c;border-radius:5px;background:#fff;color:#111720;cursor:pointer;line-height:1.25;white-space:normal}#tbk-analytics-choice button:focus-visible,#tbk-analytics-choice summary:focus-visible{outline:3px solid #236ac2;outline-offset:2px}.tbk-analytics-settings{font:inherit;background:none;border:0;padding:0;color:inherit;text-decoration:underline;cursor:pointer}body:has(#tbk-analytics-choice:not([hidden])){padding-bottom:calc(var(--tbk-consent-height,190px) + 20px)}@media(min-width:760px){#tbk-analytics-choice{grid-template-columns:minmax(180px,1fr) repeat(3,minmax(145px,180px));grid-template-rows:auto minmax(0,1fr);align-items:center;padding-left:max(24px,calc((100vw - 1200px)/2));padding-right:max(24px,calc((100vw - 1200px)/2))}#tbk-analytics-choice .tbk-consent-intro{grid-column:1;grid-row:1}#tbk-analytics-choice details{grid-column:1/-1;grid-row:2}#tbk-analytics-choice button{grid-row:1}body:has(#tbk-analytics-choice:not([hidden])){padding-bottom:calc(var(--tbk-consent-height,125px) + 20px)}}@media(min-width:1101px){body:has(#tbk-analytics-choice:not([hidden])) #ask-keith{bottom:calc(var(--tbk-consent-height,125px) + 20px)}body:has(#tbk-analytics-choice:not([hidden])) #ask-keith .ask-panel{max-height:calc(100dvh - var(--tbk-consent-height,125px) - 110px)}}@media(min-width:1101px) and (max-height:500px){body:has(#tbk-analytics-choice:not([hidden])) #ask-keith .ask-panel{position:fixed;top:16px;right:20px;bottom:auto;max-height:calc(100dvh - var(--tbk-consent-height,125px) - 32px)}}';

  document.head.append(style);

  const panel = document.createElement('section');

  panel.id = 'tbk-analytics-choice';

  panel.setAttribute('aria-label','Optional website measurement');

  panel.hidden = !needsMeasurementChoice();

  panel.innerHTML = '<p class="tbk-consent-intro"><strong>Optional measurement</strong><br>Choose optional analytics. Ad measurement can also connect confirmed purchases to ad visits.</p><button type="button" data-choice="yes">Analytics only</button><button type="button" data-choice="ads">Analytics + ad measurement</button><button type="button" data-choice="no">No thanks</button><details><summary>Details and optional session replay</summary><p>Analytics measures visits, contact actions and confirmed purchases. With ad measurement enabled, an anonymous reference can link a saved inquiry to a manually reviewed qualified lead for up to seven days. Spam is never qualified automatically. Purchase reporting uses the service, amount and an anonymous transaction reference; private order pages stay untagged. Optional ad measurement uses Google click identifiers and cookies. For ChatGPT ad visits, it sends OpenAI the ad click reference and a completed Subaru inquiry event. Purchase ad reporting requires a fresh choice here; older permissions do not enable it. No message contents are sent; personalized ads stay off. <a href="/privacy.html">Privacy details</a></p></details>';

  if (choice === 'yes' && !panel.hidden) panel.querySelector('.tbk-consent-intro').append(' Please review the updated choice: purchase ad reporting stays off unless you choose Analytics + ad measurement again.');

  const replayLabel = document.createElement('label');

  replayLabel.style.cssText = 'display:block;margin:0 0 12px;line-height:1.5;font-weight:400';

  const replayInput = document.createElement('input');

  replayInput.type = 'checkbox';

  replayInput.style.cssText = 'display:inline-block;width:auto;min-height:0;margin:0 6px 0 0;padding:0;vertical-align:middle';

  replayInput.checked = replayChoice === 'yes';

  replayInput.disabled = privacySignal;

  replayLabel.append(replayInput, ' Also allow Microsoft Clarity heatmaps and masked session replay to help improve these pages. Optional; private checkout and admin pages are excluded.');

  panel.querySelector('details').append(replayLabel);

  document.body.append(panel);

  function syncNoticeSize(){
    const height=panel.hidden?0:Math.ceil(panel.getBoundingClientRect().height);
    document.documentElement.style.setProperty('--tbk-consent-height',height+'px');
  }
  syncNoticeSize();
  if(typeof ResizeObserver==='function')new ResizeObserver(syncNoticeSize).observe(panel);
  window.addEventListener('resize',syncNoticeSize);
  panel.querySelector('details').addEventListener('toggle',syncNoticeSize);

  panel.addEventListener('click', e => {

    const button = e.target.closest('button[data-choice]');

    if (!button) return;

    choice = privacySignal || button.dataset.choice === 'no' ? 'no' : 'yes';

    adsChoice = !privacySignal && button.dataset.choice === 'ads' ? 'yes' : 'no';

    replayChoice = choice === 'yes' && replayInput.checked && !privacySignal ? 'yes' : 'no';

    if (replayChoice !== 'yes') stopReplay();

    try { localStorage.setItem(replayKey, replayChoice); localStorage.setItem(key, choice); localStorage.setItem(adsKey, adsChoice); } catch {}

    try{localStorage.setItem(purchaseConsentKey,choice==='yes'?'yes':'no');localStorage.setItem(purchaseAdsConsentKey,adsChoice==='yes'?'yes':'no');}catch{}

    try {

      localStorage.setItem(openAIConsentKey, adsChoice);

      if (adsChoice !== 'yes') clearOpenAIMeasurement();

    } catch {}

    captureOpenAIClick();
    attribution();

    if(choice!=='yes')void revokePurchaseContexts();
    else if(!purchaseAdsGranted())void restrictPurchaseAds();

    if (started) tag('consent', 'update', consentState());

    if (adsChoice !== 'yes') removeCookies(true);

    panel.hidden = true;
    syncNoticeSize();

    if (choice === 'yes') start();

    else {

      window['ga-disable-' + id] = true;

      removeCookies();

      try{sessionStorage.removeItem(attributionKey)}catch{}

    }

  });

  const footer = document.querySelector('footer nav');

  if (footer) {

    const settings = document.createElement('button');

    settings.type = 'button'; settings.className = 'tbk-analytics-settings';

    settings.textContent = 'Analytics preferences';

    settings.addEventListener('click', () => {

      replayInput.checked = replayChoice === 'yes';

      panel.hidden = false;

      const allow = panel.querySelector('[data-choice="yes"]');

      allow.disabled = privacySignal;

      panel.querySelector('[data-choice="ads"]').disabled = privacySignal;

      if (privacySignal) allow.textContent = 'Browser privacy signal respected';

      syncNoticeSize();
      panel.querySelector('[data-choice="no"]').focus();

    });

    footer.append(settings);

  }

  document.querySelectorAll('form[data-workspace-inquiry]').forEach(form => {

    let engaged = false;

    form.addEventListener('input', () => {

      if (engaged || choice !== 'yes' || !started) return;

      engaged = true;

      event('inquiry_form_engaged', {form_name:'website_inquiry', ...context});

    });

    if (internalVisit) {

      const marker = document.createElement('input');

      marker.type = 'hidden'; marker.name = 'website_test'; marker.value = 'YES - exclude from customer leads';

      form.append(marker);

    }

    // FormData fires synchronously when the durable handler takes its snapshot,
    // regardless of deferred script order. Never leave stale labels in the DOM.
    form.addEventListener('formdata', ({formData}) => {
      const a=attribution();
      for(const k of ['source','medium','campaign','content','vehicle','build']){
        const names=['attribution_'+k];
        if(k!=='vehicle' && k!=='build')names.push('utm_'+k);
        for(const name of names){
          formData.delete(name);
          if(a[k])formData.set(name,a[k]);
        }
      }
    });
    form.addEventListener('submit', () => {
      event('inquiry_start', {form_name:'website_inquiry', ...context});

    });

  });

  const guides = new Set(['/downloads/subaru-etuning-process.pdf', '/downloads/subaru-datalogging-guide.pdf', '/downloads/vehicle-tuning-readiness-checklist.pdf']);
  // Only these public download links qualify. The welcome examples open previews.
  const remoteGuideDownloads = new Set([
    'https://tbk-store-production.keith-787.workers.dev/guides/Tuned_By_Keith_EJ_Remote_Tuning_Guide.pdf?download=1',
    'https://tbk-store-production.keith-787.workers.dev/guides/Tuned_By_Keith_FA20_Remote_Tuning_Guide.pdf?download=1'
  ]);
  const checkoutLinks=new Set();
  let checkoutPending=false;
  window.addEventListener('pageshow',()=>{checkoutPending=false;});
  function resetCheckoutParams(url){
    for(const k of ['tbk_measure','tbk_consent','utm_source','utm_medium','utm_campaign','utm_content','vehicle','build','oppref'])url.searchParams.delete(k);
    let internal=internalVisit;
    try{internal=internal||localStorage.getItem(ownerKey)==='1'||sessionStorage.getItem(testKey)==='1';}catch{}
    if(internal)url.searchParams.set('tbk_internal','1');
  }
  function trimCheckout(url){
    if(!analyticsAllowedNow())resetCheckoutParams(url);
    else if(url.searchParams.get('utm_source')==='chatgpt' && url.searchParams.get('utm_medium')==='paid' && !openAIMeasurementAllowed()){
      for(const k of ['utm_source','utm_medium','utm_campaign','utm_content'])url.searchParams.delete(k);
    }
  }
  // A tab restored from history can retain a stale consent choice or a
  // decorated checkout link. Honor withdrawals without inferring new grants.
  function syncWithdrawal(){
    const allowed=analyticsAllowedNow();
    let ads=false,replay=false;
    try{
      ads=allowed&&localStorage.getItem(adsKey)==='yes';
      replay=allowed&&localStorage.getItem(replayKey)==='yes';
    }catch{}
    if(!replay){replayChoice='no';stopReplay();}
    if(!openAIMeasurementAllowed())clearOpenAIMeasurement();
    if(!allowed||!openAIMeasurementAllowed())attribution();
    for(const link of checkoutLinks){
      if(!link.isConnected){checkoutLinks.delete(link);continue;}
      const url=new URL(link.href);
      trimCheckout(url);
      link.href=url.href;
      if(!allowed)checkoutLinks.delete(link);
    }
    if(!started||!((!allowed&&choice==='yes')||(!ads&&adsChoice==='yes')))return;
    if(!allowed){choice='no';window['ga-disable-'+id]=true;}
    if(!ads)adsChoice='no';
    tag('consent','update',consentState());
    removeCookies(allowed);
  }
  panel.addEventListener('click',syncWithdrawal);
  window.addEventListener('storage',e=>{
    if(e.key===null||[key,adsKey,openAIConsentKey,ownerKey,replayKey].includes(e.key))syncWithdrawal();
  });
  window.addEventListener('pageshow',syncWithdrawal);

  document.addEventListener('click', async e => {

    const link = e.target.closest('a[href]');

    if (!link) return;

    let url; try { url = new URL(link.href); } catch { return; }

    const channel = url.protocol === 'mailto:' ? 'email' : url.protocol === 'tel:' ? 'phone' : url.protocol === 'sms:' ? 'sms' : url.hostname === 'wa.me' ? 'whatsapp' : url.hostname === 'calendar.google.com' ? 'booking' : '';

    // Recognize the canonical order domain as well as the legacy Worker.
    // Exact HTTPS origins only; never attach an anonymous context to other hosts.
    const checkout = (url.origin===location.origin && ['/tune','/tune/','/checkout','/checkout/'].includes(url.pathname)) ||
      (['https://orders.tunedbykeith.com','https://tbk-store-production.keith-787.workers.dev'].includes(url.origin)&&['/shop','/ecutek'].includes(url.pathname));

    const sameTab=checkout && e.button===0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey &&
      (!link.target || link.target.toLowerCase()==='_self') && !link.hasAttribute('download');
    if(checkout&&e.defaultPrevented)return;
    if(sameTab&&checkoutPending){e.preventDefault();return;}
    if(checkout){
      // A reused checkout link must not carry a previous visitor choice or token.
      resetCheckoutParams(url);
      link.href=url.href;
    }

    if(checkout&&analyticsAllowedNow()){
      checkoutLinks.add(link);

      const a=attribution();url.searchParams.set('tbk_consent','1');

      for(const [k,p]of Object.entries({vehicle:'vehicle',build:'build',source:'utm_source',medium:'utm_medium',campaign:'utm_campaign',content:'utm_content'}))if(a[k])url.searchParams.set(p,a[k]);

      link.href=url.href;

    }

    // A handoff is checkout intent only. Add one coarse status to the existing
    // event, never a token or a purchase. Only the server can verify payment.
    const reportCheckout=status=>event('begin_checkout',{
      service_id:url.searchParams.get('service')||'unspecified',destination_path:url.pathname==='/ecutek'?'/ecutek':'/shop',
      ...(status?{handoff_status:status}:{})
    });
    if(sameTab&&purchaseGranted()){
      checkoutPending=true;

      e.preventDefault();
      try{
        const outcome={};
        const token=await purchaseContext(outcome).catch(()=>null);
        if(token&&purchaseGranted())url.searchParams.set('tbk_measure',token);
        trimCheckout(url);
        if(purchaseGranted())reportCheckout(url.searchParams.has('tbk_measure')?'ready':outcome.status||'unavailable');
      }finally{
        checkoutPending=false;
        location.assign(url.href);
      }
      return;

    }
    if(checkout&&analyticsAllowedNow())reportCheckout();

    // Only the public referral guide. These are navigation events, never sales or leads.
    if (location.pathname === '/referrals.html' && !e.defaultPrevented && e.button === 0 &&
        link.closest('#referrals') && !link.hasAttribute('download') && url.origin === location.origin && !url.search) {
      if (url.pathname === '/existing-order.html' && url.hash === '#find-order') {
        event('referral_order_click', {send_to: id});
      } else if (url.pathname === '/shop.html' && url.hash === '#new-tunes') {
        event('referral_tunes_click', {send_to: id});
      }
    }

    if (channel) event('contact_click', {contact_method:channel});

    if (!e.defaultPrevented && ((url.origin === location.origin && guides.has(url.pathname)) || remoteGuideDownloads.has(url.href))) {
      event('guide_download', {guide_path:url.pathname, send_to:id});
    }

    if (url.origin === location.origin && inquiryPages.has(url.pathname) && ['#request', '#inquiry-form', '#contact', '#ask-about-setup', '#setup-review'].includes(url.hash)) {

      event('inquiry_cta_click', {destination_path:url.pathname, destination_section:url.hash.slice(1), ...(builds.has(url.searchParams.get('build')) ? {build_source:url.searchParams.get('build')} : {})});

    }

    if (url.origin === location.origin && link.closest?.('.vehicle-choices')) event('vehicle_option_click', {destination_path:url.pathname, destination_section:url.hash.slice(1)});

  });

  if (isOwner) {

    const notice = document.createElement('aside');

    notice.setAttribute('aria-label', 'Owner analytics exclusion');

    notice.style.cssText = 'display:block;margin:24px 6%;padding:16px 20px;border:1px solid #435164;border-left:3px solid #ff6a00;border-radius:8px;background:#132031;color:#f4f7fb;font:14px/1.5 sans-serif';

    notice.textContent = 'Owner visits excluded from analytics on this browser. ';

    const resume = document.createElement('a');

    const resumeUrl = new URL(location.origin + location.pathname);

    resumeUrl.searchParams.set('tbk_owner', '0');

    resume.href = resumeUrl.href;

    resume.textContent = 'Turn off owner exclusion';

    resume.style.color = '#ffb47f';

    resume.style.display = 'inline-block';

    resume.style.padding = '8px 0';

    notice.append(resume);

    const footer = document.querySelector('body > footer');

    if (footer) footer.before(notice);

    else document.body.append(notice);

  }

  window.addEventListener('storage',e=>{
    if(e.key===null||[key,purchaseConsentKey,purchaseAdsConsentKey,adsKey,ownerKey].includes(e.key)){
      if(!purchaseGranted())void revokePurchaseContexts();
      else if(!purchaseAdsGranted())void restrictPurchaseAds();
    }
  });

  // A receipt returned after refusal cannot be resurrected by a later opt-in.
  if(location.pathname === inquiryReturnPath && !analyticsAllowedNow()){
    try{sessionStorage.removeItem(pendingKey);}catch{}
  }
  window.addEventListener('pageshow', () => {

    // A back/forward-cache restore must also honor revocation and expiry.
    if(!purchaseGranted())void revokePurchaseContexts();
    else if(!purchaseAdsGranted())void restrictPurchaseAds();

    if (!openAIMeasurementAllowed()) clearOpenAIMeasurement();

    else savedOpenAIClick();

  });

  captureOpenAIClick();

  start();

  reportSubaruLead();

  if(!purchaseGranted()&&savedPurchaseTokens().length)void revokePurchaseContexts();
  else if(!purchaseAdsGranted()&&savedPurchaseTokens().length)void restrictPurchaseAds();

})();









