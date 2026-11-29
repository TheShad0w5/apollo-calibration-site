(()=>{
'use strict';
const root=document.getElementById('hero-builds');
if(!root)return;
const picture=root.querySelector('picture');
const caption=root.querySelector('figcaption a');
const controls=root.querySelector('.build-carousel-controls');
const count=root.querySelector('.build-carousel-count');
const status=root.querySelector('.build-carousel-status');
const prev=root.querySelector('[data-carousel="previous"]');
const next=root.querySelector('[data-carousel="next"]');
const play=root.querySelector('[data-carousel="play"]');
const slides=[
  {
    "title": "James / WRX on track",
    "href": "/james-2024-wrx-build.html",
    "alt": "James’s blue 2024 WRX, number 27, on track at MotorSport Ranch",
    "src": "/assets/builds/james-wrx-msr-track.webp",
    "set": "/assets/builds/james-wrx-msr-track-400.webp 400w, /assets/builds/james-wrx-msr-track.webp 720w",
    "width": 720,
    "height": 480
  },
  {
    "title": "Lucas / Emtron STI",
    "href": "/lucas-2018-sti-emtron.html",
    "alt": "Lucas’s grey 2018 STI on AWD Tuning’s dyno",
    "src": "/assets/builds/lucas-2018-sti-awd.webp",
    "set": "/assets/builds/lucas-2018-sti-awd-400.webp 400w, /assets/builds/lucas-2018-sti-awd-720.webp 720w, /assets/builds/lucas-2018-sti-awd.webp 1200w",
    "width": 1200,
    "height": 900
  },
  {
    "title": "Cinderelli / Under the hood",
    "href": "/2024-wrx-cinderelli-e70.html",
    "alt": "Engine bay of Cinderelli’s orange 2024 WRX at Subiefest 2025",
    "src": "/assets/builds/cinderelli-subiefest-engine.webp",
    "set": "/assets/builds/cinderelli-subiefest-engine-400.webp 400w, /assets/builds/cinderelli-subiefest-engine-720.webp 720w, /assets/builds/cinderelli-subiefest-engine.webp 1200w",
    "width": 1200,
    "height": 800
  },
  {
    "title": "Keith / Emtron dyno test",
    "href": "/keith-2015-sti.html",
    "alt": "Keith’s white STI during an Emtron dyno test",
    "src": "/assets/builds/keith-sti-emtron-test-private.webp",
    "set": "/assets/builds/keith-sti-emtron-test-private.webp 1280w",
    "width": 1280,
    "height": 720
  },
  {
    "title": "Thomas / HKS turbo engine bay",
    "href": "/thomas-2024-gr86-hks-turbo.html",
    "alt": "HKS turbocharger pipework and red intake filter in Thomas’s GR86",
    "src": "/assets/builds/thomas-gr86-hks-engine.webp",
    "set": "/assets/builds/thomas-gr86-hks-engine-400.webp 400w, /assets/builds/thomas-gr86-hks-engine.webp 668w",
    "width": 668,
    "height": 1000,
    "position": "center 65%"
  },
  {
    "title": "Keith / STI engine bay",
    "href": "/keith-2015-sti.html",
    "alt": "The red intake manifold and complete engine bay in Keith’s white STI",
    "src": "/assets/builds/keith-2015-sti-workshop-engine.webp",
    "set": "/assets/builds/keith-2015-sti-workshop-engine-400.webp 400w, /assets/builds/keith-2015-sti-workshop-engine-720.webp 720w, /assets/builds/keith-2015-sti-workshop-engine.webp 1200w",
    "width": 1200,
    "height": 800
  },
  {
    "title": "Krispy / Haltech Legacy GT",
    "href": "/krispy-2005-legacy-gt-haltech.html",
    "alt": "Krispy’s finished Legacy GT at Subiefest",
    "src": "/assets/builds/krispy-lgt-finished.webp",
    "set": "/assets/builds/krispy-lgt-finished.webp 1599w",
    "width": 1599,
    "height": 1600
  },
  {
    "title": "Cinderelli / Evening portrait",
    "href": "/2024-wrx-cinderelli-e70.html",
    "alt": "Cinderelli’s orange WRX parked at sunset",
    "src": "/assets/builds/cinderelli-evening-side.webp",
    "set": "/assets/builds/cinderelli-evening-side-400.webp 400w, /assets/builds/cinderelli-evening-side-720.webp 720w, /assets/builds/cinderelli-evening-side.webp 1200w",
    "width": 1200,
    "height": 900,
    "position": "center 70%"
  },
  {
    "title": "STI / Dyno session archive",
    "href": "/media.html",
    "alt": "A grey STI during an archived AWD Tuning dyno session",
    "src": "/assets/builds/sti-dyno-archive.webp",
    "set": "/assets/builds/sti-dyno-archive-400.webp 400w, /assets/builds/sti-dyno-archive-720.webp 720w, /assets/builds/sti-dyno-archive.webp 1200w",
    "width": 1200,
    "height": 1600,
    "position": "center 68%"
  },
  {
    "title": "Mary / Q60 Red Sport",
    "href": "/mary-2018-infiniti-q60-red-sport.html",
    "alt": "Mary’s white Q60 Red Sport with HRE wheels",
    "src": "/assets/builds/mary-q60-front-hre.webp",
    "set": "/assets/builds/mary-q60-front-hre-400.webp 400w, /assets/builds/mary-q60-front-hre-720.webp 720w, /assets/builds/mary-q60-front-hre.webp 1200w",
    "width": 1200,
    "height": 675
  },
  {
    "title": "Keith / STI at Import Face-Off",
    "href": "/keith-2015-sti.html",
    "alt": "Keith’s white STI in the Import Face-Off paddock",
    "src": "/assets/builds/keith-sti-ifo-front.webp",
    "set": "/assets/builds/keith-sti-ifo-front-400.webp 400w, /assets/builds/keith-sti-ifo-front-720.webp 720w, /assets/builds/keith-sti-ifo-front.webp 1095w",
    "width": 1095,
    "height": 1000
  },
  {
    "title": "Thomas / HKS turbo GR86",
    "href": "/thomas-2024-gr86-hks-turbo.html",
    "alt": "Thomas’s white GR86 with gold wheels",
    "src": "/assets/builds/thomas-gr86-hks-front.webp",
    "set": "/assets/builds/thomas-gr86-hks-front-400.webp 400w, /assets/builds/thomas-gr86-hks-front-720.webp 720w, /assets/builds/thomas-gr86-hks-front.webp 1200w",
    "width": 1200,
    "height": 802
  },
  {
    "title": "Cinderelli / Rear three-quarter",
    "href": "/2024-wrx-cinderelli-e70.html",
    "alt": "Rear three-quarter view of Cinderelli’s orange WRX at sunset",
    "src": "/assets/builds/cinderelli-evening-rear.webp",
    "set": "/assets/builds/cinderelli-evening-rear-400.webp 400w, /assets/builds/cinderelli-evening-rear-720.webp 720w, /assets/builds/cinderelli-evening-rear.webp 1200w",
    "width": 1200,
    "height": 900,
    "position": "center 65%"
  },
  {
    "title": "Juan / Haltech STI",
    "href": "/juan-2013-sti-haltech-build.html",
    "alt": "Juan’s finished dark grey 2013 STI parked outside AWD Tuning",
    "src": "/assets/builds/juan-sti-finished-exterior.webp",
    "set": "/assets/builds/juan-sti-finished-exterior.webp 1280w",
    "width": 1280,
    "height": 720
  }
];
let index=0,playing=false,busy=false,visible=true,timer;
const motion=window.matchMedia('(prefers-reduced-motion: reduce)');

function schedule(){
  clearTimeout(timer);
  // Explicit Play must work even while its button retains focus and hover.
  if(playing&&!busy&&visible&&!document.hidden){
    timer=setTimeout(()=>show(index+1,false),7000);
  }
}
function setPlaying(value){
  playing=value;
  play.textContent=playing?'Pause slideshow':'Play slideshow';
  schedule();
}
function pauseForInteraction(){
  if(!playing)return;
  setPlaying(false);
  status.textContent='Slideshow paused. Choose Play slideshow to resume.';
}
async function show(value,manual){
  if(busy)return;
  if(manual)setPlaying(false);
  const target=(value+slides.length)%slides.length;
  const slide=slides[target];
  if(target===index)return;
  busy=true;
  prev.disabled=next.disabled=true;
  root.setAttribute('aria-busy','true');
  clearTimeout(timer);
  const img=new Image();
  img.alt=slide.alt;
  img.width=slide.width;
  img.height=slide.height;
  img.decoding='async';
  img.sizes='(max-width: 800px) 88vw, calc(40.93vw - 1.4rem)';
  img.style.objectPosition=slide.position||'center';
  img.srcset=slide.set;
  img.src=slide.src;
  try{
    await img.decode();
    picture.replaceChildren(img);
    caption.href=slide.href;
    caption.textContent=slide.title+' / Explore the build →';
    index=target;
    count.textContent=(index+1)+' / '+slides.length;
    if(manual)status.textContent='Build '+(index+1)+' of '+slides.length+': '+slide.title;
  }catch(error){
    setPlaying(false);
    status.textContent='That photo could not load. Please try again.';
  }finally{
    busy=false;
    prev.disabled=next.disabled=false;
    root.removeAttribute('aria-busy');
    schedule();
  }
}
prev.addEventListener('click',()=>show(index-1,true));
next.addEventListener('click',()=>show(index+1,true));
play.addEventListener('click',()=>{
  setPlaying(!playing);
  status.textContent=playing?'Slideshow playing. Photos change every seven seconds.':'Slideshow paused.';
});
// Reading the picture or focusing its links pauses rotation. The toggle is
// excluded so moving back to Pause cannot pause before the click and restart.
root.addEventListener('focusin',event=>{
  if(event.target!==play)pauseForInteraction();
});
picture.addEventListener('mouseenter',pauseForInteraction);
document.addEventListener('visibilitychange',schedule);
motion.addEventListener('change',()=>{if(motion.matches)setPlaying(false);});
if('IntersectionObserver' in window){
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    schedule();
  },{threshold:.4}).observe(root);
}
// No rotation or extra image request until the visitor chooses a control.
count.textContent='1 / '+slides.length;
controls.hidden=false;
})();
