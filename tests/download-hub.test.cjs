// Run from the repository root with jsdom. No requests or form submissions.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const site = 'https://www.tunedbykeith.com';
const hub = 'downloads/index.html';
const remote = 'https://tbk-store-production.keith-787.workers.dev/guides/';
const logging = '/accessport-flashing-datalogging-guide.html';
const prep = '/prepare-for-tuning-consultation.html';
const guides = [
  [logging + '#ej', remote + 'Tuned_By_Keith_EJ_Remote_Tuning_Guide.pdf?download=1'],
  [logging + '#fa20', remote + 'Tuned_By_Keith_FA20_Remote_Tuning_Guide.pdf?download=1'],
  [logging + '#fa24'],
  ['/knowledge/ecutek.html'],
  [prep + '#vehicle-checklist', '/downloads/vehicle-tuning-readiness-checklist.pdf'],
  [prep + '#subaru-logging', '/downloads/subaru-datalogging-guide.pdf'],
  [prep + '#etuning-process', '/downloads/subaru-etuning-process.pdf']
];

function page(t, file = hub) {
  const url = site + '/' + (file === hub ? 'downloads/' : file);
  const { window } = new JSDOM(fs.readFileSync('retail/' + file, 'utf8'), { url });
  t.after(() => window.close());
  return window.document;
}

function visibleLinks(card) {
  return [...card.querySelectorAll('a[href]')].filter(a =>
    a.textContent.trim() && !a.closest('[hidden], [aria-hidden="true"], details:not([open])')
  ).map(a => a.href);
}

test('guide sections have distinct anchors and precede the startup image', t => {
  const d = page(t);
  for (const id of ['vehicle-guides', 'guides-title', 'session-guides', 'accessport-startup']) {
    assert.equal(d.querySelectorAll('#' + id).length, 1, id);
  }
  const section = d.querySelector('main section#vehicle-guides');
  assert.ok(section?.querySelector('h2#guides-title'));
  assert.equal(section.querySelectorAll('.vehicle-guides article').length, 4);
  assert.ok(d.querySelector('main h2#session-guides'));
  assert.equal(d.querySelectorAll('main .session-guides article').length, 3);
  const image = d.getElementById('accessport-startup');
  for (const card of d.querySelectorAll('main .vehicle-guides article, main .session-guides article')) {
    assert.ok(card.compareDocumentPosition(image) & d.defaultView.Node.DOCUMENT_POSITION_FOLLOWING);
  }
});

test('the seven visible cards retain their web guides, five PDFs and separate startup PNG', t => {
  const d = page(t);
  const cards = [...d.querySelectorAll('main .vehicle-guides article, main .session-guides article')];
  assert.equal(cards.length, guides.length);
  guides.forEach((paths, i) => {
    const links = visibleLinks(cards[i]);
    for (const path of paths) {
      const url = new URL(path, site);
      assert.ok(links.includes(url.href), path);
      if (url.origin === site) assert.ok(fs.statSync('retail' + url.pathname).size > 0);
    }
  });
  const pdfs = [...d.querySelectorAll('main a[href]')].filter(a => a.pathname.endsWith('.pdf'));
  assert.equal(pdfs.length, 5);
  const png = '/downloads/Tuned-By-Keith-Accessport-V3.png';
  assert.ok(d.querySelector('#accessport-startup a[download][href="' + png + '"]'));
  assert.ok(fs.statSync('retail' + png).size > 0);
});

test('the guide collection describes the visible cards in order', t => {
  const d = page(t);
  const entries = [...d.querySelectorAll('script[type="application/ld+json"]')].flatMap(el => {
    const schema = JSON.parse(el.textContent);
    return schema['@graph'] || schema;
  });
  const collections = entries.filter(item => item['@type'] === 'CollectionPage');
  assert.equal(collections.length, 1);
  const list = collections[0].mainEntity;
  assert.equal(list['@type'], 'ItemList');
  const cards = [...d.querySelectorAll('main .vehicle-guides article, main .session-guides article')];
  assert.equal(list.itemListElement.length, guides.length);
  list.itemListElement.forEach((entry, i) => {
    assert.equal(entry['@type'], 'ListItem');
    assert.equal(entry.position, i + 1);
    assert.ok(typeof entry.name === 'string' && entry.name.trim());
    assert.ok(visibleLinks(cards[i]).includes(entry.url), 'Expected absolute card URL at position ' + (i + 1));
  });
});

for (const file of ['ej-wrx-sti-etuning.html', '2015-2021-wrx-etuning.html', '2022-plus-wrx-etuning.html']) {
  test(file + ' links directly to the guide hub and retains preparation help', t => {
    const d = page(t, file);
    const links = [...d.querySelectorAll('main a[href]')].filter(a => a.origin === site && a.textContent.trim());
    assert.ok(links.some(a => a.pathname === '/downloads/' && ['#vehicle-guides', '#session-guides'].includes(a.hash)));
    assert.ok(links.some(a => a.pathname === prep));
  });
}
