/* Tuned by Keith — FA24 virtual dyno beta. Local-only; no log upload. */
(function(global) {
'use strict';
const POWER=1.406407803331421, TORQUE=111.58073047440762;
const REFERENCES=Object.freeze({count:4,cars:2,power:[1.3060063136907403,1.4316338615137836],torque:[107.7303957825844,113.88586177146858]});
const LIMITS={maxRows:250000,maxBytes:25*1024*1024};
const finite=Number.isFinite, avg=(items,key)=>items.reduce((s,v)=>s+v[key],0)/items.length;
function split(line){let out=[],field='',quoted=false;for(let i=0;i<line.length;i++){let c=line[i];if(c==='"'){if(quoted&&line[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){out.push(field.trim());field='';}else field+=c;}out.push(field.trim());return out;}
function parse(input){
 if(typeof input!=='string'||input.length>LIMITS.maxBytes)throw Error('Choose a CSV smaller than 25 MB.');
 let lines=input.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/),headerIndex=lines.slice(0,25).findIndex(l=>/time\s*\(sec\)/i.test(l)&&/(?:rpm\s*\(rpm\)|engine speed\s*\(rpm\))/i.test(l));
 if(headerIndex<0)throw Error('No supported COBB Time (sec) and RPM columns found.');
 let cols=split(lines[headerIndex]), names=cols.map(c=>c.toLowerCase()), meta=lines.slice(0,headerIndex+1).join(' ');
 const match=(...patterns)=>names.findIndex(c=>patterns.some(p=>p.test(c)));
 const ix={time:match(/^time \(sec\)$/),rpm:match(/^rpm \(rpm\)$/,/^engine speed \(rpm\)$/),boost:match(/^boost \(psi\)$/,/^manifold rel pressure \(psi\)$/),load:match(/^calculated load \(g\/rev\)$/),maf:match(/^mass airflow corrected final \(g\/s\)$/),pedal:match(/^accel position \(%\)$/,/^accelerator pedal.*\(%\)$/),throttle:match(/^throttle pos(?:ition)? \(%\)$/),gear:match(/^gear position \(gear\)$/)};
 if(ix.boost<0||(ix.load<0&&ix.maf<0))throw Error('Log must include boost in psi and calculated load (g/rev) or corrected final mass airflow (g/s).');
 const identity=meta.split(/\[\s*Reflash\s*:/i)[0],hasVehicle=/\b(?:19|20)\d{2}\s+(?:USDM|CDM|AUDM|ADM|EDM|JDM)\s+\w+/i.test(identity);
 let platform='unknown';
 if(/\b(?:STI|BRZ|FR-S|GR86|AT|CVT|SPT)\b/i.test(identity))platform='unsupported';
 else if(/\b20(?:2[2-9]|3[0-9])\s+(?:USDM|CDM|AUDM|ADM|EDM|JDM)\s+WRX\s+MT\b/i.test(identity))platform='FA24';
 else if(hasVehicle)platform='unsupported';
 let rows=[],source=ix.maf>=0?'Corrected final MAF (g/s)':'Calculated load × RPM / 60';if(lines.length-headerIndex-1>LIMITS.maxRows)throw Error('Too many rows. Choose an individual pull log.');
 for(let i=headerIndex+1;i<lines.length;i++){if(!lines[i].trim())continue;let fields=split(lines[i]);let n=k=>ix[k]<0||fields[ix[k]]==null||fields[ix[k]]===''?NaN:Number(fields[ix[k]]);let t=n('time'),rpm=n('rpm'),boost=n('boost'),load=n('load'),maf=ix.maf>=0?n('maf'):load*rpm/60; if(![t,rpm,boost,maf].every(finite)||t<0||rpm<0||rpm>10000||maf<0||maf>1000)continue;rows.push({t,rpm,boost,maf,load:maf*60/Math.max(rpm,1),pedal:n('pedal'),throttle:n('throttle'),gear:n('gear')});}
 if(rows.length<25)throw Error('Not enough valid log samples.');
 return {rows,platform,source,hasPedal:ix.pedal>=0,hasThrottle:ix.throttle>=0,hasGear:ix.gear>=0};
}
function findPulls(log){
 const out=[];let b=[],last=null;
 const flush=()=>{if(b.length>=25){let start=b[0],end=b[b.length-1],minRPM=b.reduce((m,r)=>Math.min(m,r.rpm),Infinity),maxRPM=b.reduce((m,r)=>Math.max(m,r.rpm),-Infinity),range=maxRPM-minRPM;if(end.t-start.t>=1.5&&range>=1000&&end.rpm-start.rpm>=800)out.push({rows:b,start:start.t,end:end.t,hasGaps:b.some((v,i)=>i>0&&v.t-b[i-1].t>0.35),minRPM,maxRPM,gear:finite(start.gear)?start.gear:null});}b=[];last=null;};
 for(const r of log.rows){const valid=r.rpm>=2500&&r.rpm<=7500&&r.boost>10&&r.maf>0&&r.load>.5&&r.load<5.5&&(!log.hasPedal||r.pedal>=90)&&(!log.hasThrottle||r.throttle>=90)&&(!log.hasGear||r.gear>=2&&r.gear<=6);
 if(!valid){if(last&&r.t-last.t>0.25||r.boost<=3||log.hasPedal&&r.pedal<50||log.hasGear&&last&&r.gear!==last.gear)flush();continue;}
 if(last&&(r.t<=last.t||r.t-last.t>1.3||r.rpm<last.rpm-300||log.hasGear&&r.gear!==last.gear))flush();b.push(r);last=r;
 }flush();return out;
}
function estimate(pull){
 let bins=new Map();for(let v of pull.rows){let b=Math.floor(v.rpm/250)*250;if(!bins.has(b))bins.set(b,[]);bins.get(b).push(v);}
 let points=[...bins].sort((a,b)=>a[0]-b[0]).filter(([,rs])=>rs.length>=5).map(([bin,rs])=>{let rpm=avg(rs,'rpm'),maf=avg(rs,'maf'),load=avg(rs,'load');let step=Math.max(0,Math.min(1,(rpm-3000)/2300));step=step*step*(3-2*step);let low=TORQUE*60/5252,f=low+(POWER-low)*step;let hp=maf*f,tq=hp*5252/rpm;return {bin,rpm,maf,load,hp,tq,n:rs.length};});
 if(points.length<5||points.at(-1).rpm-points[0].rpm<1000)throw Error('Pull does not have enough populated 250-RPM bins.');
 const max=k=>points.reduce((a,b)=>a[k]>=b[k]?a:b);
 const ph=max('hp'),pt=max('tq'),pm=max('maf'),pl=max('load');
 const hpRange=REFERENCES.power.map(c=>c*pm.maf),torqueRange=REFERENCES.torque.map(c=>c*pl.load);
 return {points,ph,pt,hpRange,torqueRange,minRPM:points[0].rpm,maxRPM:points.at(-1).rpm,source:'Preliminary FA24 Mustang-reference model',gear:pull.gear};
}
const api={parse,findPulls,estimate,REFERENCES,LIMITS};if(typeof module!=='undefined'&&module.exports)module.exports=api;else global.TBKDyno=api;
})(typeof globalThis!=='undefined'?globalThis:this);
