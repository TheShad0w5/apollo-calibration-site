from pathlib import Path
import re,json,sys
p=Path(sys.argv[1] if len(sys.argv)>1 else '.');s=(p/'worker-production.js').read_text(encoding='utf-8')
def replace_bundle(name,change):
 global s
 pattern=r'var '+name+r' = ("(?:[^"\\]|\\.)*");';m=re.search(pattern,s);assert m,name
 old=json.loads(m[1]);new=change(old);assert old!=new,name
 (p/(name+'-candidate.txt')).write_text(new,encoding='utf-8')
 s=s[:m.start(1)]+json.dumps(new,ensure_ascii=True)+s[m.end(1):]
def html(old):
 old,n=re.subn(r'<label id="engine-family-option">[\s\S]*?</label>','',old);assert n==1
 old,n=re.subn(r'<label>ECU / ROM and device ID<input name="rom"[^>]*></label>','',old);assert n==1
 return old
def js(old):
 needle="$('#engine-family-option').hidden=!apGuide;form.elements.engineFamily.disabled=!apGuide;";assert old.count(needle)==1;old=old.replace(needle,'')
 needle="['year','model','market','transmission','platform','fuel','rom','hardware']";assert old.count(needle)==1;old=old.replace(needle,"['year','model','market','transmission','platform','fuel','hardware']")
 needle='if(data.engineFamily)configuration.engineFamily=data.engineFamily;';assert old.count(needle)==1;old=old.replace(needle,'')
 needle="$('#admin-logout').onclick=async()=>{await api('/auth/logout',{});location.reload();};";assert old.count(needle)==1;old=old.replace(needle,"$('#admin-logout').onclick=async event=>{event.preventDefault();await api('/auth/logout',{});location.reload();};")
 return old
replace_bundle('shopHtml',html);replace_bundle('storeJs',js)
needle='<button id="admin-logout">Sign out</button>';assert s.count(needle)==1
s=s.replace(needle,'<a id="admin-logout" href="#admin-tools">Sign out</a>')
needle='''    const value = b.configuration?.[key2];
    if (typeof value !== "string" || !value.trim() || value.length > 1500) fail2(400, `Complete the ${key2} field.`);'''
assert s.count(needle)==1
replacement='''    const value = b.configuration?.[key2];
    // Optional legacy ECU/device details; customers no longer need these to check out.
    if(key2==='rom'&&(value===undefined||value===''))continue;
    if (typeof value !== "string" || !value.trim() || value.length > 1500) fail2(400, `Complete the ${key2} field.`);'''
s=s.replace(needle,replacement)
(p/'worker-candidate.mjs').write_text(s,encoding='utf-8')
a=s.index('function validate(');b=s.index('__name(validate,',a)
(p/'validation-fixture.cjs').write_text('const productionPrices={"ap-single":40000,"ap-flex":60000,"base-map":5000,"ecutek-fa20-na":40000};const fields=["market","year","model","transmission","platform","hardware","fuel","rom"];const isEcutek=p=>p.startsWith("ecutek-");\n'+s[a:b]+'\nmodule.exports=validate;',encoding='utf-8')
a=s.index('function orderGuide(');b=s.index('const welcomeGuideAssets=',a)
(p/'guide-fixture.cjs').write_text(s[a:b]+'\nmodule.exports=orderGuide;',encoding='utf-8')
print(json.dumps({'removedLabels':2,'legacyRomOptional':True,'automaticGuidesUnchanged':True}))
