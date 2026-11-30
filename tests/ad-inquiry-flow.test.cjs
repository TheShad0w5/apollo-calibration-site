'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {test} = require('node:test');
const root = path.join(__dirname, '../retail');
const pages = ['subaru-wrx-sti-tuning.html', '2022-plus-wrx-etuning.html',
  '2015-2021-wrx-etuning.html', 'ej-wrx-sti-etuning.html'];

for (const name of pages) test(name + ': immediate inquiry and intact purchase/form routes', () => {
  const html = fs.readFileSync(path.join(root, name), 'utf8');
  const sections = [...html.matchAll(/<section\b[^>]*>/g)].map(m => m[0]);
  assert.match(sections[0], /subaru-offer-hero/);
  assert.match(sections[1], /quick-inquiry/);
  assert.equal((html.match(/id="inquiry-form"/g) || []).length, 1);
  const form = html.match(/<form id="inquiry-form"[\s\S]*?<\/form>/)[0];
  assert.match(form, /action="https:\/\/formsubmit.co\/keith@tunedbykeith.com" method="POST"/);
  for (const field of ['name', 'email', 'vehicle', 'message']) {
    assert.match(form, new RegExp('<(?:input|textarea)[^>]*name="' + field + '"[^>]*required'));
  }
  assert.match(form, /name="_honey" tabindex="-1" autocomplete="off"/);
  assert.match(form, /name="_next" value="https:\/\/www.tunedbykeith.com\/inquiry-received.html"/);
  assert.doesNotMatch(form, /name="_captcha" value="false"/);
  assert.match(form, /inputmode="email" autocapitalize="none" spellcheck="false"/);
  assert.match(form, /<details class="inquiry-optional">[\s\S]*name="reported_source"[\s\S]*<\/details>/);
  assert.match(html, /href="\/checkout\?service=ap-single#setup"/);
  assert.match(html, /href="\/checkout\?service=ap-flex#setup"/);
  assert.match(html, /site-polish\.css\?v=20261129-inquiry/);
  assert.match(html, /Complete the secure verification step after clicking Send/);
});

test('mobile controls are readable and changes stay within Subaru landing pages', () => {
  const css = fs.readFileSync(path.join(root, 'site-polish.css'), 'utf8');
  const changed = css.slice(css.indexOf('/* Subaru ad visitors'));
  assert.match(changed, /font-size: 1rem; min-height: 48px/);
  assert.match(changed, /button\[type="submit"\].*width: 100%; min-height: 52px/);
  assert.doesNotMatch(changed, /(?:^|[;{\s])position:\s*fixed|(?:^|[;{\s])order:\s*\d/);
});
