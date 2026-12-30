// Exercise the deployed page scripts in document order, without loading external resources.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const base = 'https://www.tunedbykeith.com';
const read = route => fs.readFileSync(path.join(__dirname, '../retail', route), 'utf8');
function page(t, route) {
  const url = new URL(route, base);
  const { window: w } = new JSDOM(read(url.pathname === '/' ? 'index.html' : url.pathname),
    { url: url.href, runScripts: 'outside-only' });
  t.after(() => w.close());
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.matchMedia = () => ({ matches: false, addEventListener() {} });
  const d = w.document;
  for (const script of d.querySelectorAll('script[src]')) {
    const src = new URL(script.src);
    if (src.origin === base && src.pathname !== '/site-measurement.js') w.eval(read(src.pathname));
  }
  d.dispatchEvent(new w.Event('DOMContentLoaded'));
  const form = d.querySelector('form[data-workspace-inquiry]');
  assert.ok(form, route);
  return form;
}

function purchase(form, first = false) {
  const boxes = form.querySelectorAll('.inquiry-purchase-path');
  assert.equal(boxes.length, 1);
  const submit = form.querySelector('[type="submit"]');
  assert.ok(submit);
  // Compare with actual controls. Hidden tracking fields or a status node may follow.
  const [left, right] = first ? [boxes[0], form.elements.name] : [submit, boxes[0]];
  assert.ok(left.compareDocumentPosition(right) & form.ownerDocument.defaultView.Node.DOCUMENT_POSITION_FOLLOWING,
    form.ownerDocument.location.href);
  return boxes[0].querySelector('a.button');
}

test('plain, campaign and same-page requests put questions before the optional shop link', t => {
  for (const url of ['/shop.html#request', '/shop.html?utm_source=google&utm_medium=cpc&gclid=test#request',
    '/shop.html?utm_source=chatgpt&utm_medium=paid#request', '/shop.html#service-menu']) {
    const form = page(t, url), w = form.ownerDocument.defaultView;
    const fields = form.elements;
    fields.message.value = 'Keep my question';
    if (w.location.hash === '#service-menu') {
      const local = form.ownerDocument.querySelector('a[href="#request"][data-ecu-package]');
      assert.ok(local);
      local.addEventListener('click', e => e.preventDefault());
      local.click();
      w.location.hash = 'request';
      w.dispatchEvent(new w.HashChangeEvent('hashchange'));
      assert.match(fields.tuning_interest.value, /^ECU sales/);
    } else {
      assert.equal(fields.tuning_interest.value, '');
    }
    assert.equal(purchase(form).getAttribute('href'), '/shop.html#service-menu');
    assert.equal(fields.message.value, 'Keep my question');
    assert.equal(fields.vehicle.value, '');
  }
});

test('Porsche and homepage session reviews keep service and build context', t => {
  for (const [key, service] of [['dyno','Dyno tuning'], ['shop','Host a shop dyno day'], ['travel','Worldwide travel tuning']]) {
    const form = page(t, '/?session=' + key + '#contact');
    assert.equal(form.elements.service.value, service);
    assert.equal(purchase(form).getAttribute('href'), '/shop.html#service-menu');
  }
  for (const query of ['', '?build=911-cobb']) {
    const form = page(t, '/porsche-tuning.html' + query + '#inquiry-form');
    assert.equal(purchase(form).getAttribute('href'), '/shop.html#service-menu');
    if (query) assert.match(form.elements.build_source.value, /911/);
  }
});

test('build inquiries retain context, editable fields and a secondary buy path', t => {
  for (const [query, build, ecu] of [
    ['service=standalone&platform=Haltech&build=juan-sti', /Juan/, 'Haltech'],
    ['service=cobb&build=jaycee-focus-rs', /Jaycee/, 'COBB Accessport'],
    ['service=cobb&platform=COBB&build=mary-legacy-specb', /Legacy/, 'COBB Accessport'],
    ['service=standalone-project&platform=Emtron&build=rocket-bunny-frs', /Rocket Bunny/, 'Emtron'],
    ['build=mary-q60', /Q60/, '']
  ]) {
    const form = page(t, '/shop.html?' + query + '#request');
    assert.match(form.elements.build_source.value, build);
    assert.equal(form.elements.vehicle.value, '');
    assert.equal(form.elements.platform.value, ecu);
    assert.equal(purchase(form).getAttribute('href'), '/shop.html#service-menu');
    assert.equal(form.querySelector('input[name=service]:enabled'), null);
  }
});

test('a manual priced choice keeps its checkout link and drops it on ECU conflict', t => {
  const form = page(t, '/shop.html#request'), w = form.ownerDocument.defaultView;
  const { tuning_interest, platform } = form.elements;
  tuning_interest.value = 'Flex-fuel AP tune — $600';
  tuning_interest.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.equal(purchase(form).getAttribute('href'), '/checkout?service=ap-flex#setup');
  platform.value = 'Link ECU';
  platform.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.equal(purchase(form).getAttribute('href'), '/shop.html#service-menu');
});

test('existing checkout returns, conflicting intents and dedicated review routes stay independent', t => {
  for (const sku of ['base-map', 'ap-single', 'ap-flex-retune', 'ecutek-fa20-na']) {
    const platform = sku.startsWith('ap-') ? '&platform=COBB%20Accessport' : '';
    const form = page(t, '/shop.html?service=' + sku + platform + '#request');
    assert.equal(purchase(form, true).getAttribute('href'), '/checkout?service=' + sku + '#setup');
  }
  for (const query of ['service=cobb&service=ap-single&build=jaycee-focus-rs',
    'service=standalone&build=unknown','service=ap-single&build=juan-sti']) {
    purchase(page(t, '/shop.html?' + query + '#request'), true);
  }
  for (const query of ['setup_review=brz-86', 'service=diagnostic-support', 'platform=Link%20ECU']) {
    const form = page(t, '/shop.html?' + query + '#request');
    assert.equal(purchase(form).getAttribute('href'), '/shop.html#service-menu');
  }
  for (const route of ['/subaru-wrx-sti-tuning.html', '/2022-plus-wrx-etuning.html', '/honda-tuning.html', '/business-support.html']) {
    assert.equal(page(t, route).querySelector('.inquiry-purchase-path'), null, route);
  }
});
