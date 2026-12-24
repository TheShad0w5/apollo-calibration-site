// Offline. Run from the repository root with jsdom installed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

const site = 'https://www.tunedbykeith.com';
const shop = fs.readFileSync('retail/shop.html', 'utf8');
const guides = {motec:'MoTeC', emtron:'Emtron', haltech:'Haltech', 'link-ecu':'Link ECU', maxxecu:'MaxxECU'};
function openShop(url) {
  const { window: w } = new JSDOM(shop, {url, runScripts:'outside-only', pretendToBeVisual:true});
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.matchMedia = () => ({matches:false, addEventListener() {}});
  const scripts = [...w.document.querySelectorAll('script[src]')].map(el => new URL(el.src).pathname);
  for (const path of scripts) {
    if (['/ask-keith.js', '/tune-intake.js', '/finder-handoff.js', '/site-journeys.js',
         '/tuning-inquiry.js', '/setup-review.js'].includes(path)) {
      w.eval(fs.readFileSync('retail' + path, 'utf8'));
    }
  }
  return w;
}

for (const [slug, name] of Object.entries(guides)) {
  const file = '/knowledge/' + slug + '.html';
  const guide = new JSDOM(fs.readFileSync('retail' + file, 'utf8'), {url:site + file});
  const main = guide.window.document.querySelector('main');
  assert.match(main.textContent, /form takes text only/i, slug);
  const links = [...main.querySelectorAll('a[href*="/shop.html?"][href$="#request"]')];
  assert.equal(links.length, 2, slug);
  for (const link of links) {
    const url = new URL(link.href);
    assert.equal(url.origin + url.pathname, site + '/shop.html');
    assert.deepEqual([...url.searchParams], [['platform', name]]);
    const w = openShop(url.href);
    try {
      const d = w.document, form = d.getElementById('tune-intake');
      const fields = form.elements, title = d.querySelector('#request > div > h2');
      const box = form.querySelector('.inquiry-purchase-path');
      assert.equal(title.textContent, 'Plan your ' + name + ' project');
      assert.match(title.previousElementSibling.textContent, /NO PAYMENT REQUIRED/);
      assert.equal(fields.platform.value, name);
      assert.equal(fields.platform.disabled, false);
      assert.equal(fields.tuning_interest.value, '');
      assert.equal(form.querySelector('input[type=file],input[name=service]:enabled'), null);
      assert.equal(form.lastElementChild, box);
      assert.ok(box);
      fields.message.value = 'Please check this setup.';
      fields.platform.value = name === 'MoTeC' ? 'Link ECU' : 'MoTeC';
      fields.platform.dispatchEvent(new w.Event('change', {bubbles:true}));
      assert.notEqual(title.textContent, 'Plan your ' + name + ' project');
      assert.notEqual(form.lastElementChild, box);
      assert.equal(fields.message.value, 'Please check this setup.');
      assert.equal(fields.platform.value, name === 'MoTeC' ? 'Link ECU' : 'MoTeC');
    } finally { w.close(); }
  }
  guide.window.close();
}
for (const suffix of ['?service=standalone&platform=MaxxECU#request', '?platform=MaxxECU&platform=MoTeC#request', '?platform=MaxxECU#service-menu', '#request']) {
  const w = openShop(site + '/shop.html' + suffix);
  assert.doesNotMatch(w.document.querySelector('#request > div > h2').textContent, /^Plan your/);
  w.close();
}
console.log('PASS: 10 ECU guide links, editable platform, retained message and four generic or legacy paths.');
