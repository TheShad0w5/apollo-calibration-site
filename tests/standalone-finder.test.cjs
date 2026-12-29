// Real Shop scripts in page order. No resources are loaded and nothing is submitted.
const fs=require('node:fs'), assert=require('node:assert/strict'), {test}=require('node:test');
const {JSDOM}=require('jsdom');
const shop=fs.readFileSync('retail/shop.html','utf8');
const platforms={link:'Link ECU',haltech:'Haltech',motec:'MoTeC',emtron:'Emtron',maxxecu:'MaxxECU',standalone:'Standalone ECU / other'};
const query=(brand='link',job='new',fuel='flex')=>'finder=1&finder_vehicle=ej&finder_platform='+brand+'&finder_job='+job+'&finder_fuel='+fuel;
function visit(t,search=query(),hash='request'){
 const {window:w}=new JSDOM(shop,{url:'https://www.tunedbykeith.com/shop.html?'+search+'#'+hash,runScripts:'outside-only',pretendToBeVisual:true});
 t.after(()=>w.close());
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.matchMedia=()=>({matches:false,addEventListener(){}});
 w.fetch=()=>assert.fail('Unexpected request');
 const d=w.document,form=d.getElementById('tune-intake');
 for(const el of d.querySelectorAll('script[src]')){
  const src=new URL(el.src);
  if(src.origin===w.location.origin)w.eval(fs.readFileSync('retail'+src.pathname,'utf8'));
 }
 const fields=form.elements;
 function change(name,value) {
  fields[name].value=value;
  fields[name].dispatchEvent(new w.Event('change',{bubbles:true}));
 }
 return {form,fields,change,summary:d.getElementById('inquiry-selection'),section:d.getElementById('finder-handoff'),
  text:d.getElementById('finder-selections'),edit(value){const field=d.getElementById('finder-selections');field.value=value;field.dispatchEvent(new w.Event('input',{bubbles:true}));},
  remove(){d.querySelector('#finder-handoff button').click();},data:()=>new w.FormData(form)};
}
test('standalone finders populate editable service, ECU and summary and leave the vehicle blank',t=>{
 for(const [id,expected] of Object.entries(platforms)){
  const {fields,summary,section,data,form}=visit(t,query(id)+'&utm_source=google');
  assert.equal(fields.platform.value,expected,id);
  assert.equal(fields.tuning_interest.value,'Standalone flex fuel — project review',id);
  assert.equal(fields.platform.disabled,false);
  assert.equal(fields.tuning_interest.disabled,false);
  assert.equal(fields.vehicle.value,'');
  assert(summary.textContent.includes(expected)&&summary.textContent.includes(fields.tuning_interest.value));
  assert(section.hasAttribute('data-standalone-review'));
  assert.equal(form.lastElementChild,form.querySelector('.inquiry-purchase-path'));
  assert.match(form.ownerDocument.querySelector('#request h2').textContent,/project review/i);
  assert.equal(section.nextElementSibling,form.querySelector('.inquiry-details'));
  assert.equal(form.querySelector('.inquiry-details').open,true);
  assert.equal(data().get('platform'),expected);
  assert.equal(data().get('service_finder_selections').split('\n').length,4);
  assert.equal(data().has('service'),false);
 }
});
test('job drives scope while undecided fuel and custom jobs retain review',t=>{
 for(const [job,fuel,scope] of [['new','single','single fuel'],['base','unsure','startup map'],['retune','flex','retune'],['new','unsure','ECU tuning'],['project','flex','ECU tuning']]){
  const {fields}=visit(t,query('haltech',job,fuel));
  assert(fields.tuning_interest.value.startsWith('Standalone '+scope+' —'),job+' '+fuel);
 }
});
test('editing or removing suggestions clears only generated values and keeps customer input',t=>{
 for(const mode of ['edit','remove']){
  const x=visit(t,query('standalone'));
  x.fields.vehicle.value='My vehicle';
  x.fields.message.value='Question about setup';
  x[mode]('My own details');
  assert.equal(x.data().get('service_finder_selections'),mode==='edit'?'My own details':null);
  assert.equal(x.fields.platform.value,'');
  assert.equal(x.fields.tuning_interest.value,'');
  assert.equal(x.summary.textContent,'');
  assert.equal(x.fields.vehicle.value,'My vehicle');
  assert.equal(x.fields.message.value,'Question about setup');
 }
});
test('customer selections override the finder without sending obsolete details',t=>{
 const a=visit(t);
 a.change('platform','MoTeC');
 assert.equal(a.fields.platform.value,'MoTeC');
 assert.equal(a.fields.tuning_interest.value,'');
 assert.equal(a.data().has('service_finder_selections'),false);
 a.edit('Customer reviewed these details.');
 assert.equal(a.fields.platform.value,'MoTeC');
 assert.equal(a.fields.tuning_interest.value,'');
 assert.equal(a.data().get('service_finder_selections'),'Customer reviewed these details.');
 a.remove();
 assert.equal(a.fields.platform.value,'MoTeC');
 const b=visit(t),selected='ECU & datalog troubleshooting — individual quote';
 b.change('tuning_interest',selected);
 assert.equal(b.fields.platform.value,'');
 assert.equal(b.data().has('service_finder_selections'),false);
 b.remove();
 assert.equal(b.fields.platform.value,'');
 assert.equal(b.fields.tuning_interest.value,selected);
 assert(b.summary.textContent.includes(selected));
 const c=visit(t);
 c.change('platform','COBB Accessport');
 c.change('tuning_interest','Single-fuel AP tune — $400');
 c.remove();
 assert.equal(c.fields.platform.value,'COBB Accessport');
 assert.equal(c.fields.tuning_interest.value,'Single-fuel AP tune — $400');
 const shortcut=visit(t);
 const link=shortcut.form.ownerDocument.querySelector('[data-ecu-package]');
 link.addEventListener('click',e=>e.preventDefault(),{once:true});
 link.click();
 assert.equal(shortcut.data().has('service_finder_selections'),false);
 assert.match(shortcut.fields.tuning_interest.value,/ECU sales/);
});
test('invalid, duplicate and mixed finder requests do not prefill standalone fields',t=>{
 const valid=query('standalone');
 for(const suffix of ['&finder=1','&finder_job=base','&finder_platform=link','&finder_vehicle=ej','&finder_fuel=single',
   '&service=','&platform=','&equipment=check','&hardware_option=ecu-only','&vehicle=Toyota','&build=link-wrx',
   '&standalone_scope=setup','&setup_review=brz-86','&feature=traction-control']){
  const x=visit(t,valid+suffix);
  assert.equal(x.section,null,suffix);
  assert.equal(x.fields.tuning_interest.value,'',suffix);
  assert.equal(x.fields.platform.value,'',suffix);
 }
 for(const src of [valid.replace('=ej','=unknown'),valid.replace('=flex','=bogus'),valid.replace('=new','=bad'),valid.replace('&finder_vehicle=ej','')]){
  const x=visit(t,src);
  assert.equal(x.section,null);
  assert.equal(x.fields.tuning_interest.value,'');
  assert.equal(x.fields.platform.value,'');
 }
 assert.equal(visit(t,valid,'service-menu').section,null);
 const fromService=visit(t,valid+'&service=ap-flex');
 assert.equal(fromService.section,null);
 assert.match(fromService.fields.tuning_interest.value,/Flex-fuel AP tune/);
});
test('ordinary finder choices stay editable without standalone suggestions',t=>{
 const x=visit(t,query('ap'));
 assert(x.section && !x.section.hasAttribute('data-standalone-review'));
 assert.equal(x.form.lastElementChild,x.form.querySelector('.inquiry-purchase-path'));
 assert.match(x.form.ownerDocument.querySelector('#request h2').textContent,/Check your setup/);
 x.remove();
 assert.doesNotMatch(x.form.ownerDocument.querySelector('#request h2').textContent,/Check your setup/);
 assert.equal(x.fields.platform.value,'');
 assert.equal(x.fields.tuning_interest.value,'');
 assert.match(x.text.value,/COBB Accessport/);
 const explicit=visit(t,'service=standalone-project&standalone_scope=startup&platform=Link%20ECU');
 assert.match(explicit.fields.tuning_interest.value,/startup map/);
 assert.equal(explicit.fields.platform.value,'Link ECU');
});
