'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'../retail'),files=[];
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(p.endsWith('.html'))files.push(p);}}
walk(root);let checked=0;
for(const file of files){const html=fs.readFileSync(file,'utf8');for(const m of html.matchAll(/(?:href|src)="([^"]+)"/g)){let u=m[1];if(/^(?:https?:)?\/\//.test(u)||/^(?:mailto:|tel:|#|data:)/.test(u))continue;u=decodeURIComponent(u.split(/[?#]/)[0]);if(!u||u==='/checkout'||u.startsWith('/api/')||u.startsWith('/order')||u.startsWith('/admin'))continue;const target=u.startsWith('/')?path.join(root,u):path.resolve(path.dirname(file),u);assert.ok(fs.existsSync(target),path.relative(root,file)+' links to missing '+u);checked++;}}
const edited=['index.html','tuning-knowledge.html','understanding-map-sensor-scaling.html','understanding-boost-creep.html','boost-control-oscillation-explained.html','knowledge-base.html','standalone-ecu-support/index.html','speed-density-vs-maf.html','understanding-air-temp-sensor-placement.html','understanding-injector-characterization.html','understanding-transient-fueling.html','understanding-iat-compensation-strategy.html','understanding-fuel-pressure-control.html','understanding-volumetric-efficiency-modeling.html','how-to-build-a-stable-idle-calibration.html'];
for(const p of edited){
 const {window}=new JSDOM(fs.readFileSync(path.join(root,p),'utf8'));
 const doc=window.document;
 const ids=[...doc.querySelectorAll('[id]')].map(node=>node.id);
 assert.equal(ids.length,new Set(ids).size,p+' duplicate IDs');
 assert.equal(doc.querySelectorAll('h1').length,1,p+' H1');
 assert.equal(doc.querySelectorAll('link[rel~="canonical"]').length,1,p+' canonical');
 for(const script of doc.querySelectorAll('script[type="application/ld+json"]'))JSON.parse(script.textContent);
 // Inspect real links, not selector strings embedded in the library search script.
 for(const link of doc.querySelectorAll('[href^="#"]')){
  const id=decodeURIComponent(link.getAttribute('href').slice(1));
  if(id)assert.ok(doc.getElementById(id),p+' missing anchor '+id);
 }
 if(p==='knowledge-base.html'){
  const topics=[...doc.querySelectorAll('.library-topic-links a')].map(link=>link.getAttribute('href'));
  for(const group of doc.querySelectorAll('.resource-group'))assert.ok(topics.includes('#'+group.id),'No topic link for '+group.id);
 }
 window.close();
}
console.log(files.length+' HTML pages, '+checked+' local references and '+edited.length+' edited-page integrity checks passed');
