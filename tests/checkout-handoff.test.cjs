'use strict';
// Exercise the real public click/lead handlers without loading Google, submitting
// a real form, creating customer records or navigating to a live checkout.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {JSDOM}=require('jsdom');
const read=name=>readFileSync(join(__dirname,'../retail',name),'utf8');
const script=read('site-measurement.js');
const token='e'.repeat(64);
function page(t,options={}){
  const {window:w}=new JSDOM(read('shop.html'),{
    url:'https://www.tunedbykeith.com/shop.html?utm_source=google&utm_medium=cpc&utm_campaign=fixture'+(options.query||''),
    runScripts:'outside-only'
  });
  t.after(()=>w.close());
  const requests=[],navigations=[];
  let now=0;
  Object.defineProperty(w.performance,'now',{value:()=>now});
  if(options.gpc)Object.defineProperty(w.navigator,'globalPrivacyControl',{value:true});
  w.dataLayer=[];
  w.dataLayer.push=function(...items){
    for(const [verb,,key,reply]of items)if(verb==='get'){
      now=options.tagMs||0;
      reply(options.noIds?null:key==='client_id'?'12345.67890':'12345');
    }
    return Array.prototype.push.apply(this,items);
  };
  // No wall-clock sleeps. A simulated slow response throws if the browser's
  // deadline would have elapsed before the service responded.
  w.AbortSignal.timeout=ms=>({ms});
  w.fetch=async(url,init)=>{
    const body=JSON.parse(init.body);
    requests.push({body,ms:init.signal.ms});
    if(body.action)return {ok:true};
    if(options.withdraw)w.localStorage.setItem('tbk-analytics-choice','no');
    if(options.networkMs>init.signal.ms)throw new w.DOMException('Late','TimeoutError');
    if(options.fail)throw new w.TypeError('Offline');
    return {ok:!options.rejected,json:async()=>({token:options.invalid?'invalid':token})};
  };
  // JSDOM cannot navigate cross-page. Replace only the final navigation sink.
  w.navigate=href=>navigations.push(new URL(href));
  w.eval(script.replace('location.assign(url.href)','window.navigate(url.href)'));
  if(!options.gpc)w.document.querySelector('[data-choice="'+(options.choice||'yes')+'"]').click();
  const link=w.document.querySelector('a[data-checkout-service="ap-single"]');
  if(options.href)link.href=options.href;
  const events=name=>w.dataLayer.filter(row=>row[0]==='event'&&row[1]===name).map(row=>row[2]);
  const click=async()=>{
    // Catch native clicks if the analytics handler deliberately leaves them alone.
    w.addEventListener('click',event=>{
      if(!event.defaultPrevented){navigations.push(new URL(link.href));event.preventDefault();}
    },{once:true});
    link.click();
    if(options.double)link.click();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(navigations.length,1);
    assert.equal(navigations[0].pathname,options.href?new URL(options.href,w.location.href).pathname:'/checkout');
    assert.equal(navigations[0].hash,'#setup');
    assert.equal(navigations[0].searchParams.get('service'),'ap-single');
    for(const name of ['purchase','conversion','inquiry_confirmation'])assert.equal(events(name).length,0);
    return navigations[0].searchParams;
  };
  return {w,events,requests,click};
}
test('fast tag gives the context request spare time within the existing 1600 ms limit',async t=>{
  const {events,requests,click}=page(t,{tagMs:80,networkMs:1100,double:true});
  const params=await click();
  assert.equal(params.get('tbk_measure'),token);
  assert.equal(params.get('utm_campaign'),'fixture');
  assert.equal(requests.length,1);
  assert.equal(requests[0].ms,1520);
  assert.equal(requests[0].body.ad_measurement,false);
  assert.deepEqual(events('begin_checkout').map(e=>e.handoff_status),['ready']);
  assert.doesNotMatch(JSON.stringify(events('begin_checkout')),/e{64}|12345\.67890/);
});
test('missing IDs, late, failed or refused contexts leave checkout usable with no false sales',async t=>{
  for(const [config,status]of [[{noIds:true},'ids_unavailable'],[{tagMs:650,networkMs:1050},'timeout'],[{rejected:true},'rejected'],[{invalid:true},'unavailable'],[{fail:true},'unavailable']]){
    const {click,events,requests}=page(t,config);
    assert.equal((await click()).has('tbk_measure'),false);
    assert.equal(requests.length,config.noIds?0:1);
    assert.deepEqual(events('begin_checkout').map(e=>e.handoff_status),[status]);
  }
});
test('withdrawal during handoff and excluded visits never send a new checkout event or forward a token',async t=>{
  for(const config of [{withdraw:true},{choice:'no'},{gpc:true},{query:'&tbk_owner=1'},{query:'&tbk_test=1'}]){
    const {events,click,requests}=page(t,config);
    const params=await click();
    for(const key of ['tbk_measure','tbk_consent','utm_campaign'])assert.equal(params.has(key),false);
    assert.equal(events('begin_checkout').length,0);
    if(config.withdraw)assert(requests.some(r=>r.body.action==='revoke'));
    else assert.equal(requests.length,0);
  }
});
test('optional qualified-lead preparation shares the time budget and never reports an inquiry on its own',async t=>{
  for(const choice of ['yes','ads']){
    const {w,requests,events}=page(t,{choice,tagMs:100,networkMs:1200});
    const detail={};
    w.dispatchEvent(new w.CustomEvent('tuning_inquiry_prepare',{detail}));
    assert.equal(await detail.measurement,choice==='ads'?token:undefined);
    assert.equal(requests.length,choice==='ads'?1:0);
    for(const name of ['purchase','conversion','inquiry_confirmation','begin_checkout'])assert.equal(events(name).length,0);
  }
});



test('canonical order host and legacy worker both receive consented measurement without losing service or referral',async t=>{
  for(const host of ['orders.tunedbykeith.com','tbk-store-production.keith-787.workers.dev']){
    for(const path of ['/shop','/ecutek']){
      const href='https://'+host+path+'?service=ap-single&referral=awdtuning-qr#setup';
      const {events,requests,click}=page(t,{choice:'ads',href});
      const params=await click();
      assert.equal(params.get('tbk_measure'),token);
      assert.equal(params.get('referral'),'awdtuning-qr');
      assert.equal(requests[0].body.ad_measurement,true);
      assert.deepEqual(events('begin_checkout').map(e=>e.handoff_status),['ready']);
    }
  }
});
test('direct order links respect consent and lookalike hosts never receive tracking',async t=>{
  const href='https://orders.tunedbykeith.com/shop?service=ap-single&tbk_measure='+token+'&tbk_consent=1#setup';
  for(const config of [{choice:'no'},{gpc:true},{query:'&tbk_owner=1'},{query:'&tbk_test=1'}]){
    const {events,requests,click}=page(t,{...config,href});
    const params=await click();
    assert.equal(params.has('tbk_measure'),false);
    assert.equal(params.has('tbk_consent'),false);
    assert.equal(events('begin_checkout').length,0);
    assert.equal(requests.length,0);
  }
  const {events,requests,click}=page(t,{choice:'ads',href:'https://orders.tunedbykeith.com.example.com/shop?service=ap-single#setup'});
  assert.equal((await click()).has('tbk_measure'),false);
  assert.equal(requests.length,0);
  assert.equal(events('begin_checkout').length,0);
});
