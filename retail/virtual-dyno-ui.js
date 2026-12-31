(() => {
'use strict';const $=id=>document.getElementById('vd-'+id),core=window.TBKDyno;
let data=null,pulls=[],current=null,synthetic=false,serial=0;
const logImg=new Image();logImg.src='/assets/brand/keith-logo.svg';
const mark=(msg,error=false)=>{$('status').textContent=msg;$('status').classList.toggle('error',error);};
const round=v=>Math.round(v).toLocaleString('en-US');
const color={navy:'#0b2a4a',panel:'#132e49',orange:'#ff6a00',blue:'#6bc3ff',pale:'#d5e1ed',gray:'#31516d',white:'#f4f7fb'};
const preview = $('preview');
function fitReport(zoomed = false) {
  preview.classList.toggle('is-zoomed', zoomed);
  if (zoomed) preview.tabIndex = 0;
  else preview.removeAttribute('tabindex');
  preview.scrollLeft = 0;
  $('zoom').textContent = zoomed ? 'Fit full report' : 'Zoom in on report';
}
$('zoom').addEventListener('click', () => {
  fitReport(!preview.classList.contains('is-zoomed'));
  if (preview.classList.contains('is-zoomed')) preview.focus();
});
function clear(preserve=false){fitReport();$('demo').hidden=preserve && !!$('file').files.length;serial++;data=null;pulls=[];current=null;synthetic=false;if(!preserve)$('file').value='';$('run').disabled=true;$('pull').disabled=true;$('pull').replaceChildren(new Option('Load a log first'));$('confirm-wrap').hidden=true;$('confirm').checked=false;$('pulldetails').textContent='Select one recorded pull from the log.';$('results').hidden=true;mark('');}
function selection(){fitReport();current=null;$('results').hidden=true;const p=pulls[Number($('pull').value)];if(!p){$('run').disabled=true;return;}$('pulldetails').textContent=round(p.minRPM)+'–'+round(p.maxRPM)+' RPM • '+p.start.toFixed(2)+'–'+p.end.toFixed(2)+' s • '+(p.gear?'gear '+p.gear:'gear not logged')+(p.hasGaps?' • logging gaps detected':'');$('run').disabled=!synthetic&&!$('confirm').checked;}
function onData(d,isDemo=false){if(d.platform==='unsupported')throw Error('This beta only supports 2022+ manual FA24 WRX logs. This log identifies a different vehicle or transmission.');let found=core.findPulls(d).filter(p=>{try{core.estimate(p);return true;}catch{return false;}});if(!found.length)throw Error('No usable high-load segment found. Check recorded channels, full pull length and fixed gear.');data=d;pulls=found;synthetic=isDemo;$('pull').replaceChildren(...found.map((p,i)=>new Option('Pull '+(i+1)+' · '+round(p.minRPM)+'–'+round(p.maxRPM)+' RPM',String(i))));$('pull').disabled=false;let longest=found.reduce((a,b,i)=>b.maxRPM-b.minRPM>found[a].maxRPM-found[a].minRPM?i:a,0);$('pull').value=String(longest);$('confirm-wrap').hidden=isDemo;$('confirm').checked=isDemo;selection();mark(isDemo?'Synthetic example loaded.':found.length+' candidate '+(found.length===1?'pull':'pulls')+' found. Confirm the correct vehicle and selected pull.');}
$('file').addEventListener('change',async()=>{const f=$('file').files[0];clear(true);if(!f)return;let ticket=serial;if(f.size>core.LIMITS.maxBytes){mark('Choose a CSV smaller than 25 MB.',true);return;}mark('Reading CSV locally…');try{let text=await f.text();if(ticket!==serial)return;onData(core.parse(text));}catch(e){if(ticket===serial)mark(e.message,true);}});
$('pull').addEventListener('change',()=>{$('confirm').checked=synthetic;selection();});$('confirm').addEventListener('change',selection);
$('reset').addEventListener('click',()=>clear());
$('demo').addEventListener('click',()=>{clear();let rows=[];for(let i=0;i<360;i++){let rpm=2600+i*9.7,load=Math.min(3.35,2.55+(rpm-2600)*.003)-Math.max(0,rpm-3200)*.00032;rows.push({t:i*.025,rpm,boost:18,maf:load*rpm/60,load,pedal:100,throttle:100,gear:4});}onData({rows,platform:'FA24',source:'Synthetic example — not a real vehicle',hasPedal:true,hasThrottle:true,hasGear:true},true);render();});
function render(){try{let p=pulls[Number($('pull').value)];if(!p||!data||!synthetic&&!$('confirm').checked)return;let r=core.estimate(p);current={r,p,synthetic};$('results').hidden=false;$('hp').textContent=round(r.ph.hp)+' WHP';$('tq').textContent=round(r.pt.tq)+' WTQ';$('hprpm').textContent='Estimated peak at '+round(r.ph.rpm)+' RPM';$('tqrpm').textContent='Estimated peak at '+round(r.pt.rpm)+' RPM';$('range').textContent='Reference spread: '+r.hpRange.map(round).join('–')+' WHP / '+r.torqueRange.map(round).join('–')+' WTQ. Not a confidence interval. '+data.source+'.';
$('warning').textContent=(synthetic?'Synthetic demonstration — not a real pull. ':'Preliminary model; not a measured chassis-dyno result. ')+(!data.hasPedal||!data.hasThrottle?'One or more throttle-demand channels are missing; full throttle is user-confirmed. ':'')+(p.hasGaps?'Logging gaps detected; dashed chart sections indicate missing RPM bins. ':'')+'Analyzed '+round(r.minRPM)+'–'+round(r.maxRPM)+' RPM; no extrapolation.';$('canvas').setAttribute('aria-label','Estimated '+round(r.ph.hp)+' wheel horsepower and '+round(r.pt.tq)+' pound-feet wheel torque.');draw(r,p);mark('Report generated locally.');$('results').focus({preventScroll:true});$('results').scrollIntoView({block:'start'});}catch(e){mark(e.message,true);}};
$('run').addEventListener('click',render);
function draw(r,p){let c=$('canvas'),g=c.getContext('2d');const W=c.width,H=c.height;let t=(s,x,y,size,fill=color.white,bold=false,align='left')=>{g.fillStyle=fill;g.font=(bold?'700 ':'400 ')+size+'px system-ui,Segoe UI,sans-serif';g.textAlign=align;g.textBaseline='top';g.fillText(s,x,y);};let rect=(x,y,w,h,fill)=>{g.fillStyle=fill;g.fillRect(x,y,w,h);};let line=(x,y,x2,y2,stroke,width=1,dash=false)=>{g.beginPath();g.strokeStyle=stroke;g.lineWidth=width;g.lineCap='round';g.setLineDash(dash?[12,8]:[]);g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();g.setLineDash([]);};let dot=(x,y,col)=>{g.beginPath();g.fillStyle=col;g.arc(x,y,7,0,2*Math.PI);g.fill();};
rect(0,0,W,H,color.navy);rect(0,0,W,12,color.orange);if(logImg.complete&&logImg.naturalWidth){g.save();g.beginPath();g.arc(96,73,45,0,Math.PI*2);g.clip();g.drawImage(logImg,51,28,90,90);g.restore();}
t('TUNED BY KEITH',160,36,32,color.white,true);t('tunedbykeith.com',164,78,19,color.orange,true);t('VIRTUAL DYNO / PERFORMANCE REPORT',1540,53,19,color.pale,false,'right');
t(synthetic?'SYNTHETIC EXAMPLE | FA24 WRX':'2022+ WRX | FA24 | Virtual dyno',60,123,34,color.white,true);
t('COBB CSV | '+(p.gear?'Gear '+p.gear:'Gear not logged')+' | '+p.start.toFixed(2)+'–'+p.end.toFixed(2)+' s',61,171,22,color.pale);
t('Recorded range: '+round(p.minRPM)+'–'+round(p.maxRPM)+' RPM',61,204,19,color.pale);
t(round(r.ph.hp)+' WHP',60,245,68,color.orange,true);t(round(r.pt.tq)+' WTQ',850,245,68,color.blue,true);t('Estimated peak at ~'+round(r.ph.rpm)+' RPM',64,314,23,color.white);t('Estimated peak at ~'+round(r.pt.rpm)+' RPM',854,314,23,color.white);
rect(40,359,1520,686,color.panel);rect(40,359,1520,5,color.orange);line(155,394,195,394,color.orange,6);t('WHEEL HORSEPOWER',207,380,22,color.pale,true);line(1120,394,1160,394,color.blue,6);t('WHEEL TORQUE · lb-ft',1440,380,22,color.pale,true,'right');
let lo=Math.floor(r.minRPM/500)*500,hi=Math.ceil(r.maxRPM/500)*500,top=Math.max(300,Math.ceil(Math.max(r.ph.hp,r.pt.tq)/100)*100+100);
let x=v=>155+(v-lo)/(hi-lo)*1285,y=v=>933-v/top*502;
for(let v=lo;v<=hi;v+=500){line(x(v),431,x(v),933,color.gray);t(String(v),x(v),950,22,color.pale,false,'center');}
for(let v=0;v<=top;v+=100){line(155,y(v),1440,y(v),color.gray);t(String(v),137,y(v)-14,22,color.pale,false,'right');t(String(v),1460,y(v)-14,22,color.pale);}
for(let i=1;i<r.points.length;i++){let a=r.points[i-1],b=r.points[i],gap=b.bin-a.bin>250;line(x(a.rpm),y(a.tq),x(b.rpm),y(b.tq),color.blue,5,gap);line(x(a.rpm),y(a.hp),x(b.rpm),y(b.hp),color.orange,5,gap);}
for(let [p,col,unit,k,offset] of [[r.pt,color.blue,' lb-ft','tq',-36],[r.ph,color.orange,' whp','hp',16]]){dot(x(p.rpm),y(p[k]),col);let right=x(p.rpm)>1260;t(round(p[k])+unit,x(p.rpm)+(right?-14:14),y(p[k])+offset,22,col,true,right?'right':'left');}
t('ENGINE SPEED · RPM',800,1003,24,color.pale,true,'center');
t('Preliminary estimate based on four matched FA24 Mustang runs (two vehicles).',60,1067,21,color.pale);
t('Separate peak power and torque calibration; approximate RPM-dependent efficiency curve.',60,1099,21,color.pale);
t('Not a measured chassis-dyno result. Reference spread: '+r.hpRange.map(round).join('–')+' WHP / '+r.torqueRange.map(round).join('–')+' WTQ.',60,1131,21,color.pale);
t(synthetic?'SYNTHETIC DEMO • NO REAL VEHICLE':'TBK FA24 MODEL • PRELIMINARY',60,1190,18,color.pale);t('tunedbykeith.com',1540,1190,18,color.white,true,'right');
}
logImg.addEventListener('load',()=>{if(current)draw(current.r,current.p);});
$('download').addEventListener('click',()=>{if(!current)return;$('canvas').toBlob(blob=>{if(!blob){mark('Unable to export the report.',true);return;}let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=synthetic?'TBK-Virtual-Dyno-Synthetic-Demo.png':'TBK-FA24-Virtual-Dyno-Estimate.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'image/png');});
})();
