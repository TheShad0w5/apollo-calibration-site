'use strict';
const fs = require('node:fs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const origin = 'https://www.tunedbykeith.com';
const read = file => fs.readFileSync('retail/'+file,'utf8');
const url = origin+'/knowledge/cobb-accessport.html';
const doc = new JSDOM(read('knowledge/cobb-accessport.html'), {url}).window.document;

test('first two COBB guide choices cover supported makes and checking a used handheld', () => {
  const links = [...doc.querySelectorAll('main .ecu-guide-hero a')];
  assert.deepEqual(links.slice(0,2).map(a => a.getAttribute('href')), [
    '/cobb-custom-tuning.html#supported-vehicles', '#used-accessport'
  ]);
  assert.match(links[2].textContent, /Subaru/);
  const catalog = new JSDOM(read('cobb-custom-tuning.html')).window.document;
  assert.ok(catalog.querySelector('#supported-vehicles'));
  const used = doc.querySelector('#used-accessport');
  assert.match(used.textContent, /Part number/);
  assert.match(used.textContent, /Installed state/);
  assert.ok(used.querySelector('a[href="#software-and-logging"]'));
  const software=doc.querySelector('#software-and-logging');
  assert.ok(software.querySelector('a[href="https://www.cobbtuning.com/products/accessport-manager"]'));
  assert.ok(software.querySelector('a[href="/accessport-flashing-datalogging-guide.html"]'));
  assert.ok(software.querySelector('a[href="/virtual-dyno.html"]'));
});

test('guide metadata and structured article agree on the page, headline and summary', () => {
  const article = [...doc.querySelectorAll('script[type="application/ld+json"]')]
    .map(s => JSON.parse(s.textContent)).find(s => s['@type']==='TechArticle');
  assert.equal(article.mainEntityOfPage, url);
  assert.equal(doc.querySelector('link[rel="canonical"]').href,url);
  assert.equal(article.headline,doc.querySelector('h1').textContent);
  assert.equal(doc.title,doc.querySelector('[property="og:title"]').content);
  for (const selector of ['[name="description"]','[property="og:description"]']) {
    assert.equal(doc.querySelector(selector).content,article.description);
  }
  const sitemap = new JSDOM(read('sitemap.xml'),{contentType:'text/xml'}).window.document;
  const record = [...sitemap.getElementsByTagName('url')].find(n => n.querySelector('loc')?.textContent===url);
  assert.equal(record.querySelector('lastmod').textContent.slice(0,10), article.dateModified.slice(0,10));
});
