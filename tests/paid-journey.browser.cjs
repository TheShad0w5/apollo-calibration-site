// Run locally with Playwright and Chromium installed. The browser never goes online.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../retail');
const site='https://www.tunedbykeith.com';
const paid='?utm_source=chatgpt&utm_medium=paid&utm_campaign=tbk_subaru_setup_review&utm_content=fa20_experience&oppref=synthetic-local-only';
const fa='/2015-2021-wrx-etuning.html',ej='/ej-wrx-sti-etuning.html';
const cases=[
  ['FA20',fa,'2016 WRX',true],
  ['EJ',ej,'2020 STI',true],
  ['Shop','/shop.html#request','2018 Subaru WRX',true],
  ['Homepage','/','2024 WRX',true],
  ['Non-Subaru','/shop.html#request','2021 Porsche 911',false],
  ['No consent',fa,'2020 WRX',false,'no'],
  ['Analytics only',fa,'2016 WRX',false,'yes'],
  ['Revocation','/shop.html#request','2020 STI',false,'revoke'],
  ['Other campaign',ej+'?utm_source=google&utm_medium=cpc&utm_campaign=different','2020 STI',false,'other'],
  ['Unconfirmed save',fa,'2018 WRX',false,'fail']
];
async function run(){
 const browser=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
 try {
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  let seen,mode;
  await context.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.hostname==='bzr.openai.com'){seen.pixels.push(url);return route.fulfill({status:204});}
    if(url.hostname==='tbk-store-production.keith-787.workers.dev' && url.pathname==='/api/analytics-context'){
      if(req.method()==='POST')seen.contexts.push({url,data:req.postDataJSON()});
      return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':site,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'},json:{token:'a'.repeat(64)}});
    }
    if(url.origin!==site)return route.fulfill({status:204});
    if(url.pathname==='/api/inquiry'){
      const data=new URLSearchParams(req.postData());seen.forms.push(data);
      if(mode==='conflict')return route.fulfill({status:409,json:{error:'Retry with a new submission.'}});
      return route.fulfill({status:mode==='fail'?503:200,json:{saved:mode!=='fail',inquiryId:data.get('submission_id')}});
    }
    if(url.pathname==='/checkout'){seen.checkout=url;return route.fulfill({status:200,contentType:'text/html',body:'Offline checkout'});}
    const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
    if(file.startsWith(root+path.sep) && /\.(js|html|css)$/.test(file) && fs.existsSync(file))return route.fulfill({path:file});
    return route.fulfill({status:204});
  });
  const page=await context.newPage();
  page.setDefaultTimeout(4000);
  page.on('pageerror',e=>seen.errors.push(e.message));
  await page.addInitScript(()=>{
    const layer=window.dataLayer=[];
    layer.push=function(...args){
      for(const entry of args)if(entry[0]==='get')entry[3](entry[2]==='session_id'?'10000':'123.456');
      return Array.prototype.push.apply(this,args);
    };
  });
  async function start(choice='ads',entry=fa+paid){
    mode=choice;
    seen={pixels:[],forms:[],contexts:[],errors:[]};
    await page.goto(site+'/checkout');
    await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});
    await page.goto(site+entry);
    await page.locator('#tbk-analytics-choice [data-choice="'+(['no','yes'].includes(choice)?choice:'ads')+'"]').click();
    assert(await page.locator('#inquiry-form').evaluate(f=>f.closest('details').open));
    assert(!seen.pixels.length);
  }
  for(const [name,destination,vehicle,wantPixel,choice='ads']of cases){
    const landing=destination===ej?ej:fa;
    const content=landing===ej?'ej_flex_fuel':'fa20_experience';
    await start(choice,landing+paid.replace('fa20_experience',content));
    if(destination!==landing)await page.goto(site+destination);
    await page.waitForSelector('#tbk-analytics-choice',{state:'attached'});
    if(choice==='revoke')await page.evaluate(()=>{document.querySelector('.tbk-analytics-settings').click();document.querySelector('#tbk-analytics-choice [data-choice=no]').click();});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,name+' mobile overflow');
    await page.evaluate(v=>{
      const f=document.querySelector('form[data-workspace-inquiry]');
      for(const [k,value]of Object.entries({name:'Fixture',email:'fixture@example.invalid',vehicle:v,message:'Offline simulated request'}))f.elements.namedItem(k).value=value;
      f.requestSubmit();
    },vehicle);
    if(choice==='fail')await page.waitForFunction(()=>document.querySelector('[data-inquiry-status]')?.textContent.includes('retry'));
    else await page.waitForURL('**/inquiry-received.html*');
    assert.equal(seen.forms.length,1,name);
    const data=seen.forms[0];assert(!data.toString().includes('synthetic-local-only'));
    const track=!['no','yes','revoke','other'].includes(choice);
    assert.equal(data.get('utm_content'),track?content:null,name+' campaign detail');
    if(choice==='other')assert.equal(data.get('utm_source'),'google');
    if(track){
      assert.equal(data.get('measurement_token'),'a'.repeat(64));
      assert.equal(seen.contexts[0].url.searchParams.get('utm_content'),content);
      assert(!seen.contexts[0].url.search.includes('oppref'));
      assert(!JSON.stringify(seen.contexts[0].data).includes('fixture'));
    }
    if(wantPixel){
      assert.equal(seen.pixels[0]?.searchParams.get('event_id'),data.get('submission_id'));
      assert.equal(seen.pixels[0]?.searchParams.get('event'),'lead_created');
      assert.equal(seen.pixels[0]?.searchParams.get('oppref'),'synthetic-local-only');
      assert.doesNotMatch(seen.pixels[0].href,/fixture|WRX|STI|example/);
      await page.reload();
    }
    assert.equal(seen.pixels.length,Number(wantPixel),name);
    assert.deepEqual(seen.errors,[],name);
    console.log('PASS',name);
  }
  function assertPrivate(body){
    assert.deepEqual([...body.keys()].filter(k=>/^(utm_|attribution_|measurement_|landing_page|service_page|ads_)/.test(k)),[]);
  }
  // The previous unconfirmed save remains on the page. Changing preferences
  // while retrying may remove fields, but must not generate another request ID.
  const firstAttempt=seen.forms[0].get('submission_id');
  mode='conflict';
  await page.evaluate(()=>{
    document.querySelector('.tbk-analytics-settings').click();
    document.querySelector('#tbk-analytics-choice [data-choice=no]').click();
    document.querySelector('form[data-workspace-inquiry]').requestSubmit();
  });
  await page.waitForFunction(()=>document.querySelector('[data-inquiry-status]').textContent.includes('earlier inquiry'));
  assert.equal(seen.forms.length,2);
  assertPrivate(seen.forms[1]);
  assert.equal(seen.forms[1].get('submission_id'),firstAttempt);
  assert.equal(seen.pixels.length,0);
  console.log('PASS retry after withdrawal and save conflict');
  mode='ok';
  await page.evaluate(()=>document.querySelector('form[data-workspace-inquiry]').requestSubmit());
  await page.waitForURL('**/inquiry-received.html*');
  assert.equal(seen.forms[2].get('submission_id'),firstAttempt);
  assert.equal(seen.pixels.length,0);
  console.log('PASS no new submission ID after conflict');
  await start();
  await page.evaluate(()=>{
    window.addEventListener('tuning_inquiry_prepare',e=>{
      e.detail.measurement=Promise.resolve().then(()=>{
        localStorage.setItem('tbk-analytics-choice','no');
        return 'b'.repeat(64);
      });
    },{once:true});
    const f=document.querySelector('form[data-workspace-inquiry]');
    for(const [k,value]of Object.entries({name:'Fixture',email:'fixture@example.invalid',vehicle:'2018 WRX',message:'Offline simulated request'}))f.elements.namedItem(k).value=value;
    f.requestSubmit();
  });
  await page.waitForURL('**/inquiry-received.html*');
  assertPrivate(seen.forms[0]);
  assert.equal(seen.pixels.length,0);
  console.log('PASS withdrawal while preparing measurement');
  await start();
  const checkoutLink=page.locator('a[href="/checkout?service=ap-single#setup"]').first();
  const checkoutHandle=await checkoutLink.elementHandle();
  await checkoutHandle.evaluate(a=>{
    a.id='checkout-test';
    // A canceled click must not start checkout. Exercise the real new-tab
    // path next, suppressing navigation only after the document handler.
    a.addEventListener('click',e=>e.preventDefault(),{once:true});
    a.click();
    if(a.href.includes('utm_source'))throw Error('Decorated a canceled action');
    a.target='_blank';
    window.addEventListener('click',e=>e.preventDefault(),{once:true});
    a.click();
  });
  assert.match(await checkoutHandle.getAttribute('href'),/utm_source=chatgpt/);
  const tab=await context.newPage();
  await tab.goto(site+'/checkout');
  await tab.evaluate(()=>localStorage.setItem('tbk-analytics-choice','no'));
  await page.waitForFunction(()=>!document.getElementById('checkout-test').href.includes('utm_source'));
  assert.equal(await checkoutHandle.evaluate(a=>new URL(a.href).search),'?service=ap-single');
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('tbk-journey')),null);
  await tab.close();
  console.log('PASS withdrawal from a second tab');
  for(const [story,tune,label]of [['chris-2016-wrx-fa20-build',fa,'chris-2016-wrx'],['chris-2020-sti-flex-fuel',ej,'chris-2020-sti'],['james-2024-wrx-build','/2022-plus-wrx-etuning.html','james-wrx']]){
    await page.goto(site+'/'+story+'.html');
    const anchor=page.locator('main a[href*="?build='+label+'#inquiry-form"]').first();
    const href=await anchor.getAttribute('href');
    assert.equal(href,tune+'?build='+label+'#inquiry-form');
    await page.goto(site+href);
    assert(await page.locator('#inquiry-form').evaluate(f=>f.closest('details').open));
    console.log('PASS',story);
  }
  await start();
  for(const [scheme,method] of [['tel','phone'],['mailto','email'],['sms','sms'],['https://wa.me/','whatsapp'],['https://calendar.google.com/','booking']]){
    const recorded=await page.evaluate(s=>{
      let link=document.querySelector('a[href^="'+s+(s.includes('/')?'':':')+'"]');
      if(!link){
        link=document.createElement('a');
        link.href=s.includes('/')?s:s+':';
        document.body.append(link);
      }
      link.addEventListener('click',e=>e.preventDefault(),{once:true});
      const start=window.dataLayer.length;
      link.click();
      return window.dataLayer.slice(start).filter(a=>a[0]==='event'&&a[1]==='contact_click').map(a=>a[2].contact_method);
    },scheme);
    assert.deepEqual(recorded,[method]);
    assert.equal(seen.pixels.length+seen.forms.length+seen.contexts.length,0);
    console.log('PASS contact intent only',method);
  }
  for(const service of ['ap-single','ap-flex']){
    await start();
    await page.evaluate(s=>document.querySelector('a[href="/checkout?service='+s+'#setup"]').click(),service);
    await page.waitForURL('**/checkout*');
    const q=seen.checkout.searchParams;
    assert.equal(q.get('service'),service);
    assert.equal(q.get('utm_content'),'fa20_experience');
    assert.equal(q.get('tbk_measure'),'a'.repeat(64));
    assert(!q.has('oppref'));assert.equal(seen.pixels.length,0);
    console.log('PASS checkout',service);
  }
  for(const width of [375,1280]){
    await page.setViewportSize({width,height:900});
    for(const [guide,selector,paths] of [
      ['/knowledge/open-source.html','#compatibility',[ej,fa,'/2022-plus-wrx-etuning.html','/shop.html?platform=EcuFlash%20%2B%20RomRaider#request']],
      ['/knowledge/ecutek.html','main',['/ecutek-brz-tuning.html#generations','/ecutek-brz-tuning.html#fa20-packages','/ecutek-brz-tuning.html#fa24-packages']]
    ]){
      await page.goto(site+guide);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),guide+' overflow at '+width);
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),site+guide);
      await page.evaluate(()=>document.querySelectorAll('script[type="application/ld+json"]').forEach(s=>JSON.parse(s.textContent)));
      const links=await page.locator(selector+' a').evaluateAll(links=>links.filter(a=>a.getBoundingClientRect().width).map(a=>a.getAttribute('href')));
      for(const path of paths)assert(links.includes(path),path);
      if(process.env.CAPTURE_DIR&&width===375){
        const el=page.locator(guide.includes('open-source')?'#wrx-sti-options':'.ecu-article').first();
        await el.evaluate(e=>window.scrollBy({top:e.getBoundingClientRect().top-100,behavior:"instant"}));
        await page.waitForTimeout(500);
        await page.screenshot({path:process.env.CAPTURE_DIR+'/'+guide.split('/').pop()+'.png'});
      }
      if(width===375)for(const path of paths){
        await page.goto(site+path);
        assert.equal(page.url(),site+path);
        const id=new URL(page.url()).hash||'#inquiry-form';
        assert.equal(await page.locator(id).count(),1,id+' missing on '+path);
        if(path.startsWith('/shop'))assert.match(await page.locator('#tune-intake select[name=platform]').inputValue(),/EcuFlash|RomRaider|Open.source/i);
      }
      console.log('PASS guide',guide,width);
    }
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
