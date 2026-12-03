(()=>{'use strict';
 // Put the inquiry within reach of paid visitors without recording their visit.
 const paidPages=new Set(['/subaru-wrx-sti-tuning.html','/2022-plus-wrx-etuning.html','/2015-2021-wrx-etuning.html','/ej-wrx-sti-etuning.html']);
 const campaign=new URLSearchParams(location.search);
 const paidVisit=(campaign.get('utm_source')==='google'&&campaign.get('utm_medium')==='cpc')||(campaign.get('utm_source')==='chatgpt'&&campaign.get('utm_medium')==='paid');
 if(paidPages.has(location.pathname)&&paidVisit){const inquiry=document.getElementById('inquiry-form')?.closest('details.journey-details');if(inquiry)inquiry.open=true;}
 function revealTarget(){let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}if(!id)return;const target=document.getElementById(id);if(!target)return;let node=target,changed=false;while(node){if(node.tagName==='DETAILS'&&!node.open){node.open=true;changed=true;}node=node.parentElement;}if(changed)(window.requestAnimationFrame||window.setTimeout)(()=>target.scrollIntoView({block:'start'}));}
 window.addEventListener('hashchange',revealTarget);revealTarget();
 const search=document.getElementById('library-search');if(search){const updateGroups=()=>{const active=search.value.trim().length>0;for(const section of document.querySelectorAll('.resource-group')){const detail=section.closest('.journey-details');if(detail){detail.hidden=active&&section.hidden;detail.open=active&&!section.hidden;}}};search.addEventListener('input',updateGroups);document.getElementById('library-search-clear')?.addEventListener('click',updateGroups);}
})();
