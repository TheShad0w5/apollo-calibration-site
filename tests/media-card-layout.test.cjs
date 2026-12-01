const fs=require('fs'),assert=require('node:assert/strict');
const {JSDOM}=require('C:/Users/TheSh/Documents/Codex/2026-09-28/let/work/admin-unified/test-tools/node_modules/jsdom/lib/api.js');
const d=new JSDOM(fs.readFileSync('retail/media.html','utf8')).window.document;
for(const section of d.querySelectorAll('#featured-stories,#builds')){
 for(const card of section.querySelectorAll('article')){
  assert(card.matches('.full-build-grid > .full-build-card'),card.id+' must use the shared build grid');
  assert(card.querySelector('.portfolio-photo img,.portfolio-record'),card.id+' needs a photo or styled dyno record');
  assert(card.querySelector('.portfolio-copy .portfolio-story'),card.id+' needs the standard story link');
 }
}
assert.equal(d.querySelectorAll('.archive-story-note,.platform-card.is-text').length,0);
assert(d.querySelector('#build-story-directory a[href="/rocket-bunny-frs.html"]'));
console.log('Media stories share grid cards; text-only exceptions remain out of photo collections');
