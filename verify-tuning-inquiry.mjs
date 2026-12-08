import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import handler from './retail/api/inquiry.mjs';

const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('./database/tuning-inquiries.sql', import.meta.url), 'utf8'));
const events = [];
let failSave = false;
let failEmail = false;
Object.assign(process.env, {
  INQUIRY_D1_ACCOUNT_ID: 'test', INQUIRY_D1_DATABASE_ID: 'test',
  INQUIRY_D1_TOKEN: 'test', INQUIRY_RESEND_TOKEN: 'test',
  INQUIRY_EMAIL_FROM: 'inquiries@example.com', INQUIRY_EMAIL_TO: 'keith@example.com',
  CRON_SECRET: 'test'
});

globalThis.fetch = async (url, options) => {
  if (url.startsWith('https://api.cloudflare.com/')) {
    const { sql, params } = JSON.parse(options.body);
    if (failSave && sql.startsWith('INSERT')) return Response.json({ success: false }, { status: 503 });
    const results = db.prepare(sql).all(...params);
    if (sql.startsWith('INSERT') && results.length) events.push('saved');
    return Response.json({ success: true, result: [{ success: true, results }] });
  }

  assert.equal(url, 'https://api.resend.com/emails');
  const id = options.headers['Idempotency-Key'].split('/')[1];
  assert.ok(db.prepare('SELECT id FROM tuning_inquiries WHERE id = ?').get(id));
  events.push('email');
  return Response.json({}, { status: failEmail ? 500 : 200 });
};

const js = readFileSync(new URL('./retail/tuning-inquiry.js', import.meta.url), 'utf8');
async function submit(id) {
  let onSubmit;
  const button = { disabled: true };
  const status = {};
  const details = { name: 'Test', email: 'test@example.com', vehicle: '1997 Subaru Impreza', message: 'Preview-only inquiry' };
  const form = {
    action: 'https://example.com/api/inquiry',
    querySelector: () => button,
    addEventListener: (_, callback) => { onSubmit = callback; }
  };
  const window = {
    sessionStorage: { setItem(key, json) {
      assert.equal(key, 'tbk-inquiry-pending');
      const receipt = JSON.parse(json);
      assert.equal(receipt.workspace_saved, true);
      assert.ok(db.prepare('SELECT id FROM tuning_inquiries WHERE id = ?').get(receipt.receipt));
      events.push('conversion-receipt');
    } },
    location: {
      origin: 'https://example.com',
      search: '?tbk_test=1',
      pathname: '/',
      assign(url) {
        assert.equal(new URL(url).searchParams.get('tbk_test'), '1');
        assert.equal(new URL(url).searchParams.get('inquiry_receipt'), id);
      }
    }
  };
  const browser = {
    document: { getElementById: name => name === 'inquiry-form' ? form : status },
    crypto: { randomUUID: () => id },
    FormData: function () { return Object.entries(details); },
    URL, URLSearchParams, TypeError, SyntaxError, window,
    fetch: (url, init) => handler.fetch(new Request(url, init))
  };
  vm.runInNewContext(js, browser);
  await onSubmit({ preventDefault() {} });
  return { status, button };
}

failSave = true;
const failed = await submit('10000000-0000-4000-8000-000000000000');
assert.deepEqual(events, []);
assert.equal(failed.button.disabled, false);
assert.match(failed.status.textContent, /could not be saved/);
assert.equal(db.prepare('SELECT count(*) AS total FROM tuning_inquiries').get().total, 0);

failSave = false;
await submit('20000000-0000-4000-8000-000000000000');
assert.deepEqual(events.splice(0), ['saved', 'email', 'conversion-receipt']);
await submit('20000000-0000-4000-8000-000000000000');
assert.deepEqual(events.splice(0), ['conversion-receipt']);
assert.equal(db.prepare('SELECT count(*) AS total FROM tuning_inquiries').get().total, 1);

failEmail = true;
await submit('30000000-0000-4000-8000-000000000000');
assert.deepEqual(events.splice(0), ['saved', 'email', 'conversion-receipt']);
assert.equal(db.prepare('SELECT count(*) AS total FROM tuning_inquiries WHERE notified_at IS NULL').get().total, 1);

failEmail = false;
const retry = await handler.fetch(new Request('https://example.com/api/inquiry', {
  headers: { authorization: 'Bearer test' }
}));
assert.equal(retry.status, 200);
assert.deepEqual(events.splice(0), ['email']);
assert.equal(db.prepare('SELECT count(*) AS total FROM tuning_inquiries WHERE notified_at IS NULL').get().total, 0);
console.log('Passed: failed save blocks email and tracking; saved records survive email failure; authorized retry delivers pending mail.');
