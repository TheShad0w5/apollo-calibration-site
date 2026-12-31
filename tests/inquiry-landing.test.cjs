// Exercise both pages' public scripts and the actual inquiry form with no network.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {JSDOM} = require('jsdom');
const read = path => fs.readFileSync('retail/' + path, 'utf8');
const origin = 'https://www.tunedbykeith.com';
const query = '?utm_source=youtube&utm_medium=organic_social&utm_campaign=tbk_referrals&utm_content=community&code=PRIVATE#example';
const script = read('ask-keith.js');
const measure = read('site-measurement.js');

function visit(t, file, url, previous, mode, referrer) {
  const {window:w} = new JSDOM(read(file), {url:origin + url,runScripts:'outside-only',referrer});
  t.after(() => w.close());
  if (previous) {
    for (const key of ['sessionStorage','localStorage']) {
      for (const k of Object.keys(previous[key])) w[key].setItem(k, previous[key].getItem(k));
    }
  }
  if (mode === 'withdraw') w.localStorage.setItem('tbk-analytics-choice','no');
  if (mode === 'privacy') Object.defineProperty(w.navigator,'globalPrivacyControl',{value:true});
  if (mode === 'owner') w.localStorage.setItem('tbk-owner-exclude-v1','1');
  if (mode === 'test') w.sessionStorage.setItem('tbk-measurement-test','1');
  const scripts = [...w.document.scripts].map(s=>s.getAttribute('src')?.split('?')[0]);
  const active = scripts.filter(s=>['/ask-keith.js','/site-measurement.js'].includes(s));
  assert.deepEqual(active, ['/site-measurement.js','/ask-keith.js']);
  w.eval(measure);
  w.eval(script);
  if (!previous && ['yes','no'].includes(mode)) {
    w.document.querySelector('#tbk-analytics-choice button[data-choice="'+mode+'"]').click();
  }
  return w;
}
function snapshot(w) {
  const form = w.document.querySelector('form[data-workspace-inquiry]');
  const data = new w.FormData(form);
  // jsdom does not dispatch the browser's formdata event on construction.
  const ev = new w.Event('formdata');
  Object.defineProperty(ev,'formData',{value:data});
  form.dispatchEvent(ev);
  return data;
}
test('the consented referral landing stays distinct from the shop and carries no private query or fragment', t => {
  const first = visit(t, 'referrals.html', '/referrals.html'+query, null, 'yes');
  const path = first.document.querySelector('#referrals a[href="/shop.html#new-tunes"]').getAttribute('href');
  const shop = visit(t, 'shop.html', path, first);
  const fields = snapshot(shop);
  assert.equal(fields.get('landing_page'),'/referrals.html');
  assert.equal(fields.get('inquiry_page'),'/shop.html');
  assert.equal(fields.get('utm_source'),'youtube');
  assert.equal(fields.get('utm_campaign'),'tbk_referrals');
  assert.equal(fields.get('utm_content'),'community');
  assert.doesNotMatch(JSON.stringify([...fields]) + shop.sessionStorage.getItem('tbk-journey'),/PRIVATE|#example/);
});
for (const mode of ['no','withdraw','privacy','owner','test','unset']) {
  test(mode + ' omits landing and service attribution',t=>{
    const first = visit(t,'referrals.html','/referrals.html'+query,null,mode === 'withdraw' ? 'yes' : mode);
    const shop = visit(t,'shop.html','/shop.html#new-tunes',first,mode);
    const fields = snapshot(shop);
    for (const key of ['landing_page','service_page','utm_source','utm_campaign','utm_content']) {
      assert.equal(fields.has(key),false,key);
    }
    assert.equal(shop.sessionStorage.getItem('tbk-journey'),null);
  });
}
test('unknown or injected landing paths cannot replace the first known page',t=>{
  const first=visit(t,'referrals.html','/not-public/PRIVATE',null,'yes');
  assert.equal(JSON.parse(first.sessionStorage.getItem('tbk-journey')).landing_page,undefined);
  first.sessionStorage.setItem('tbk-journey', JSON.stringify({landing_page:'/referrals.html?code=PRIVATE'}));
  const shop=visit(t,'shop.html','/shop.html',first);
  assert.equal(snapshot(shop).get('landing_page'),'/shop.html');
});
test('the dyno handoff only retains a consented same-origin path and respects earlier landings',t=>{
  const referrer = origin+'/virtual-dyno.html?file=PRIVATE';
  const accepted = visit(t,'shop.html','/shop.html',null,'yes',referrer);
  assert.equal(snapshot(accepted).get('landing_page'),'/virtual-dyno.html');
  assert.doesNotMatch(accepted.sessionStorage.getItem('tbk-journey'),/PRIVATE/);
  const denied = visit(t,'shop.html','/shop.html',null,'no',referrer);
  assert.equal(snapshot(denied).has('landing_page'),false);
  const foreign = visit(t,'shop.html','/shop.html',null,'yes','https://example.org/virtual-dyno.html');
  assert.equal(snapshot(foreign).get('landing_page'),'/shop.html');
  const earlier = visit(t,'shop.html','/shop.html',foreign,undefined,referrer);
  assert.equal(snapshot(earlier).get('landing_page'),'/shop.html');
});
test('all sitemap paths have been reviewed for landing page attribution',()=>{
  const known = new Set(JSON.parse(script.match(/const knownPages = new Set\((\[.*?\])\);/)[1]));
  const pages = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
  assert(pages.length > 0);
  assert.deepEqual(pages.filter(p=>!known.has(p)),[]);
});
