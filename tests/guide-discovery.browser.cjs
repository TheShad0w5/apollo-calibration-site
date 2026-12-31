// Run from the repository root with Playwright. Optional CHROME_BIN selects installed Chrome.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../retail');
const site = 'https://www.tunedbykeith.com';
const cases = [
  ['/flex-fuel-calibration-strategy.html', '/chris-2020-sti-flex-fuel.html#dyno-records', /93-octane and E75/],
  ['/understanding-ethanol-content-sensor-behavior.html', '/2004-wrx-link-autocross.html#dyno-video', /Link G4/],
  ['/how-to-read-a-datalog-properly.html', '/james-2024-wrx-build.html#dyno-records', /BL54/],
  ['/knowledge/link-ecu.html', '/2004-wrx-link-autocross.html', /Link G4/],
  ['/knowledge/motec.html', '/armando-2015-wrx-motec-build.html#development', /2018/],
  ['/knowledge/cobb-accessport.html', '/virtual-dyno.html', /manual transmission/],
  ['/accessport-flashing-datalogging-guide.html', '/virtual-dyno.html', /manual FA24/],
  ['/knowledge/ecutek.html', '/shop.html?setup_review=brz-86#request', /PhoneFlash or wired ProECU/],
  ['/standalone-ecu-support/', '/how-to-diagnose-sync-loss.html', /engine speed but no sync/],
  ['/mary-2018-infiniti-q60-red-sport.html', '/service-unavailable.html#vr30', /VR30 EcuTek tuning is currently unavailable/]
];
async function run(width, browser) {
  const context = await browser.newContext({offline:true, serviceWorkers:'block', reducedMotion:'reduce',
    viewport:{width,height:width<768?844:900}, isMobile:width<768, hasTouch:width<768});
  const errors = [];
  await context.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    const file = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (req.method() !== 'GET' || url.origin !== site || !file.startsWith(root + path.sep) ||
      !/\.(js|css|html|woff2?|svg|webp|png|jpe?g|ico)$/i.test(file) || !fs.existsSync(file)) return route.fulfill({status:204});
    return route.fulfill({path:file,headers:{'content-security-policy':"connect-src 'none'; form-action 'none'"}});
  });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    page.on('pageerror', error => errors.push(error.message));
    for (const [from, to, wording] of cases) {
      const label = width + ' ' + from;
      await page.goto(site + from);
      const main = page.locator('main');
      assert.match(await main.textContent(), wording, label);
      const link = main.locator('a[href="'+to+'"]').last();
      if (from.startsWith('/accessport')) {
        const panel = main.locator('details').filter({has:page.locator('#fa24')}).last();
        const trigger = panel.locator('summary').first();
        await trigger.evaluate(el => el.scrollIntoView({block:'center'}));
        if (!(await panel.evaluate(el => el.open))) await trigger.click();
      }
      await link.evaluate(el => el.scrollIntoView({block:'center'}));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, label);
      assert.ok(await link.isVisible(), label);
      if (to === '/virtual-dyno.html') {
        assert.equal(await main.locator('a[href="/virtual-dyno.html"]').count(), 1);
        const description = await link.evaluate(el => el.closest('p').textContent);
        assert.match(description, /manual/i);
        assert.match(description, /FA24/);
        assert.match(description, /CSV/);
        if (from.startsWith('/accessport')) assert.ok(await link.evaluate(el => !!el.closest('#fa24')));
      }
      await Promise.all([page.waitForURL(site + to, {waitUntil:'domcontentloaded'}),link.click()]);
      if (to.includes('#')) assert.ok(await page.evaluate(() => !!document.getElementById(location.hash.slice(1))), label);
      if (to.includes('setup_review')) assert.ok(await page.locator('#tune-intake').isVisible(), label);
      if (to === '/virtual-dyno.html') assert.ok(await page.locator('#vd-reset').count(), label);
    }
    assert.deepEqual(errors, []);
    console.log(width+' px · '+cases.length+' guide journeys passed');
  } finally { await context.close(); }
}
(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_BIN || undefined, chromiumSandbox:true});
  try { await Promise.all([320,390,1440].map(width => run(width, browser))); }
  finally { await browser.close(); }
})().catch(error => { console.error(error.message.slice(0,500), error.stack.split('\n').find(s=>s.includes(' at run'))); process.exitCode = 1; });
