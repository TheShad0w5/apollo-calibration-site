import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {inquiriesJs} from '../worker/inquiries.mjs';
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.events={};this.textContent='';this.hidden=false;this.disabled=false;}
 append(...values){for(const value of values){if(value instanceof Element)value.parent=this;this.children.push(value);}}
 setAttribute(name,value){this[name]=value;}
 addEventListener(name,f){this.events[name]=f;}
 replaceWith(next){const siblings=this.parent.children;next.parent=this.parent;siblings[siblings.indexOf(this)]=next;}
 focus(){this.focused=true;}
 elements(){return [this,...this.children.filter(c=>c instanceof Element).flatMap(x=>x.elements())];}
 querySelector(s){assert.equal(s,'[data-lead-review]');return this.elements().find(x=>Object.hasOwn(x.dataset,'leadReview'));}
 visibleText(){return this.hidden?'':this.textContent+this.children.map(c=>c instanceof Element?c.visibleText():c).join(' ');}
 find(text){return this.elements().find(x=>x.textContent===text);}
}
const sample=()=>({id:'test',details:{email:'example@example.invalid'}});
function run(fetch){
 const document={createElement:t=>new Element(t),createTextNode:s=>s};
 const context=vm.createContext({document,fetch,encodeURIComponent});
 vm.runInContext(inquiriesJs.slice(0,inquiriesJs.indexOf("$('#inquiry-login').addEventListener")),context);
 return vm.runInContext('renderLeadReview',context);
}
test('checks require both decisions; save stays on card and distinguishes no email and no analytics',async()=>{
 const requests=[],inquiry=sample(),item=new Element('article');
 const render=run(async(url,init)=>{requests.push([url,JSON.parse(init.body)]);return {ok:true,json:async()=>({state:'qualified',reviewed_at:1760000000,reporting:'excluded'})};});
 render(item,inquiry);
 const first=item.querySelector('[data-lead-review]'),button=first.find('Mark qualified');
 assert.equal(button.disabled,true);
 const inputs=first.elements().filter(e=>e.tag==='input');
 inputs[0].checked=true;inputs[0].onchange();assert.equal(button.disabled,true);
 inputs[1].checked=true;inputs[1].onchange();assert.equal(button.disabled,false);
 await button.events.click();
 assert.deepEqual(requests,[['/admin/inquiries/test/review',{state:'qualified',human:true,relevant:true}]]);
 assert.equal(item.children.length,1);
 const next=item.querySelector('[data-lead-review]');
 assert.equal(next.find('Lead review: Qualified').focused,true);
 assert.match(next.visibleText(),/Review saved.*No customer email.*No event sent.*eligible consented tracking/s);
 assert.match(next.visibleText(),/follow up with the customer/);
 assert.doesNotMatch(next.visibleText(),/I verified this is a real person/);
 const reloaded=new Element('article');render(reloaded,inquiry);
 assert.match(reloaded.visibleText(),/No GA4 event send is recorded/);
});
test('corrections retain accepted analytics history, archived inquiries cannot be reviewed',async()=>{
 const item=new Element('article'),inquiry={...sample(),review_state:'qualified',qualified_reporting:'accepted'};
 const render=run(async()=>({ok:true,json:async()=>({state:'not_qualified',reporting:'not_sent'})}));
 render(item,inquiry);item.find('Change review').events.click();await item.find('Not a suitable lead').events.click();
 assert.match(item.visibleText(),/Not a fit.*GA4 received.*does not retract.*no reply needed/s);
 const archived=new Element('article');render(archived,{...inquiry,archived_at:'2026-12-15'});
 assert.equal(archived.find('Change review'),undefined);
 assert.match(archived.visibleText(),/restore this inquiry/);
});
test('a failed save does not replace the card or claim it was saved',async()=>{
 const item=new Element('article');
 const render=run(async()=>({ok:false,json:async()=>({error:'Save failed.'})}));
 render(item,sample());await item.find('Mark as spam').events.click();
 assert.match(item.visibleText(),/Needs review.*Save failed/s);assert.doesNotMatch(item.visibleText(),/Review saved/);
});

test('new email quotes the original inquiry without claiming to be an existing thread',()=>{
 const maker=vm.runInNewContext(inquiriesJs.slice(0,inquiriesJs.indexOf("$('#inquiry-login').addEventListener"))+'\ninquiryComposer',{document:{createElement:t=>new Element(t)},encodeURIComponent});
 const panel=maker({details:{name:'Synthetic customer',email:'test@example.invalid',vehicle:'2022 WRX',message:'Is an Atlas tune safe on a stock car?'}});
 const link=panel.find('Start email with inquiry');
 assert.match(link.href,/^mailto:test%40example.invalid\?/);
 assert.match(decodeURIComponent(link.href),/> Is an Atlas tune safe on a stock car\?/);
 assert.doesNotMatch(decodeURIComponent(link.href),/subject=Re:/);
 assert.match(panel.visibleText(),/find that conversation in your mail app/);
 assert.ok(panel.find('Copy full inquiry'));
});
