/* Carry only fixed, non-personal service-finder choices into an editable inquiry field.
   No storage, tracking event, automatic submission or changes to required vehicle details. */
(function(){
'use strict';
const form=document.getElementById('tune-intake');
if(!form||document.getElementById('finder-handoff'))return;
const params=new URLSearchParams(window.location.search);
if(params.getAll('finder').length!==1||params.get('finder')!=='1')return;
if(window.location.hash && window.location.hash!=='#request')return;
if(['service','platform','vehicle','build','equipment','hardware_option','standalone_scope','setup_review','feature'].some(key=>params.has(key)))return;
const labels={
 job:{new:'New custom tune',retune:'Update to an existing Keith tune',base:'Starting / base map',project:'Dyno session or custom project'},
 vehicle:{"ej": "Subaru WRX / STI \u00b7 EJ engine", "va": "2015\u20132021 Subaru WRX \u00b7 FA20", "vb": "2022+ Subaru WRX \u00b7 FA24", "brz-fa20": "BRZ / FR-S / Toyota 86 \u00b7 FA20", "brz-fa24": "BRZ / GR86 \u00b7 FA24", "gtr": "Nissan R35 GT-R", "skyline": "Nissan Skyline \u00b7 standalone project", "infiniti": "Infiniti Q50 / Q60 \u00b7 VR30", "vw": "Volkswagen Golf / GTI / GLI / Golf R", "audi": "Audi \u00b7 supported models", "ford": "Ford Focus / Fiesta / Raptor", "porsche": "Porsche \u00b7 modern or vintage", "honda": "Honda / Acura", "bmw": "BMW \u00b7 supported COBB models", "mazda": "Mazda Mazdaspeed3 / Mazdaspeed6", "mitsubishi": "Mitsubishi Evo X", "toyota": "Toyota trucks / SUVs \u00b7 supported COBB models", "other": "Another vehicle / custom build"},
 platform:{"ap": "COBB Accessport", "ecutek": "EcuTek", "flashpro": "Hondata FlashPro", "kpro": "Hondata KPro", "s300": "Hondata s300", "atlas": "Atlas \u00b7 WRX setup review", "haltech": "Haltech", "link": "Link ECU", "motec": "MoTeC", "emtron": "Emtron", "maxxecu": "MaxxECU", "standalone": "Other standalone ECU", "other": "Other / not sure"},
 fuel:{single:'One agreed fuel',flex:'Flex fuel',unsure:'Not decided yet'}
};
const headings={job:'Job',vehicle:'Vehicle group',platform:'Platform',fuel:'Fuel plan'};
const lines=[];
for(const key of Object.keys(labels)){
 const values=params.getAll('finder_'+key);
 if(values.length!==1||!Object.prototype.hasOwnProperty.call(labels[key],values[0]))return;
 lines.push(headings[key]+': '+labels[key][values[0]]);
}
const section=document.createElement('div');section.id='finder-handoff';
const label=document.createElement('label');label.htmlFor='finder-selections';label.textContent='Your service finder selections (optional)';
const field=document.createElement('textarea');field.id='finder-selections';field.name='service_finder_selections';field.rows=4;field.maxLength=500;field.value=lines.join('\n');field.defaultValue=field.value;
field.setAttribute('aria-describedby','finder-handoff-note');label.append(field);
const note=document.createElement('p');note.id='finder-handoff-note';note.className='form-note';note.textContent='Check or edit these selections. They are sent with your inquiry only when you submit it. They do not confirm compatibility or reserve a service. Include your exact vehicle and questions in the form.';
const remove=document.createElement('button');remove.type='button';remove.className='button small';remove.textContent='Remove these selections';remove.addEventListener('click',function(){section.remove();const next=form.querySelector('[name="name"]');if(next)next.focus();});
section.append(label,note,remove);
const details=form.querySelector('.inquiry-details');
if(details)details.before(section);
else {
 const intro=form.querySelector('.inquiry-intro');
 if(intro)intro.after(section);else form.prepend(section);
}
const brand=params.get('finder_platform');
if(['haltech','link','motec','emtron','maxxecu','standalone'].includes(brand)){
 const ecu=brand==='standalone'?'Standalone ECU / other':labels.platform[brand];
 const detail={ecu,job:params.get('finder_job'),fuel:params.get('finder_fuel')};
 form.dispatchEvent?.(new CustomEvent('tbk-standalone-finder',{detail}));
}
// The intake owns paired standalone suggestions. Other finder routes leave
// the service and platform blank until the shopper chooses.
const platform=form.elements?.platform,interest=form.elements?.tuning_interest;
if(!platform||!interest)return;
const paired=section.hasAttribute('data-standalone-review');
const originalService=paired?interest.value:'';
const originalPlatform=paired?platform.value:({
 atlas:'Atlas',ecutek:'EcuTek — BRZ / FR-S / 86 / GR86',other:'Help choosing'
}[brand]||labels.platform[brand]);
const name=field.name;
let superseded=false;
function reconcile(){
 if(superseded||!section.isConnected||!field.name)return;
 // The standalone handler already removes unedited suggestions. If notes
 // were appended before switching, protect those without keeping stale lines.
 if(paired&&field.value===field.defaultValue)return;
 const changedPlatform=platform.value&&platform.value!==originalPlatform;
 const changedService=interest.value&&interest.value!==originalService&&interest.value!=='Help choosing';
 if(!changedPlatform&&!changedService)return;
 superseded=true;
 // Remove the generated lines even if someone appended their own notes.
 // Never clear a line they rewrote or their other inquiry inputs.
 const kept=field.value.split('\n').filter(line=>!lines.includes(line)).join('\n');
 if(kept===field.value)return;
 field.value=kept;
 field.defaultValue='';
 note.setAttribute('role','status');
 note.textContent='The earlier finder suggestions were cleared. Any notes you add here will go with your current choices.';
 if(!field.value.trim()){
  field.removeAttribute('name');
  field.addEventListener('input',()=>{field.name=name;},{once:true});
 }
}
for(const control of [platform,interest])control.addEventListener('change',reconcile);
// Shop shortcuts set both selects directly. Also check restored form values
// before the intake serializes them on submit.
document.addEventListener('click',event=>{
 if(event.target.closest?.('[data-ecu-package],[data-open-source],[data-etune],[data-base-map]'))reconcile();
});
form.addEventListener('submit',()=>{
 if(section.hasAttribute('data-standalone-review')){
  const changed=platform.value!==originalPlatform?platform:interest.value!==originalService?interest:null;
  changed?.dispatchEvent(new Event('change',{bubbles:true}));
 }
 reconcile();
},true);
})();
