const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const source=fs.readFileSync(require('node:path').join(__dirname,'../retail/site-measurement.js'),'utf8');
const code=source.slice(source.indexOf('  function confirmation()'),source.indexOf('  function start()'));
const now = 10_000_000, hour = 3_600_000;
const origin = 'https://www.tunedbykeith.com';
const validReceipt = {
  time: now, receipt: 'saved-id', workspace_saved: true, inquiry_page: '/',
  analyticsAtSave: true, adsAtSave: true
};

function fixture({pending = {}, current = {}, location = {}} = {}) {
  const values = new Map([['pending', JSON.stringify({...validReceipt, ...pending})]]);
  const events = [];
  const ctx = vm.createContext({
    URLSearchParams, Date: {now: () => now},
    location: {origin, pathname: '/inquiry-received.html', search: '?inquiry_receipt=saved-id', ...location},
    referrer: origin + '/', internalVisit: false, privacySignal: false,
    pendingKey: 'pending', choice: 'yes', adsStarted: true, adsChoice: 'yes',
    inquiryPages: new Set(['/']), builds: new Set(), inquiryConversion: 'fixture', page: () => ({}),
    tag: (...args) => events.push(args), event: (...args) => events.push(args),
    sessionStorage: {getItem: key => values.get(key), removeItem: key => values.delete(key)},
    ...current
  });
  vm.runInContext(code, ctx);
  return {ctx, events, values, run: () => vm.runInContext('confirmation()', ctx)};
}

for (const [name, overrides] of [
  ['same-site return', {}],
  ['no referrer', {current: {referrer: ''}}],
  ['exactly one hour old', {pending: {time: now - hour}}]
]) {
  test(name + ' reports one conversion and one confirmation across two calls', () => {
    const f = fixture(overrides);
    f.run();
    assert.equal(f.values.has('pending'), false);
    assert.equal(f.events.length, 2);
    assert.deepEqual(f.events[0].slice(0, 2), ['event', 'conversion']);
    assert.equal(f.events[0][2].transaction_id, 'saved-id');
    assert.equal(f.events[0][2].send_to, 'fixture');
    assert.equal(f.events[1][0], 'inquiry_confirmation');
    f.run();
    assert.equal(f.events.length, 2);
  });
}

// Keep both grants valid when testing unrelated checks so missing consent
// cannot hide a regression in receipt validation.
for (const [name, overrides] of [
  ['missing save flag', {pending: {workspace_saved: undefined}}],
  ['unsaved', {pending: {workspace_saved: false}}],
  ['mismatched receipt', {pending: {receipt: 'wrong'}}],
  ['missing URL receipt', {location: {search: ''}}],
  ['wrong page', {location: {pathname: '/'}}],
  ['expired', {pending: {time: now - hour - 1}}],
  ['future', {pending: {time: now + 1}}],
  ['missing time', {pending: {time: undefined}}],
  ['non-numeric time', {pending: {time: String(now)}}],
  ['analytics withdrawn', {current: {choice: 'no'}}],
  ['test or owner visit', {current: {internalVisit: true}}],
  ['privacy signal', {current: {privacySignal: true}}],
  ['cross-site return', {current: {referrer: 'https://example.com/'}}],
  ['lookalike origin', {current: {referrer: origin + '.example.com/'}}]
]) {
  test(name + ' blocks all reporting', () => {
    const f = fixture(overrides);
    f.run();
    assert.deepEqual(f.events, []);
  });
}

test('missing or malformed stored receipts block reporting', () => {
  for (const raw of [null, '{bad']) {
    const f = fixture();
    f.values.set('pending', raw);
    f.run();
    assert.deepEqual(f.events, []);
  }
});

for (const method of ['getItem', 'removeItem']) {
  test('storage failure in ' + method + ' blocks reporting', () => {
    const f = fixture();
    f.ctx.sessionStorage[method] = () => { throw Error('storage unavailable'); };
    f.run();
    assert.deepEqual(f.events, []);
  });
}

// An undefined field is omitted by JSON.stringify, as in a legacy receipt.
for (const [name, overrides, expected] of [
  ['legacy receipt', {pending: {analyticsAtSave: undefined, adsAtSave: undefined}}, []],
  ['both denied at save', {pending: {analyticsAtSave: false, adsAtSave: false}}, []],
  ['missing analytics grant', {pending: {analyticsAtSave: undefined}}, []],
  ['analytics denied despite Ads flag', {pending: {analyticsAtSave: false}}, []],
  ['string analytics flag', {pending: {analyticsAtSave: 'true'}}, []],
  ['missing Ads grant', {pending: {adsAtSave: undefined}}, ['inquiry_confirmation']],
  ['Ads denied at save', {pending: {adsAtSave: false}}, ['inquiry_confirmation']],
  ['string Ads flag', {pending: {adsAtSave: 'true'}}, ['inquiry_confirmation']],
  ['Ads withdrawn', {current: {adsChoice: 'no'}}, ['inquiry_confirmation']],
  ['Ads inactive', {current: {adsStarted: false}}, ['inquiry_confirmation']]
]) {
  test(name + ' cannot be upgraded by later consent', () => {
    const f = fixture(overrides);
    f.run();
    assert.deepEqual(f.events.map(args => args[0]), expected);
    assert.equal(f.values.has('pending'), false);
    f.ctx.adsChoice = 'yes';
    f.ctx.adsStarted = true;
    f.run();
    assert.deepEqual(f.events.map(args => args[0]), expected);
  });
}
