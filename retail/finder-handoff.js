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
})();
