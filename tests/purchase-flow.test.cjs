'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM } = require('jsdom');
const read = name => readFileSync(join(__dirname, '../retail', name), 'utf8');
const doc = name => new JSDOM(read(name + '.html')).window.document;
const markup = d => JSON.parse(d.querySelector('script[type="application/ld+json"]').textContent);

test('put both next steps directly after pricing on all Subaru sales pages', () => {
  for (const name of ['2015-2021-wrx-etuning', '2022-plus-wrx-etuning', 'ej-wrx-sti-etuning', 'subaru-wrx-sti-tuning']) {
    const d = doc(name);
    const hero = d.querySelector('.purchase-hero');
    const actions = hero.querySelector('.landing-offer').nextElementSibling;
    assert.ok(actions.matches('.hero-actions'));
    assert.equal(actions.querySelectorAll('a').length, 2);
    assert.match(hero.textContent, /revision 1\b/);
    assert.match(hero.textContent, /Each file within one business day.+approve.+payment.+usable logs/);
    for (const a of actions.querySelectorAll('a')) assert.ok(d.querySelector(a.hash));
    if (name !== 'subaru-wrx-sti-tuning') {
      assert.match(d.body.textContent, /enter your vehicle, fuel and hardware details, then pay securely through QuickBooks/);
      assert.doesNotMatch(d.body.textContent, /pay through secure QuickBooks checkout, then provide/i);
    }
  }
});

test('EcuTek prices and links agree on both sales pages and in both sets of offers', () => {
  const shop = doc('shop'), brz = doc('ecutek-brz-tuning');
  const offers = markup(brz).offers;
  assert.equal(offers.length, 6);
  assert.equal(new Set(offers.map(o => o.url)).size, 6);
  assert.deepEqual(markup(shop)['@graph'].find(x => x.url === markup(brz).url).offers, offers);
  for (const o of offers) {
    const url = new URL(o.url);
    assert.equal(url.origin, 'https://www.tunedbykeith.com');
    assert.equal(url.pathname, '/checkout');
    assert.equal(url.hash, '#setup');
    assert.equal(o.priceCurrency, 'USD');
    const id = url.searchParams.get('service');
    assert.match(id, /^ecutek-fa(20|24)-(na|boosted-single|boosted-flex)$/);
    const link = 'a[href="' + url.pathname + url.search + url.hash + '"]';
    const card = shop.getElementById(id);
    assert.ok(card.querySelector(link));
    const price = text => text.match(/\$([\d,]+)/)[1].replaceAll(',', '');
    assert.equal(price(card.querySelector('.service-price').textContent), o.price);
    assert.equal(price(brz.querySelector(link).textContent), o.price);
  }
  assert.equal(brz.querySelectorAll('script[src^="/site-measurement.js"]').length, 1);
  assert.ok(brz.querySelector('.purchase-hero a[href="#generations"]'));
  assert.ok(brz.querySelector('.purchase-hero a[href="/shop.html?setup_review=brz-86#request"]'));
});

test('the public dyno stays discoverable and local with an explicit zoom option', () => {
  const d = doc('virtual-dyno'), url = d.querySelector('link[rel="canonical"]').href;
  const xml = new JSDOM(read('sitemap.xml'), {contentType:'text/xml'}).window.document;
  assert.equal([...xml.querySelectorAll('loc')].filter(e => e.textContent === url).length, 1);
  assert.ok(read('llms.txt').includes(url));
  assert.ok(d.querySelector('#vd-preview canvas'));
  assert.equal(d.querySelector('#vd-zoom').getAttribute('aria-controls'), 'vd-preview');
  assert.match(d.title, /2022\+ WRX.+COBB/);
  assert.ok(readFileSync(join(__dirname,'../retail',new URL(d.querySelector('meta[property="og:image"]').content).pathname)).length > 1000);
  assert.deepEqual([...d.querySelectorAll('script[src]')].map(s => s.src.split('?')[0]), ['/virtual-dyno-core.js','/virtual-dyno-ui.js']);
});

