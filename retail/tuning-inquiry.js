(() => {
  const form = document.getElementById('inquiry-form');
  if (!form) return;

  const status = document.getElementById('inquiry-status');
  const button = form.querySelector('button[type="submit"]');
  button.disabled = false;
  let previousPayload;
  let submissionId;

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;

    const fields = new URLSearchParams(new FormData(form));
    const payload = fields.toString();
    if (payload !== previousPayload) {
      submissionId = crypto.randomUUID();
      previousPayload = payload;
    }
    fields.set('submission_id', submissionId);
    button.disabled = true;
    status.textContent = 'Sending your inquiry…';

    try {
      const response = await fetch(form.action, { method: 'POST', body: fields });
      const result = await response.json();
      if (!response.ok || result.saved !== true || result.inquiryId !== submissionId) {
        if (response.status === 409) previousPayload = undefined;
        throw new Error(result.error || 'Your inquiry could not be saved. Please try again or email Keith.');
      }
    } catch (error) {
      status.textContent = error instanceof TypeError || error instanceof SyntaxError
        ? 'Could not reach the inquiry service. Please try again or email Keith.'
        : error.message;
      button.disabled = false;
      return;
    }

    const destination = new URL('/inquiry-received.html', window.location.origin);
    const source = new URLSearchParams(window.location.search);
    if (source.get('tbk_test') === '1' || source.get('tbk_owner') === '1' ||
        (source.get('utm_source') === 'qa' && source.get('utm_medium') === 'test')) {
      destination.searchParams.set('tbk_test', '1');
    }
    try {
      window.sessionStorage.setItem('tbk-inquiry-pending', JSON.stringify({
        time: Date.now(),
        receipt: submissionId,
        workspace_saved: true,
        inquiry_page: window.location.pathname,
        build_source: source.get('build')
      }));
      destination.searchParams.set('inquiry_receipt', submissionId);
    } catch {
      // The inquiry is saved even when the browser blocks session storage.
    }
    window.location.assign(destination.href);
  });
})();
