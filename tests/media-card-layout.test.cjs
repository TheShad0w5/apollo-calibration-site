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
const story=new JSDOM(fs.readFileSync('retail/rocket-bunny-frs.html','utf8')).window.document;
assert.equal(story.querySelectorAll('main img[src^="/assets/builds/rocket-bunny-frs-"]').length,3,'FR-S story must display its verified photos directly');
assert.equal(story.querySelectorAll('main img[src*="rocket-bunny-brz"],main img[src*="hks-supercharged-brz"]').length,0,'Do not substitute BRZ photographs for this FR-S');
assert(story.querySelector('main .rocket-opening a[href="#build-details"]'),'Primary story action stays on the site');
assert(d.querySelector('.platform-grid #rocket-bunny-frs img'),'FR-S remains visible in the photo collection');
for(const file of ['media.html','build-examples.html']){
 const page=new JSDOM(fs.readFileSync('retail/'+file,'utf8')).window.document;
 const cards=[...page.querySelectorAll('.platform-grid > .platform-card')];
 assert.equal(cards.length,3,file+' must retain all three platform builds');
 for(const card of cards)assert(card.querySelector(':scope > .platform-image > img'),file+': '+card.id+' must use the same photo-card structure');
}
console.log('Media stories share grid cards; text-only exceptions remain out of photo collections');
