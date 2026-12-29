(()=>{const t=document.getElementById("tune-intake");if(!t)return;const r=new URLSearchParams(location.search),a=r.get("service");const ecutekReviewServices={"ecutek-fa20-na":"FA20 naturally aspirated","ecutek-fa20-boosted-single":"FA20 boosted single fuel","ecutek-fa20-boosted-flex":"FA20 boosted flex fuel","ecutek-fa24-na":"FA24 naturally aspirated","ecutek-fa24-boosted-single":"FA24 boosted single fuel","ecutek-fa24-boosted-flex":"FA24 boosted flex fuel"},ecutekReviewInterest="EcuTek BRZ / FR-S / 86 / GR86 — setup review",ecutekReviewPlatform="EcuTek — BRZ / FR-S / 86 / GR86";let ecutekServiceField=null;if(/ecutek|racerom/i.test([Object.hasOwn(ecutekReviewServices,a)?"":a,r.get("platform"),/^#(?:shop-ecutek|ecutek-fa(?:20|24)-(?:na|boosted-single|boosted-flex))$/.test(location.hash)?"":location.hash].filter(Boolean).join(" "))){const pausedUrl=new URL("/service-unavailable.html",location.origin);if(r.get("tbk_test")==="1")pausedUrl.searchParams.set("tbk_test","1");location.replace(pausedUrl.href);return;}const i={...Object.fromEntries(Object.keys(ecutekReviewServices).map(key=>[key,ecutekReviewInterest])),"standalone-project":"Standalone ECU tuning — project review","race-features":"Standalone / track features — packages from $150","diagnostic-support":"ECU & datalog troubleshooting — individual quote","trackside-support":"Trackside / event support — individual quote","ap-single":"Single-fuel AP tune \u2014 $400","ap-flex":"Flex-fuel AP tune \u2014 $600","standalone-single":"Standalone ECU tuning — project review","standalone-flex":"Standalone ECU tuning — project review","ap-single-retune":"Single-fuel AP retune \u2014 $200","ap-flex-retune":"Flex-fuel AP retune \u2014 $300","standalone-single-retune":"Standalone ECU tuning — project review","standalone-flex-retune":"Standalone ECU tuning — project review","base-map":"Base map \u2014 $50",road:"Orange County road / dyno tuning \u2014 individual quote",cobb:"COBB custom tuning \u2014 quote after setup review",etune:"Single-fuel AP tune \u2014 $400",porsche:"Porsche tuning / project \u2014 quote after setup review",standalone:"Standalone project / additional work \u2014 individual quote",package:"ECU sales / complete package \u2014 individual quote"};const tracksideNote="Trackside/event support: include the event location and dates, vehicle, ECU, fuel, current calibration, testing goals and the support available from your team. Availability, travel, scope and price are agreed before booking.";if(Object.hasOwn(i,a)){if(t.elements.tuning_interest.value=i[a],a==="road"){const e=document.getElementById("inquiry-service-context");e&&(e.textContent="Orange County road / dyno tuning: include your city, preferred dates, vehicle, fuel and modifications. For road tuning, plan to leave the car for the day and arrange transportation. If you have a dyno location arranged, include its name, location and dyno type. Scope, price and session arrangements are confirmed before booking.",e.hidden=!1)}const n=r.get("vehicle");n&&(t.elements.vehicle.placeholder="Exact year and model \u2014 "+n.slice(0,200));const o=a==="cobb"?"COBB Accessport":r.get("platform");if([...t.elements.platform.options].some(e=>e.value===o))t.elements.platform.value=o;if(a==="cobb"){const e=document.getElementById("inquiry-service-context");e&&(e.textContent="COBB setup review: include your exact year, model, engine, transmission, market and Accessport details if known. Compatibility, scope and price are confirmed before payment.",e.hidden=!1)}if(a==="race-features"){const e=document.getElementById("inquiry-service-context");e&&(e.textContent="Track feature review: include the exact ECU and firmware, gearbox, current calibration, sensors and activation controls. Feature packages start at $150, with final pricing based on complexity and customization. Scope, support and validation are agreed before payment.",e.hidden=!1)}if(a==="trackside-support"){const e=document.getElementById("inquiry-service-context");e&&(e.textContent=tracksideNote,e.hidden=!1)}if(a==="diagnostic-support"){const e=document.getElementById("inquiry-service-context");e&&(e.textContent="Troubleshooting: include the symptoms, when they occur, your ECU model, recent changes and any available logs. Review scope, session arrangements, price and deliverables are agreed before payment.",e.hidden=!1)}if(a==="porsche"){t.elements.vehicle.placeholder="Year and model, e.g. 2018 Porsche 911 Turbo S";const e=document.getElementById("inquiry-service-context");e&&(e.textContent="Porsche setup review: include your exact model year, model and transmission. Scope and pricing are confirmed after review.",e.hidden=!1)}if(a==="standalone"||a==="package"){const e=document.getElementById("inquiry-service-context");e&&(e.textContent=a==="package"?"ECU package review: tell me about the engine, intended use and equipment you already own. Hardware, installation responsibilities and calibration are quoted for your project.":"Standalone project review: include your exact ECU model, engine specification, current running condition and location. Equipment, calibration and travel are scoped before a quote.",e.hidden=!1)}}if(Object.hasOwn(ecutekReviewServices,a)){ecutekServiceField=document.createElement("input");ecutekServiceField.type="hidden";ecutekServiceField.name="service";ecutekServiceField.value=a;t.append(ecutekServiceField);t.elements.platform.value=ecutekReviewPlatform;t.elements.vehicle.placeholder="e.g. 2024 Toyota GR86";const context=document.getElementById("inquiry-service-context");if(context){context.textContent="EcuTek "+ecutekReviewServices[a]+" setup review: include your exact year, model, market, transmission, fuel, modifications and existing EcuTek equipment. Hardware, licensing, compatibility and any additional work are confirmed separately before file delivery.";context.hidden=false;}}const standaloneLabels={"single":"Standalone single fuel — project review","flex":"Standalone flex fuel — project review","retune":"Standalone retune — existing Keith calibration","startup":"Standalone startup map — project review","setup":"Standalone setup & first start — project review"},standaloneNotes={single:"Single-fuel review: tell me your ECU, fuel, running condition and proposed dyno or testing setup. No payment is due until the scope is confirmed.",flex:"Flex-fuel review: include the ethanol sensor, fuels, fuel system and proposed testing setup. No payment is due until the scope is confirmed.",retune:"Retune review: include your prior Keith order and what changed. Other tuners’ files and major setup changes are quoted separately.",startup:"Startup map review: send your exact ECU, engine, injectors, sensors and available wiring details. This is a starting file, not a finished tune.",setup:"First-start review: send your ECU and hardware details, current wiring and running condition, and who will be at the vehicle for a live session. First start is not guaranteed."};const explicitScope=r.get("standalone_scope");if(a==="standalone-project"&&Object.hasOwn(standaloneLabels,explicitScope))t.elements.tuning_interest.value=standaloneLabels[explicitScope];const requestedPlatform=r.get("platform");if([...t.elements.platform.options].some(option=>option.value===requestedPlatform))t.elements.platform.value=requestedPlatform;if(globalThis.crypto?.randomUUID){const n="TBK-"+new Date().toISOString().slice(0,10).replaceAll("-","")+"-"+crypto.randomUUID().toUpperCase();t.elements.inquiry_reference.value=n,document.getElementById("inquiry-reference").textContent="Your inquiry reference: "+n}document.querySelectorAll("[data-base-map]").forEach(n=>n.addEventListener("click",()=>{t.elements.tuning_interest.value="Base map \u2014 $50";const o=document.getElementById("inquiry-service-context");o&&(o.textContent="Base map review: a starting calibration for an approved setup and agreed use. Follow-up tuning is scoped separately.",o.hidden=!1)})),document.querySelectorAll("[data-ecu-package]").forEach(n=>n.addEventListener("click",()=>{t.elements.tuning_interest.value=i.package,t.elements.platform.value="Help choosing";const o=document.getElementById("inquiry-service-context");o&&(o.textContent="ECU package review: tell me about the engine, intended use and equipment you already own. Hardware, installation responsibilities and calibration are quoted for your project.",o.hidden=!1)})),document.querySelectorAll("[data-open-source]").forEach(n=>n.addEventListener("click",()=>{t.elements.tuning_interest.value="Help choosing",t.elements.platform.value="Open source / unsure which tools";const o=document.getElementById("inquiry-service-context");o&&(o.textContent="Open-source setup review: include your ECU/ROM and interface if known. EcuFlash, RomRaider and Atlas compatibility is checked for your vehicle before a quote.",o.hidden=!1)})),document.querySelectorAll("[data-etune]").forEach(n=>n.addEventListener("click",()=>{t.elements.tuning_interest.value="Single-fuel AP tune \u2014 $400";const o=document.getElementById("inquiry-service-context");o&&(o.textContent="Custom e-tune review: send your exact vehicle, modifications, fuel and goals. Ask any compatibility or revision-scope questions before choosing checkout.",o.hidden=!1)}));const s=new Map([[i.road,"Orange County road / dyno tuning: include your city, preferred dates, vehicle, fuel and modifications. For road tuning, plan to leave the car for the day and arrange transportation. If you have a dyno location arranged, include its name, location and dyno type. Scope, price and session arrangements are confirmed before booking."],[i.cobb,"COBB setup review: include your exact year, model, engine, transmission, market and Accessport details if known. Compatibility, scope and price are confirmed before payment."],[i.etune,"Custom e-tune review: send your exact vehicle, modifications, fuel and goals. Ask any compatibility or revision-scope questions before choosing checkout."],[i.porsche,"Porsche setup review: include your exact model year, model and transmission. Scope and pricing are confirmed after review."],[i.standalone,"Standalone project review: include your exact ECU model, engine specification, current running condition and location. Equipment, calibration and travel are scoped before a quote."],[i.package,"ECU package review: tell me about the engine, intended use and equipment you already own. Hardware, installation responsibilities and calibration are quoted for your project."],["Base map \u2014 $50","Base map review: a starting calibration for an approved setup and agreed use. Follow-up tuning is scoped separately."]]);s.set(ecutekReviewInterest,"EcuTek BRZ / FR-S / 86 / GR86 setup review: include your vehicle, hardware, fuel and existing EcuTek equipment. Compatibility and scope are confirmed before file delivery; hardware and licensing are separate.");s.set(i["trackside-support"],tracksideNote);s.set(i["diagnostic-support"],"Troubleshooting: include the symptoms, when they occur, your ECU model, recent changes and any available logs. Review scope, session arrangements, price and deliverables are agreed before payment.");for(const key of Object.keys(standaloneLabels))s.set(standaloneLabels[key],standaloneNotes[key]);s.set(i["standalone-project"],"Standalone setup review: include your ECU, engine, fuel, running condition and proposed testing setup. No payment is due until we agree on scope and price.");function d(){const n=document.getElementById("inquiry-service-context");n&&(n.textContent=s.get(t.elements.tuning_interest.value)||"",n.hidden=!n.textContent),t.elements.vehicle.placeholder="Exact year, make and model"}t.elements.tuning_interest.addEventListener("change",d);if(t.elements.tuning_interest.value.startsWith("Standalone")&&a==="standalone-project"){const q=t.elements.tuning_interest.closest(".inquiry-details");if(q)q.open=true;t.elements.tuning_interest.dispatchEvent(new Event("change",{bubbles:true}));}
// An inquiry from the guide has no package, price or checkout to return to.
// Keep the existing service, platform and finder paths independent.
const review = r.get("setup_review");
const reviewInterest = review === "hks-gr86" ? "HKS GR86 package — EcuTek quote" : ecutekReviewInterest;
const interest = t.elements.tuning_interest, platform = t.elements.platform;
const fromReview = location.hash === "#request" && r.getAll("setup_review").length === 1 &&
 ["brz-86", "hks-gr86"].includes(review) &&
 !["service","platform","finder","hardware_option","vehicle"].some(key => r.has(key)) &&
 !interest.value && !platform.value;
function reviewPairActive(){
 return fromReview && interest.value === reviewInterest && platform.value === ecutekReviewPlatform;
}
if(fromReview){
 // Keep the purchase link and invoice reminder below this no-payment request.
 const purchase = t.querySelector(".inquiry-purchase-path");
 if(purchase){
  const movePurchase = () => t.append(purchase);
  if(document.readyState === "complete") movePurchase();
  else document.addEventListener("DOMContentLoaded", movePurchase, {once:true});
 }
 const intro = t.querySelector(".inquiry-intro");
 if(intro) intro.hidden = true;
 if(review === "hks-gr86"){
  const option = document.createElement("option");
  option.textContent = reviewInterest;
  interest.add(option, 1);
  s.set(reviewInterest, "Include your model year, transmission, fuel and modifications. I’ll confirm the HKS kit, supporting parts, hardware and licensing in your quote.");
 }
 interest.value = reviewInterest;
 platform.value = ecutekReviewPlatform;
 d();
 t.elements.vehicle.placeholder = review === "hks-gr86" || r.get("build") === "thomas-gr86" ? "e.g. 2024 Toyota GR86" : "e.g. 2017 BRZ or 2024 GR86";
 // Discard a suggested companion field when the customer changes direction.
 interest.addEventListener("change", () => {
  if(interest.value !== reviewInterest && interest.value !== ecutekReviewInterest &&
     platform.value === ecutekReviewPlatform) platform.value = "";
 });
 platform.addEventListener("change", () => {
  if(platform.value !== ecutekReviewPlatform &&
     (interest.value === reviewInterest || interest.value === ecutekReviewInterest)){
   interest.value = "";
   d();
  }
 });
}
const selection=document.createElement("p");selection.className="form-note";selection.id="inquiry-selection";selection.setAttribute("aria-live","polite");const contextNode=document.getElementById("inquiry-service-context");const intro=t.querySelector(".inquiry-intro");if(intro)intro.after(selection);else t.prepend(selection);const hardwareField=document.createElement("label");hardwareField.className="form-note";hardwareField.htmlFor="hardware-option";hardwareField.textContent="Hardware option";const hardwareSelect=document.createElement("select");hardwareSelect.id="hardware-option";hardwareSelect.name="hardware_option";hardwareSelect.setAttribute("aria-label","Hardware option");for(const [value,label] of [["","Help me choose"],["ecu-only","ECU only"],["complete-sti-package","Complete ECU package"]]){const option=document.createElement("option");option.value=value;option.textContent=label;hardwareSelect.append(option);}hardwareField.append(hardwareSelect);if(contextNode)contextNode.after(hardwareField);else selection.after(hardwareField);const requestedHardware=r.get("hardware_option");if(["ecu-only","complete-sti-package"].includes(requestedHardware))hardwareSelect.value=requestedHardware;hardwareSelect.addEventListener("change",showSelection);let chosenPackage=null;
function syncPackage(){
 const field=t.elements.namedItem('hardware_package_selection');
 if(!field){chosenPackage=null;return;}
 const controls=[t.elements.tuning_interest.value,t.elements.platform.value,hardwareSelect.value];
 if(!chosenPackage||field.value!==chosenPackage.value){
  chosenPackage={value:field.value,controls};
  return;
 }
 if(controls.some((value,index)=>value!==chosenPackage.controls[index])){
  field.remove();
  document.getElementById('hardware-package-context')?.remove();
  chosenPackage=null;
 }
}
// The finder validates the entire choice set before offering a review.
t.addEventListener('tbk-standalone-finder',({detail:{job,fuel,ecu}})=>{
 const section=t.querySelector('#finder-handoff');
 if(!section||interest.value||platform.value)return;
 const scope=job==='retune'?'retune':job==='base'?'startup':job==='new'?fuel:null;
 const service=standaloneLabels[scope]||i['standalone-project'];
 if(!Array.from(interest.options).some(o=>o.value===service)||
    !Array.from(platform.options).some(o=>o.value===ecu))return;
 section.setAttribute('data-standalone-review','');
 interest.value=service;
 platform.value=ecu;
 const details=interest.closest('.inquiry-details');
 if(details)details.open=true;
 interest.dispatchEvent(new Event('change',{bubbles:true}));

 // A manual choice takes precedence. Don't send the original finder
 // text alongside a contradictory selection unless the customer edits it.
 const field=section.querySelector('#finder-selections');
 const name=field.name;
 const note=section.querySelector('#finder-handoff-note');
 const initialNote=note.textContent;
 let suggested=true;
 function clearSuggestions(){
  if(!suggested)return;
  suggested=false;
  section.removeAttribute('data-standalone-review');
  for(const [el,value] of [[interest,service],[platform,ecu]]){
   if(el.value!==value)continue;
   el.value='';
   el.dispatchEvent(new Event('change',{bubbles:true}));
  }
 }
 function changed(){
  if(!suggested||(interest.value===service&&platform.value===ecu))return;
  clearSuggestions();
  field.removeAttribute('name');
  note.setAttribute('role','status');
  note.textContent='You changed the service or ECU. These earlier finder details will be left out unless you edit them.';
 }
 for(const el of [interest,platform])el.addEventListener('change',changed);
 // The package shortcut changes the selects without firing change.
 document.addEventListener('click',event=>{
  if(event.target.closest?.('[data-ecu-package]'))changed();
 });
 field.addEventListener('input',()=>{
  clearSuggestions();
  field.name=name;
  note.textContent=initialNote;
 },{once:true});
 section.querySelector('button').addEventListener('click',clearSuggestions,{once:true});
},{once:true});
// The purchase helper runs before the intake script fills the checkout
// question. Reuse the existing button and only explicitly priced services.
function syncCheckoutQuestion(){
 const link=t.querySelector('.inquiry-purchase-path a.button');
 if(!link)return;
 const fromAP=['ap-single','ap-flex','ap-single-retune','ap-flex-retune'].includes(a);
 const fromEcu=Object.hasOwn(ecutekReviewServices,a);
 if(!fromAP&&!fromEcu&&a!=='base-map')return;
 const field=t.elements.tuning_interest,platform=t.elements.platform.value;
 if(field.value===i[a]&&(!fromAP||platform==='COBB Accessport')&&(!fromEcu||platform===ecutekReviewPlatform)){
  link.href='/checkout?service='+a+'#setup';
  link.textContent='Return to checkout';
 }else if(link.textContent==='Return to checkout'){
  link.href='/shop.html#service-menu';
  link.textContent='Buy tuning online';
 }
}
function showSelection(){syncPackage();syncCheckoutQuestion();const hardwareActive=t.elements.tuning_interest.value===i.package;hardwareField.hidden=!hardwareActive;hardwareSelect.disabled=!hardwareActive;const hardwareLabel=hardwareActive&&hardwareSelect.value?hardwareSelect.options[hardwareSelect.selectedIndex].textContent:"";if(ecutekServiceField)ecutekServiceField.disabled=t.elements.tuning_interest.value!==ecutekReviewInterest||t.elements.platform.value!==ecutekReviewPlatform;const selectedInterest=ecutekServiceField&&!ecutekServiceField.disabled?"EcuTek "+ecutekReviewServices[a]+" — setup review":t.elements.tuning_interest.value;const values=[selectedInterest,reviewPairActive() ? "" : t.elements.platform.value,hardwareLabel].filter(Boolean);selection.textContent=values.length?"Selected for this inquiry: "+values.join(" · ")+". Edit under service and technical details.":"";selection.hidden=!values.length;}t.elements.tuning_interest.addEventListener("change",showSelection);t.elements.platform.addEventListener("change",showSelection);document.addEventListener("click",e=>{if(e.target.closest("[data-base-map],[data-ecu-package],[data-open-source],[data-etune]"))showSelection();});showSelection();})();
