// The existing intake owns field values and routing. Only change the order
// and the surrounding copy for the specific question the customer chose.
(() => {
  'use strict';
  const form = document.getElementById('tune-intake');
  if (!form || location.hash !== '#request') return;

  const params = new URLSearchParams(location.search);
  const one = key => params.getAll(key).length === 1 ? params.get(key) : '';
  if (['finder', 'setup_review', 'hardware_option', 'vehicle', 'build'].some(key => params.has(key))) return;

  const platform = form.elements.platform;
  const interest = form.elements.tuning_interest;
  const sku = one('service');
  const quoted = {
    'EcuFlash + RomRaider': ['Can I tune your Subaru?', 'Tell me your year, model and fuel. If you know the ECU, ROM ID or cable, include it. I’ll check support and confirm the scope and price before you buy equipment.'],
    'Atlas': ['Will Atlas work on your WRX?', 'Tell me your year, transmission, market and fuel. Include your adapter and Atlas version if known. I’ll check support and quote the work.'],
    'MoTeC': ['Plan your MoTeC project', 'Which ECU and engine are you running? Tell me what works today and what you want to change. Include the firmware or package if known. I’ll review the scope before quoting.'],
    'Link ECU': ['Plan your Link ECU project', 'Tell me your engine, Link model and fuel. Is this a first start, a running car or a specific problem? I’ll review the project before quoting.'],
    'Emtron': ['Plan your Emtron project', 'Tell me about the engine, your Emtron model and how you use the car. Include the behavior you most want to improve so I can scope the work.'],
    'MaxxECU': ['Plan your MaxxECU project', 'Tell me your engine, MaxxECU model and what you want to change. Does the car run? Include your MTune version if you know it. I’ll review the setup before quoting.'],
    'Haltech': ['Plan your Haltech project', 'Tell me the engine, ECU model, wiring status and whether the car runs. I’ll check what you need for the next step and quote the work.']
  };
  const kind = one('platform');
  const fromGuide = !params.has('service') && !params.has('equipment') &&
    Object.hasOwn(quoted, kind) && platform?.value === kind && !interest?.value;
  const fromKit = one('equipment') === 'check' && !params.has('platform') &&
    /^ecutek-fa2(?:0|4)-(?:na|boosted-single|boosted-flex)$/.test(sku) &&
    form.querySelector('input[name=service]:enabled')?.value === sku &&
    platform?.value === 'EcuTek — BRZ / FR-S / 86 / GR86';
  // A direct quote link already selects both fields. Keep them editable and
  // avoid suggesting checkout before the visitor has described the work.
  const scope = new Map([
    ['diagnostic-support', ['ECU & datalog troubleshooting — individual quote',
      'Describe the problem', 'What happens, when did it start and what changed? Include the ECU model and mention any logs you have.']],
    ['standalone', ['Standalone project / additional work — individual quote',
      'Request a tune quote', 'Include your engine, ECU model, fuel and goals. I’ll review your setup before confirming a price.']]
  ]).get(sku);
  const fromQuote = scope && !params.has('equipment') &&
    ['Link ECU', 'Emtron', 'MoTeC', 'Haltech', 'MaxxECU', 'Standalone ECU / other'].includes(kind) &&
    platform?.value === kind && interest?.value === scope[0];
  if (!fromGuide && !fromKit && !fromQuote) return;

  const title = document.querySelector('#request > div > h2');
  const label = title?.previousElementSibling;
  const description = title?.nextElementSibling;
  const intro = form.querySelector('.inquiry-intro');
  const box = form.querySelector('.inquiry-purchase-path');
  if (!platform || !interest || !title || !label || !description || !box || !intro) return;

  const selection = [platform.value, interest.value];
  const [question, body] = fromQuote ? scope.slice(1) : fromKit ?
    ['What EcuTek gear do you need?', 'Tell me which interface and licenses you have, even if the answer is “none.” I’ll check what you can reuse and what you still need for this tune.'] : quoted[kind];
  const titleNodes = [label, title, description];
  const original = titleNodes.map(node => node.textContent);
  const anchor = document.createComment('original purchase link');
  box.before(anchor);
  const initialIntro = intro.hidden;

  function refresh() {
    const match = platform.value === selection[0] && interest.value === selection[1] &&
      (!fromKit || form.querySelector('input[name=service]:enabled')?.value === sku);
    const copy = match ? ['SETUP REVIEW · NO PAYMENT REQUIRED', question, body] : original;
    titleNodes.forEach((node, index) => { node.textContent = copy[index]; });
    intro.hidden = match || initialIntro;
    if (match) form.append(box);
    else anchor.after(box);
  }
  // Clear only the suggested companion, never a shopper's own replacement.
  let suggested = !fromQuote;
  function dropSuggestion(event) {
    const other = event.target === interest ? platform : interest;
    const index = other === platform ? 0 : 1;
    if (suggested && event.target.value !== selection[1 - index]) {
      suggested = false;
      if (selection[index] && other.value === selection[index]) {
        other.value = '';
        other.dispatchEvent(new Event('change', {bubbles: true}));
      }
    }
    refresh();
  }
  [interest, platform].forEach(field => field.addEventListener('change', dropSuggestion));
  // The package link fills both selects without firing a change event.
  document.addEventListener('click', event => {
    if (event.target.closest?.('[data-ecu-package]')) {
      suggested = false;
      refresh();
    }
  });
  window.addEventListener('pageshow', refresh);
  refresh();
})();
