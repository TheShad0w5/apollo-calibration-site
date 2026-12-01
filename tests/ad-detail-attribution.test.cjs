const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {test} = require('node:test');
const assert = require('node:assert/strict');
const source = fs.readFileSync(path.join(__dirname, '../retail/ask-keith.js'), 'utf8');
const detailSource = source.slice(source.indexOf('  const adDetailKey'), source.indexOf('  // Keep the first landing page'));
const updateSource = source.slice(source.indexOf('    function updateAdDetails()'), source.indexOf("    form.addEventListener('submit', updateAdDetails);"));
function storage(values = {}) {
  const data = new Map(Object.entries(values));
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
}
function fixture({search,session,local,navigator} = {}) {
  const fields = [], listeners = {};
  const ctx = {
    URLSearchParams, JSON, Object,
    query:new URLSearchParams(search??'utm_source=google&utm_medium=cpc&utm_term=wrx+custom+tune&ads_network=g&ads_device=m&ads_matchtype=p&gclid=must-not-be-retained'),
    navigator:navigator??{},
    localStorage:storage({'tbk-analytics-choice':'yes','tbk-ad-measurement-choice':'yes',...local}),
    sessionStorage:storage(session),
    document:{addEventListener:(name,fn)=>listeners[name]=fn,createElement:()=>({setAttribute(name,value){this[name]=value;},remove(){fields.splice(fields.indexOf(this),1);}})},
    form:{append:field=>fields.push(field),querySelector:selector=>fields.find(field=>selector.includes('"'+field['data-tbk-ad-detail']+'"'))??null}
  };
  vm.createContext(ctx);vm.runInContext(detailSource+updateSource,ctx);
  return {ctx,fields,listeners,call:code=>vm.runInContext(code,ctx),details:()=>JSON.parse(JSON.stringify(vm.runInContext('inquiryAdDetails()',ctx)))};
}
test('consented campaign detail survives navigation and contains no click ID or form text',()=>{
  const f=fixture();assert.deepEqual(f.details(),{utm_term:'wrx custom tune',ads_network:'g',ads_device:'m',ads_matchtype:'p'});
  f.ctx.query=new URLSearchParams();assert.equal(f.details().utm_term,'wrx custom tune');
  assert.doesNotMatch(f.ctx.sessionStorage.getItem('tbk-google-ads-detail-v1'),/gclid|must-not/);
});
test('unknown metadata, malformed values and unresolved Google placeholders are excluded',()=>{
  const f=fixture({search:'utm_source=google&utm_medium=cpc&utm_term=%3Cscript%3E&ads_network={network}&ads_device=phone&ads_matchtype=x&email=private@example.com'});
  assert.deepEqual(f.details(),{});assert.equal(f.fields.length,0);
});
test('new campaign resets old details instead of attaching stale Google metadata',()=>{
  const f=fixture();f.ctx.query=new URLSearchParams('utm_source=instagram&utm_medium=social');assert.deepEqual(f.details(),{});
  f.ctx.query=new URLSearchParams('utm_source=google&utm_medium=cpc&ads_network=s');assert.deepEqual(f.details(),{ads_network:'s'});
});
test('analytics only, denial, privacy signals, QA and owner exclusions clear details',()=>{
  for(const options of [{local:{'tbk-ad-measurement-choice':'no'}},{local:{'tbk-analytics-choice':'no'}},
    {navigator:{globalPrivacyControl:true}},{navigator:{doNotTrack:'1'}},
    {session:{'tbk-measurement-test':'1'}},{local:{'tbk-owner-exclude-v1':'1'}},
    {search:'tbk_test=1'},{search:'tbk_owner=1'}]) {
    const f=fixture({...options,session:{'tbk-google-ads-detail-v1':'{"ads_network":"g"}',...options.session}});
    assert.deepEqual(f.details(),{});assert.equal(f.ctx.sessionStorage.getItem('tbk-google-ads-detail-v1'),null);
  }
});
test('consent after initial load captures details before the next navigation',()=>{
  const f=fixture({local:{'tbk-ad-measurement-choice':'no'}});assert.equal(f.fields.length,0);
  f.ctx.localStorage.setItem('tbk-ad-measurement-choice','yes');
  f.listeners.click({target:{closest:()=>true}});
  f.ctx.query=new URLSearchParams();assert.equal(f.details().ads_network,'g');
  f.call('updateAdDetails()');assert.equal(f.fields.length,4);
});
test('submit refresh updates fields once and revocation removes previously rendered detail',()=>{
  const f=fixture();f.call('updateAdDetails();updateAdDetails()');assert.equal(f.fields.length,4);
  f.ctx.localStorage.setItem('tbk-ad-measurement-choice','no');f.call('updateAdDetails()');assert.equal(f.fields.length,0);
});
test('blocked or malformed storage cannot break the inquiry form',()=>{
  const f=fixture({session:{'tbk-google-ads-detail-v1':'{bad'}});assert.deepEqual(f.details(),{});
  f.ctx.localStorage.getItem=()=>{throw Error('blocked')};assert.deepEqual(f.details(),{});
});
