const assert = require('node:assert/strict');
const {parse,findPulls,estimate}=require('../retail/virtual-dyno-core.js');
function synthetic(meta='2024 USDM WRX MT',pedal=100,gear=4){
 let rows=['Time (sec),RPM (RPM),Boost (psi),Calculated Load (g/rev),Accel Position (%),Throttle Pos (%),Gear Position (gear),['+meta+']'];
 for(let i=0;i<400;i++){let rpm=2500+i*9;rows.push([i*.02,rpm,18,3.35-.0002*Math.max(0,rpm-3100),pedal,100,gear,0].join(','));}
 return rows.join('\n');
}
const log=parse(synthetic());assert.equal(log.platform,'FA24');
const pulls=findPulls(log);assert.equal(pulls.length,1);
const result=estimate(pulls[0]);assert.ok(result.ph.hp>360&&result.ph.hp<420);assert.ok(result.pt.tq>350&&result.pt.tq<400);
for(const p of result.points)assert.ok(Math.abs(p.hp-p.tq*p.rpm/5252)<1e-7);
assert.equal(parse(synthetic('2018 USDM WRX MT')).platform,'unsupported');
assert.equal(parse(synthetic('2024 USDM WRX CVT')).platform,'unsupported');
assert.equal(parse(synthetic('2024 USDM WRX AT')).platform,'unsupported');
assert.equal(parse(synthetic('2018 USDM WRX MT [Reflash:2024 USDM WRX MT]')).platform,'unsupported');
assert.equal(parse(synthetic('2024 USDM WRX MT STI')).platform,'unsupported');
assert.equal(findPulls(parse(synthetic('2024 USDM WRX MT',20))).length,0);
assert.equal(findPulls(parse(synthetic('2024 USDM WRX MT',100,0))).length,0);
assert.throws(()=>parse('nothing here'));
assert.equal(findPulls(parse(synthetic()+ '\n'+synthetic().split('\n').slice(1).join('\n'))).length,2);
console.log('Virtual dyno synthetic checks passed');
