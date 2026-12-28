// Run from the repository with jsdom. No network calls or form submissions.
const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const site = 'https://www.tunedbykeith.com/';
const read = file => fs.readFileSync('retail/' + file, 'utf8');
const shop = read('shop.html');
const general = 'EcuTek BRZ / FR-S / 86 / GR86 — setup review';
const kit = 'HKS GR86 package — EcuTek quote';
const thomas = 'thomas-2024-gr86-hks-turbo.html';
const brz = 'hks-supercharged-brz.html';
const intakeScripts = new Set(['/ask-keith.js','/tune-intake.js','/finder-handoff.js',
  '/site-journeys.js','/tuning-inquiry.js','/setup-review.js']);

function openShop(t, url) {
  const {window:w} = new JSDOM(shop, {url,runScripts:'outside-only',pretendToBeVisual:true});
  t.after(()=>w.close());
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.matchMedia = () => ({matches:false,addEventListener(){}});
  for (const el of [...w.document.querySelectorAll('script[src]')]) {
    const path = new URL(el.src).pathname;
    if (intakeScripts.has(path)) w.eval(read(path.slice(1)));
  }
  return [w, w.document.getElementById('tune-intake')];
}

for (const [file,position,expected] of [[brz,0,general],[thomas,0,kit],[thomas,1,general]]) {
  test(file+' link '+(position+1)+' selects the intended review without choosing a paid tune', async t=>{
    const {window:story} = new JSDOM(read(file),{url:site+file});
    t.after(()=>story.close());
    const links = [...story.document.querySelectorAll('main a[href^="/shop.html?"][href$="#request"]')];
    assert.equal(links.length, file===brz?1:2);
    const link = links[position];
    const [w,form] = openShop(t,link.href);
    await new Promise(resolve=>w.addEventListener('load',resolve,{once:true}));
    const vals = new w.FormData(form);
    assert.equal(vals.get('tuning_interest'),expected);
    assert.equal(vals.get('platform'),'EcuTek — BRZ / FR-S / 86 / GR86');
    assert.equal(vals.has('service'),false);
    assert.equal(vals.get('vehicle'),'');
    assert.equal(vals.get('message'),'');
    assert.match(form.elements.vehicle.placeholder, file===brz?/BRZ/:/GR86/);
    assert.doesNotMatch(form.textContent,/Return to checkout/i);
    if (file===thomas) {
      assert.equal(vals.get('build_source'),'Thomas’s 2024 GR86 / HKS turbo');
      assert.equal(new URL(link.href).searchParams.get('build'),'thomas-gr86');
    }
    if (expected===kit) assert.match(link.textContent,/HKS.*quote/i);
    form.elements.message.value='My own vehicle and goals';
    form.elements.platform.value='Standalone ECU / other';
    form.elements.platform.dispatchEvent(new w.Event('change',{bubbles:true}));
    assert.equal(form.elements.tuning_interest.value,'');
    assert.equal(form.elements.message.value,'My own vehicle and goals');
    assert.equal(new w.FormData(form).has('service'),false);
  });
}

test('a deliberate FA24 single-fuel package review keeps its service selection',t=>{
  const [w,form]=openShop(t,site+'shop.html?service=ecutek-fa24-boosted-single#request');
  assert.equal(new w.FormData(form).get('service'),'ecutek-fa24-boosted-single');
});
