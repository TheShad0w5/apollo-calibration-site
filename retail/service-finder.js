(function(){
'use strict';
const form=document.getElementById('service-finder'),out=document.getElementById('finder-result');if(!form||!out)return;
const choices={"job": ["new", "retune", "base", "project"], "vehicle": ["ej", "va", "vb", "brz-fa20", "brz-fa24", "gtr", "skyline", "infiniti", "vw", "audi", "ford", "porsche", "honda", "bmw", "mazda", "mitsubishi", "toyota", "other"], "platform": ["ap", "ecutek", "flashpro", "kpro", "s300", "atlas", "haltech", "link", "motec", "emtron", "maxxecu", "standalone", "other"], "fuel": ["single", "flex", "unsure"]};
const guides={ej:['EJ WRX / STI preparation','/ej-wrx-sti-etuning.html'],va:['2015–2021 WRX preparation','/2015-2021-wrx-etuning.html'],vb:['2022+ WRX preparation','/2022-plus-wrx-etuning.html'],porsche:['Porsche tuning','/porsche-tuning.html'],other:['Platform coverage','/cobb-custom-tuning.html']};
Object.assign(guides,{"gtr": ["Nissan R35 GT-R tuning", "/nissan-gtr-tuning.html"], "skyline": ["Skyline Haltech projects", "/skyline-haltech-tuning.html"], "infiniti": ["Historical Q60 project", "/mary-2018-infiniti-q60-red-sport.html"], "vw": ["Volkswagen tuning", "/volkswagen-tuning.html"], "audi": ["Audi tuning", "/audi-tuning.html"], "ford": ["Ford tuning", "/ford-tuning.html"], "honda": ["Honda & Acura tuning", "/honda-tuning.html"], "bmw": ["BMW \u00b7 supported COBB models", "/cobb-custom-tuning.html#make-bmw"], "mazda": ["Mazda Mazdaspeed3 / Mazdaspeed6", "/cobb-custom-tuning.html#make-mazda"], "mitsubishi": ["Mitsubishi Evo X", "/cobb-custom-tuning.html#make-mitsubishi"], "toyota": ["Toyota trucks / SUVs \u00b7 supported COBB models", "/cobb-custom-tuning.html#make-toyota"]});
const ecutekGuide=['EcuTek equipment and licensing','/knowledge/ecutek.html#ecu-connect-kits'];
const ecutekGenerations={'brz-fa20':'fa20','brz-fa24':'fa24'};
const prices={'ap-single':400,'ap-flex':600,'ap-single-retune':200,'ap-flex-retune':300};
function projectUrl(v){
 const params=new URLSearchParams({finder:'1'});
 for(const key of Object.keys(choices))params.set('finder_'+key,v[key]);
 return '/shop.html?'+params.toString()+'#request';
}
function result(v){
 if(v.vehicle==='infiniti'&&!['standalone','haltech','link','motec','emtron','maxxecu'].includes(v.platform))return {title:'VR30 EcuTek tuning is currently unavailable',body:'Q50 and Q60 VR30 EcuTek services are not currently offered. Historical project results do not establish present service availability. Choose an available service or use your existing order page for ongoing work.',href:'/shop.html#service-menu',cta:'See available services',guide:['Check VR30 service availability','/service-unavailable.html#vr30']};
 if(['standalone','haltech','link','motec','emtron','maxxecu'].includes(v.platform))return {title:v.job==='base'?'Standalone startup map · project review':v.job==='retune'?'Standalone retune · project review':v.job==='new'&&v.fuel==='single'?'Standalone tuning · from $500':v.job==='new'&&v.fuel==='flex'?'Standalone tuning · from $500':'Standalone project review',body:v.job==='base'?'File only for a supported, documented setup. Include any live first-start support you need in the project review. Review comes before payment.':v.job==='retune'?'For an eligible existing Keith calibration. Send your previous order and what changed.':v.job==='new'?'Project review is required to confirm scope and pricing before you commit. Include your ECU, engine, fuel and current running condition.':'Send your ECU, hardware, fuel and current running condition so Keith can quote the right work.',href:projectUrl(v),cta:'Request a project review',guide:['Standalone tuning and preparation','/standalone-ecu-tuning.html']};

 if(['flashpro','kpro','s300','atlas'].includes(v.platform)||(!['ej','va','vb','brz-fa20','brz-fa24'].includes(v.vehicle))){
  const guide=v.platform==='atlas'?['Atlas WRX preparation','/atlas-wrx-tuning.html']:['flashpro','kpro','s300'].includes(v.platform)?guides.honda:guides[v.vehicle];
  return {title:'Vehicle-specific tuning review',body:'Send your exact year, model, engine, tuning device, hardware and fuel. Keith confirms compatibility, scope and pricing before payment. The fixed Subaru Accessport packages do not set the price for this setup.',href:projectUrl(v),cta:'Request my setup review',guide};
 }
 const generation=Object.hasOwn(ecutekGenerations,v.vehicle)?ecutekGenerations[v.vehicle]:null;
 if(generation&&v.job==='new'&&['ecutek','other'].includes(v.platform)){
  const params=new URLSearchParams({generation});
  if(v.fuel==='flex')params.set('plan','boosted-flex');
  return {
   title:'EcuTek '+generation.toUpperCase()+' setup review',
   body:'Naturally aspirated: $400. Boosted single fuel: $600. Boosted flex fuel: $'+(generation==='fa24'?1500:750)+'. Choose the package for your hardware and fuel.',
   href:'https://tbk-store-production.keith-787.workers.dev/ecutek?'+params,
   cta:'Choose an EcuTek package',
   guide:ecutekGuide
  };
 }
 const guide=v.platform==='standalone'?['Standalone preparation','/standalone-ecu-tuning.html']:generation||v.platform==='ecutek'?ecutekGuide:guides[v.vehicle];
 if(v.platform==='ecutek'||(generation&&v.platform==='ap')){
  return {title:'Request a setup review.',body:'Send the exact year, engine, tuning device and what you need so Keith can confirm compatibility and scope.',href:projectUrl(v),cta:'Send setup details',guide};
 }
 if(v.job==='project'||v.platform==='other'||v.fuel==='unsure')return {title:'Start with a project review.',body:'This needs a little more detail before choosing a paid service. Your selections carry into the inquiry for you to check. Add the exact year and model, ECU or tuning tool, parts list, fuel and what you want the car to do.',href:projectUrl(v),cta:'Send project details',guide};
 if(v.job==='base')return {title:'Base map · $50',body:'A starting calibration for an approved setup, not a finished tune or clearance for full-load driving. Confirm the hardware and intended use before ordering.',href:'/checkout?service=base-map#setup',cta:'Buy $50 base map',guide};
 const key=v.platform+'-'+v.fuel+(v.job==='retune'?'-retune':'');
 const title=(v.platform==='ap'?'Accessport':'Standalone')+' '+(v.fuel==='flex'?'flex-fuel':'single-fuel')+(v.job==='retune'?' retune':' tune')+' · $'+prices[key];
 let body='Enter your vehicle details next. Keith checks compatibility before delivering your file. Hardware and licenses are separate.';
 if(v.job==='retune')body+=' Retunes are for an existing Keith calibration; include your previous order and what changed.';
 if(v.fuel==='flex')body+=' Flex fuel requires compatible ECU support, ethanol measurement and a suitable fuel system. The service does not include that hardware.';
 return {title,body,href:'/checkout?service='+key+'#setup',cta:'Buy $'+prices[key]+' '+(v.job==='retune'?'retune':'tune'),guide};
}
form.addEventListener('submit',function(e){
 e.preventDefault();if(!form.reportValidity())return;
 const data=Object.fromEntries(new FormData(form));
 if(!Object.entries(choices).every(([key,values])=>values.includes(data[key])))return;
 const r=result(data);out.replaceChildren();
 const title=document.createElement('h3');title.textContent=r.title;
 const p=document.createElement('p');p.textContent=r.body;
 const links=document.createElement('div');links.className='finder-links';
 for(const [label,url,primary] of [[r.cta,r.href,true],[r.guide[0],r.guide[1],false]]){
  const a=document.createElement('a');a.textContent=label+' →';a.href=url;if(primary)a.className='button';links.append(a);
 }
 out.append(title,p,links);
 if(r.href.startsWith('/checkout?')){
  const scope=document.createElement('p');scope.className='finder-scope';
  scope.textContent=data.job==='base'?'Starting calibration only. Follow-up tuning is separate.':data.job==='retune'?'For an existing Keith calibration; include your previous order and what changed.':data.platform==='standalone'?'The project review confirms your calibration scope, live support and price before payment. Files, logs and messages stay on your private order page.':(data.fuel==='flex'?'Up to 12 revisions':'Up to 8 revisions')+'. The initial map is revision 1. Your private order page keeps files, logs and messages together.';
  out.append(scope);
 }
 if(data.platform==='other'&&(data.vehicle==='va'||data.vehicle==='vb')){
  const note=document.createElement('p');note.textContent='Considering Atlas? Exact year, transmission, market and ECU identification still need review. Accessport pricing does not apply. ';
  const a=document.createElement('a');a.href='/atlas-wrx-tuning.html';a.textContent='Read the Atlas WRX guide →';note.append(a);out.append(note);
 }
 out.hidden=false;out.setAttribute('tabindex','-1');out.focus({preventScroll:true});
 out.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
});
form.addEventListener('change',()=>{out.hidden=true;out.replaceChildren();});
})();
