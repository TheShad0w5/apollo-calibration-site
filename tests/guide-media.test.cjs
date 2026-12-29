// Run from the repository root with jsdom. No assets are fetched.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const site = 'https://www.tunedbykeith.com';

function page(t, path) {
  const { window } = new JSDOM(fs.readFileSync('retail/' + path, 'utf8'), { url: site + '/' + path });
  t.after(() => window.close());
  return window.document;
}

function checkLocalAsset(url) {
  const asset = new URL(url);
  assert.equal(asset.origin, site);
  assert.ok(fs.statSync('retail' + asset.pathname).size > 0);
}

function checkPreview(d, width, height) {
  const meta = name => d.querySelector('meta[property="og:image' + name + '"]').content;
  checkLocalAsset(meta(''));
  assert.equal(meta(''), d.querySelector('meta[name="twitter:image"]').content);
  assert.equal(meta(':alt'), d.querySelector('meta[name="twitter:image:alt"]').content);
  assert.deepEqual([Number(meta(':width')), Number(meta(':height'))], [width, height]);
}

for (const file of fs.readdirSync('retail/knowledge').filter(f => f.endsWith('.html'))) {
  test(file + ' article references a visible guide photo', t => {
    const d = page(t, 'knowledge/' + file);
    const articles = [...d.querySelectorAll('script[type="application/ld+json"]')].flatMap(el => {
      const entry = JSON.parse(el.textContent);
      return entry['@graph'] || entry;
    }).filter(el => el['@type'] === 'TechArticle');
    assert.equal(articles.length, 1);
    const url = articles[0].image;
    const photo = [...d.querySelectorAll('main img[alt]')].find(img => img.src === url);
    assert.ok(photo && photo.alt.trim());
    if (new URL(url).origin === site) checkLocalAsset(url);
    if (file === 'ecutek.html') {
      assert.deepEqual([photo.width, photo.height], [1600, 450]);
      // The wide banner loses the device in a centered crop. Keep the branded preview.
      checkPreview(d, 2033, 774);
    } else if (file === 'cobb-accessport.html') {
      assert.deepEqual([photo.width, photo.height], [1556, 1556]);
      checkPreview(d, 1556, 1556);
    }
  });
}

test('David’s STI hero uses the portrait instead of letterboxed landscape cards', t => {
  const d = page(t, 'david-2004-sti-link-build.html');
  const photo = d.querySelector('main .david-portrait img');
  assert.equal(photo.src, d.querySelector('main video.david-video').poster);
  assert.equal(photo.src, d.querySelector('meta[property="og:image"]').content);
  assert.deepEqual([photo.width, photo.height], [720, 1280]);
  assert.equal(photo.srcset, '');
  assert.equal(photo.sizes, '');
  checkPreview(d, 720, 1280);
});
