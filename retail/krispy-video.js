(()=>{'use strict';let closeActive=null;document.querySelectorAll('.kr-video').forEach(box=>{const button=box.querySelector('button'),closedLabel=button.textContent;const preview=box.hasAttribute('data-preview-control');
function close(){
  if(closeActive===close)closeActive=null;
  const old=box.querySelector('iframe');if(!old)return;
  old.remove();button.textContent=closedLabel;button.setAttribute('aria-expanded','false');
}
if(preview)button.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||event.defaultPrevented||!box.querySelector('iframe'))return;
  event.preventDefault();event.stopPropagation();close();button.focus();
});
button.addEventListener('click',()=>{
  if(box.querySelector('iframe')){close();return;}
  if(preview&&closeActive)closeActive();
const frame=document.createElement('iframe');frame.src=box.dataset.videoSrc;if(/^https:\/\/(www\.)?youtube(-nocookie)?\.com\/embed\//.test(frame.src)){const source=new URL(frame.src);source.searchParams.set('rel','0');source.searchParams.set('playsinline','1');frame.src=source.href;frame.style.minHeight='200px';}frame.title=box.dataset.videoTitle;frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';box.append(frame);if(preview)closeActive=close;button.textContent=box.dataset.closeLabel||'Close video';button.setAttribute('aria-expanded','true');});button.setAttribute('aria-expanded','false');if(box.hasAttribute('data-preview-control'))box.hidden=false;});})();