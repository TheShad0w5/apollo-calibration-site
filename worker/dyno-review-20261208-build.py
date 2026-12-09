from pathlib import Path
import json,re,sys
p=Path(sys.argv[1] if len(sys.argv)>1 else '.')
wrapper='''function virtualDyno(candidate,config){
 const result=calculateDyno(candidate,config),windows=[...new Set([Math.max(.1,config.window*.75),config.window,Math.min(3,config.window*1.5)])],checks=[];
 for(const window of windows){try{const v=window===config.window?result:calculateDyno(candidate,{...config,window});checks.push({windowSeconds:window,peakHp:v.peakHp.hp,peakTorqueLbFt:v.peakTorque.torqueLbFt})}catch{}}
 const minMax=key=>[Math.min(...checks.map(v=>v[key])),Math.max(...checks.map(v=>v[key]))];
 const hp=minMax('peakHp'),tq=minMax('peakTorqueLbFt');
 result.processing.smoothingSensitivity={checks,hpRange:hp,torqueRangeLbFt:tq,complete:checks.length===windows.length,hpSpreadFraction:(hp[1]-hp[0])/Math.abs(result.peakHp.hp||1),torqueSpreadFraction:(tq[1]-tq[0])/Math.abs(result.peakTorque.torqueLbFt||1),note:'Processing sensitivity only; not an accuracy range, confidence interval or dyno calibration.'};
 result.processing.recordedRpmRange=[Math.min(...result.points.map(v=>v.rpm)),Math.max(...result.points.map(v=>v.rpm))];
 return result;
}
'''
for name in ['customerDynoJs','adminWotJs']:
 s=(p/(name+'.js')).read_text(encoding='utf-8');assert s.count('function virtualDyno(candidate,config){')==1
 s=s.replace('function virtualDyno(candidate,config){','function calculateDyno(candidate,config){')
 i=s.index('function downloadText(');s=s[:i]+wrapper+s[i:]
 s=s.replace("const dynoVersion='2026-11-27.4';","const dynoVersion='2026-12-08.1';").replace("version:'2026-11-27.4'","version:dynoVersion")
 start=s.index('const dynoProfiles=[');end=s.index('\n];',start)
 profiles='''
 {id:'wrx23-base',name:'2023 WRX · Base · manual (US)',year:2023,model:'WRX',weight:3297,tire:'235/45R17',finalDrive:4.111,gears:{2:1.947,3:1.367,4:1.029,5:.825,6:.667},source:'https://www.subaru.com/content/dam/subaru/downloads/pdf/brochures/2023/wrx/MY23_WRX_Brochure.pdf'},
 {id:'wrx23-premium',name:'2023 WRX · Premium · manual (US)',year:2023,model:'WRX',weight:3324,tire:'245/40R18',finalDrive:4.111,gears:{2:1.947,3:1.367,4:1.029,5:.825,6:.667},source:'https://www.subaru.com/content/dam/subaru/downloads/pdf/brochures/2023/wrx/MY23_WRX_Brochure.pdf'},
 {id:'wrx23-limited',name:'2023 WRX · Limited · manual (US)',year:2023,model:'WRX',weight:3397,tire:'245/40R18',finalDrive:4.111,gears:{2:1.947,3:1.367,4:1.029,5:.825,6:.667},source:'https://www.subaru.com/content/dam/subaru/downloads/pdf/brochures/2023/wrx/MY23_WRX_Brochure.pdf'}'''
 s=s[:end]+','+profiles+s[end:]
 needle=" parent.append(element('p','Uncalibrated road estimate. Road slope, wind and vehicle weight affect the result; this is not a measured Mustang dyno run.'));"
 assert s.count(needle)==1
 added="""
 const rpmRange=result.processing.recordedRpmRange,stability=result.processing.smoothingSensitivity;
 parent.append(element('p','Peaks within '+Math.round(rpmRange[0]/100)*100+'–'+Math.round(rpmRange[1]/100)*100+' RPM only. Power outside this recorded range is not estimated.'));
 const unstable=stability.hpSpreadFraction>.1||stability.torqueSpreadFraction>.1;
 if(unstable||!stability.complete){const warning=element('p',!stability.complete?'Pull too short for the full stability check. Treat the peaks cautiously.':'Peak estimate is sensitive to smoothing. Use the curve and recorded range; avoid treating this peak as a repeatable dyno result.');warning.className='dyno-quality-warning';warning.setAttribute('role','note');parent.append(warning)}
 const stabilityDetails=element('details');stabilityDetails.append(element('summary','Check estimate stability'),element('p','The same pull with nearby time-smoothing windows gives '+Math.round(stability.hpRange[0])+'–'+Math.round(stability.hpRange[1])+' hp and '+Math.round(stability.torqueRangeLbFt[0])+'–'+Math.round(stability.torqueRangeLbFt[1])+' lb-ft. This is a processing sensitivity check, not a confidence interval or an accuracy range.'));parent.append(stabilityDetails);
 """
 s=s.replace(needle,needle+added)
 (p/(name+'-candidate.js')).write_text(s,encoding='utf-8')
worker=(p/'worker-production.js').read_text(encoding='utf-8')
for name in ['customerDynoJs','adminWotJs']:
 pat=r'var '+name+r' = ("(?:[^"\\]|\\.)*");';m=re.search(pat,worker);assert m
 worker=worker[:m.start(1)]+json.dumps((p/(name+'-candidate.js')).read_text(encoding='utf-8'),ensure_ascii=True)+worker[m.end(1):]
(p/'worker-candidate.mjs').write_text(worker,encoding='utf-8')
print(json.dumps({'updatedBundles':2,'physicsAndDefaultPeaksUnchanged':True,'added2023Profiles':3,'processingSensitivity':True}))
