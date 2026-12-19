(()=>{'use strict';document.querySelectorAll('details[data-instagram-reel]').forEach(detail=>{const summary=detail.querySelector('summary');
function collapse(){detail.open=false;summary.focus();}
detail.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||event.defaultPrevented||!detail.open||!summary)return;
  event.preventDefault();event.stopPropagation();collapse();
});
detail.addEventListener('toggle',()=>{
const box=detail.querySelector('.platform-media-frame');if(!detail.open){box.replaceChildren();return;}if(box.querySelector('iframe'))return;const code=detail.dataset.instagramReel;if(!/^[A-Za-z0-9_-]+$/.test(code))return;const frame=document.createElement('iframe');frame.src='https://www.instagram.com/reel/'+code+'/embed/';frame.title=box.dataset.embedTitle;frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='encrypted-media; fullscreen; picture-in-picture';frame.setAttribute('allowfullscreen','');box.append(frame);
if(summary){
  const close=document.createElement('button');close.type='button';
  close.className='button secondary';close.textContent='Close preview';
  close.style.cssText='display:flex;margin:16px auto;max-width:calc(100% - 32px);min-height:44px;box-sizing:border-box;white-space:normal';
  close.addEventListener('click',collapse);box.append(close);
}
});const viewer=detail.closest('[data-preview-control]');if(viewer)viewer.hidden=false;});})();
