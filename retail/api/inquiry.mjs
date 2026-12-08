import { timingSafeEqual } from 'node:crypto';

const fieldLengths = {
  name: 100, email: 254, vehicle: 200, message: 5000, service: 120,
  phone: 40, location: 120, facility: 180, preferred_dates: 200,
  vehicle_count: 3, dyno_access: 250, ecu: 120
};

function readDetails(form) {
  const details = {};
  for (const [field, limit] of Object.entries(fieldLengths)) {
    const value = (form.get(field) ?? '').trim();
    if (value.length > limit) return null;
    details[field] = value;
  }

  if (!details.name || !details.vehicle || details.message.length < 10 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email) ||
      (details.vehicle_count && !/^(?:[1-9][0-9]?|100)$/.test(details.vehicle_count))) {
    return null;
  }
  return details;
}

async function query(sql, params = []) {
  const { INQUIRY_D1_ACCOUNT_ID, INQUIRY_D1_DATABASE_ID, INQUIRY_D1_TOKEN } = process.env;
  if (!INQUIRY_D1_ACCOUNT_ID || !INQUIRY_D1_DATABASE_ID || !INQUIRY_D1_TOKEN) {
    throw new Error('D1 configuration is missing');
  }
  const endpoint = 'https://api.cloudflare.com/client/v4/accounts/' +
    INQUIRY_D1_ACCOUNT_ID + '/d1/database/' + INQUIRY_D1_DATABASE_ID + '/query';
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + INQUIRY_D1_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify({ sql, params }),
    signal: AbortSignal.timeout(5000)
  });
  const data = await response.json();
  if (!response.ok || !data.success || !data.result?.[0]?.success) {
    throw new Error('D1 query failed');
  }
  return data.result[0].results;
}

async function notify(inquiry) {
  const { INQUIRY_RESEND_TOKEN, INQUIRY_EMAIL_FROM, INQUIRY_EMAIL_TO } = process.env;
  if (!INQUIRY_RESEND_TOKEN || !INQUIRY_EMAIL_FROM || !INQUIRY_EMAIL_TO) {
    throw new Error('Inquiry email configuration is missing');
  }
  const details = JSON.parse(inquiry.details);
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + INQUIRY_RESEND_TOKEN,
      'Content-Type': 'application/json',
      'Idempotency-Key': 'tuning-inquiry/' + inquiry.id
    },
    body: JSON.stringify({
      from: INQUIRY_EMAIL_FROM,
      to: [INQUIRY_EMAIL_TO],
      reply_to: details.email,
      subject: 'New Tuned By Keith inquiry',
      text: 'Inquiry ' + inquiry.id + '\n\n' + Object.entries(details)
        .filter(([, value]) => value)
        .map(([label, value]) => label.replaceAll('_', ' ') + ': ' + value)
        .join('\n')
    }),
    signal: AbortSignal.timeout(4000)
  });
  if (!response.ok) throw new Error('Email provider rejected the notification');
  await query("UPDATE tuning_inquiries SET notified_at = datetime('now') WHERE id = ?", [inquiry.id]);
}

function authorized(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from('Bearer ' + secret);
  const supplied = Buffer.from(request.headers.get('authorization') ?? '');
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

async function retryNotifications(request) {
  if (!authorized(request)) return reply(401, { error: 'Unauthorized' });
  try {
    const pending = await query(
      'SELECT id, details FROM tuning_inquiries WHERE notified_at IS NULL ORDER BY created_at LIMIT 10'
    );
    const results = await Promise.allSettled(pending.map(notify));
    const failed = results.filter(result => result.status === 'rejected').length;
    return reply(failed ? 503 : 200, { attempted: pending.length, failed });
  } catch {
    return reply(503, { error: 'Notification retry unavailable' });
  }
}

function reply(status, data) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export default {
  async fetch(request) {
    if (request.method === 'GET') return retryNotifications(request);
    if (request.method !== 'POST') return reply(405, { error: 'Method not allowed' });

    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) {
      return reply(403, { error: 'Submit from the Tuned By Keith website.' });
    }
    if (!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) {
      return reply(415, { error: 'Unsupported form format.' });
    }
    const text = await request.text();
    if (Buffer.byteLength(text) > 65536) return reply(413, { error: 'Inquiry is too large.' });
    const form = new URLSearchParams(text);
    const id = form.get('submission_id') ?? '';
    const details = readDetails(form);
    if (!details || form.get('_honey') ||
        !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)) {
      return reply(400, { error: 'Check your name, email, vehicle and project details.' });
    }

    const payload = JSON.stringify(details);
    let saved;
    try {
      const [inserted] = await query(
        'INSERT INTO tuning_inquiries (id, details) VALUES (?, ?) ON CONFLICT(id) DO NOTHING RETURNING id',
        [id, payload]
      );
      [saved] = inserted ? [{ id, details: payload }] : await query(
        'SELECT id, details, notified_at FROM tuning_inquiries WHERE id = ?', [id]
      );
      if (!saved) throw new Error('Saved inquiry could not be confirmed');
      if (saved.details !== payload) return reply(409, { error: 'Retry with a new submission.' });
    } catch {
      console.error('Inquiry save failed');
      return reply(503, { error: 'Your inquiry could not be saved. Please try again or email Keith.' });
    }

    if (!saved.notified_at) {
      try {
        await notify(saved);
      } catch {
        console.error('Inquiry notification pending', id);
      }
    }
    return reply(200, { saved: true, inquiryId: id });
  }
};
