(()=>{'use strict';
 function revealTarget(){let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}if(!id)return;const target=document.getElementById(id);if(!target)return;let node=target,changed=false;while(node){if(node.tagName==='DETAILS'&&!node.open){node.open=true;changed=true;}node=node.parentElement;}if(changed)(window.requestAnimationFrame||window.setTimeout)(()=>target.scrollIntoView({block:'start'}));}
 window.addEventListener('hashchange',revealTarget);revealTarget();
 const search=document.getElementById('library-search');if(search){const updateGroups=()=>{const active=search.value.trim().length>0;for(const section of document.querySelectorAll('.resource-group')){const detail=section.closest('.journey-details');if(detail){detail.hidden=active&&section.hidden;detail.open=active&&!section.hidden;}}};search.addEventListener('input',updateGroups);document.getElementById('library-search-clear')?.addEventListener('click',updateGroups);}
})();
