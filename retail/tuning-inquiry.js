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

    window.dataLayer = window.dataLayer || [];
    status.textContent = 'Inquiry received.';
    let redirected = false;
    const showConfirmation = () => {
      if (redirected) return;
      redirected = true;
      window.location.assign('/inquiry-received.html');
    };
    window.setTimeout(showConfirmation, 1500);
    window.dataLayer.push({
      event: 'tuning_inquiry_saved',
      transaction_id: submissionId,
      eventCallback: showConfirmation,
      eventTimeout: 1500
    });
  });
})();
