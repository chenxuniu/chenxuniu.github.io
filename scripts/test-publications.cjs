const assert = require('node:assert/strict');
const { BASE_URL, VIEWPORTS, launchBrowser, openPage, settle, assertNoHorizontalOverflow, runCheck } =
  require('./e2e-browser.cjs');

const THEMES = [
  { id: 'energy-ai-hpc', name: 'Energy-Efficient AI & HPC Systems', count: 6 },
  { id: 'llm-hardware-design', name: 'LLMs for Hardware Design', count: 3 },
  { id: 'scientific-data', name: 'Scientific Data Management', count: 4 },
  { id: 'security', name: 'Security', count: 1 },
];
const TOTAL_PAPERS = 14;
const ALL_PAPERS_LABEL = `All (${TOTAL_PAPERS})`;

function visibleTitles(page) {
  return page.locator('.paper-box:visible .paper-title').allInnerTexts();
}

async function assertCitationOrder(page) {
  const counts = await page.locator('.paper-box:visible .paper-citations strong')
    .allInnerTexts();
  const numeric = counts.map(Number);
  assert.deepEqual(numeric, [...numeric].sort((a, b) => b - a),
    'Publications appear in descending numeric citation order');
}

async function checkSecurityPreprint(browser) {
  const { context, page, errors } = await openPage(browser, '/publications/?theme=security');
  await page.locator('.paper-filters').waitFor({ state: 'visible' });
  const filter = page.getByRole('button', { name: 'Security (1)', exact: true });
  assert.equal(await filter.count(), 1, 'Publications offers a Security filter');
  assert.equal(await filter.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await visibleTitles(page), [
    'Attestation is All You Need: Toward a Zero-Trust Architecture for HPC AI Agents.',
  ]);
  const paper = page.locator('.paper-box:visible');
  assert.equal(await paper.locator('.paper-authors strong').innerText(), 'Chenxu Niu');
  assert.match(await paper.locator('.paper-note').innerText(), /arXiv preprint/);
  assert.equal(await paper.getByRole('link', { name: 'PDF (arXiv v1)', exact: true }).getAttribute('href'),
    'https://arxiv.org/pdf/2611.32958v1');
  assert.match(await paper.locator('.paper-citations').getAttribute('href'), /M3ejUd6NZC8C/);
  const image = paper.locator('img');
  await image.scrollIntoViewIfNeeded();
  await page.waitForFunction(element => element.complete && element.naturalWidth > 0, await image.elementHandle());
  const bibUrl = await paper.getByRole('link', { name: 'BibTeX', exact: true }).getAttribute('href');
  assert.equal((await page.request.get(BASE_URL + bibUrl)).ok(), true);
  assert.deepEqual(errors, []);
  await context.close();
}

async function checkConferenceVersions(browser) {
  const { context, page, errors } = await openPage(browser, '/publications/');
  const pdf = '/assets/pdf/neurips2026-one-over-w-law.pdf';
  const microPdf = '/assets/pdf/iccad2026-microevo-arxiv-v2.pdf';
  const law = page.locator('.paper-box').filter({ hasText: 'The 1/W Law:' });
  const micro = page.locator('.paper-box').filter({ hasText: 'MicroEvo:' });
  assert.equal(await law.getAttribute('data-themes'), 'energy-ai-hpc');
  assert.equal(await law.locator('.paper-title a').getAttribute('href'), pdf);
  assert.deepEqual(await law.locator('.paper-links a').allInnerTexts(), ['PDF', 'Code', 'BibTeX']);
  assert.equal(await law.getByRole('link', { name: 'Code', exact: true }).getAttribute('href'),
    'https://github.com/BokwaiHo/gpu-fleet-sim');
  assert.match(await law.locator('.paper-citations').getAttribute('href'), /:4TOpqqG69KYC$/);
  assert.match(await law.locator('.paper-note').innerText(), /Camera-ready/);
  assert.equal(await micro.locator('.paper-title a').getAttribute('href'), 'https://arxiv.org/abs/2608.06183v2');
  for (const [paper, url, bibPattern] of [[law, pdf, /Chen, Huamin.*Niu, Chenxu/], [micro, microPdf, /2608\.06183v2/]]) {
    const link = paper.locator('.paper-links a').filter({ hasText: /^PDF/ });
    assert.equal(await link.getAttribute('href'), url);
    assert.equal((await page.request.get(BASE_URL + url)).ok(), true);
    const bib = await paper.getByRole('link', { name: 'BibTeX' }).getAttribute('href');
    assert.match(await (await page.request.get(BASE_URL + bib)).text(), bibPattern);
    await paper.locator('img').scrollIntoViewIfNeeded();
    await paper.locator('img').evaluate(img => img.decode());
  }
  await page.goto(BASE_URL + '/cv/');
  const reviewed = page.locator('ol.cv-publications');
  assert.deepEqual(await reviewed.evaluateAll(lists => lists.map(ol => ol.start)), [12, 10, 5, 3, 2, 1]);
  assert.equal(await reviewed.locator('li').count(), 12);
  assert.equal(await page.locator('.cv-pub-year').first().innerText(), '2027');
  const accepted = reviewed.first().locator('li');
  assert.equal(await accepted.count(), 2);
  assert.match(await accepted.first().innerText(), /Where Does a Hardware Change Act\?.*ICLR '27\), 2027\. Accepted\.$/s);
  assert.match(await accepted.last().innerText(), /ECHO: Measurement-Driven.*SIGMETRICS '27\), 2027\. Accepted\.$/s);
  assert.equal(await accepted.locator('a').count(), 0);
  assert.equal(await page.locator('.cv-pub-title', { hasText: 'The 1/W Law:' }).count(), 1);
  const papers2026 = reviewed.nth(1).locator('li');
  assert.equal(await papers2026.first().locator('a').first().getAttribute('href'), pdf);
  assert.equal(await papers2026.first().getByRole('link', { name: 'Code' }).getAttribute('href'),
    'https://github.com/BokwaiHo/gpu-fleet-sim');
  assert.equal(await papers2026.nth(1).locator('a').first().getAttribute('href'), microPdf);
  assert.deepEqual(errors, []);
  await context.close();
  console.log('Conference versions, assets and CV numbering passed');
}

async function checkFilters(browser) {
  const { context, page, errors } = await openPage(browser, '/publications/');
  const filters = page.getByRole('group', { name: 'Filter publications by research theme' });
  await filters.waitFor({ state: 'visible' });
  const status = page.getByRole('status');
  const all = filters.getByRole('button', { name: ALL_PAPERS_LABEL });
  assert.equal(await all.getAttribute('aria-pressed'), 'true');
  assert.equal((await visibleTitles(page)).length, TOTAL_PAPERS);
  await assertCitationOrder(page);
  const stats = page.getByRole('group', { name: 'Overall publication statistics' });
  const summary = await stats.locator('span').allInnerTexts();
  const counts = (await page.locator('.paper-citations strong').allInnerTexts()).map(Number);
  assert.deepEqual(summary.slice(0, 2), [
    `${TOTAL_PAPERS} Publications`, `${counts.reduce((sum, n) => sum + n, 0)} Citations`,
  ]);
  assert.match(summary[2], /^\d+ h-index$/);
  assert.match(summary[3], /^\d+ i10-index$/);
  const titleLinks = page.locator('.paper-title a');
  assert.equal(await titleLinks.filter({ hasText: 'TokenPowerBench' }).getAttribute('href'),
    'https://doi.org/10.1609/aaai.v40i38.40535', 'Titles link to the DOI first');
  assert.equal(await titleLinks.filter({ hasText: 'TokenPowerSandbox' }).getAttribute('href'),
    'https://doi.org/10.48550/arXiv.2608.18149');
  const law = page.locator('.paper-box').filter({ hasText: 'The Token-Energy Law of LLM Decode' });
  assert.equal(await law.count(), 1);
  assert.equal(await law.getAttribute('data-themes'), 'energy-ai-hpc');
  assert.equal(await law.locator('.paper-title a').getAttribute('href'),
    'https://doi.org/10.48550/arXiv.2610.28576');
  assert.equal((await law.locator('.paper-note').innerText()).trim(), 'arXiv preprint (v1).');
  assert.match(await law.locator('.paper-citations').getAttribute('href'), /ULOm3_A8WrAC/);
  for (const label of ['PDF (arXiv v1)', 'BibTeX']) {
    const response = await page.request.get(BASE_URL + await law.getByRole('link', { name: label, exact: true }).getAttribute('href'));
    assert.equal(response.ok(), true, `${label} for Token-Energy Law is available`);
  }
  const image = law.locator('img');
  assert.equal(await image.getAttribute('src'), '/images/token-energy-law-at-a-glance.png');
  await image.scrollIntoViewIfNeeded();
  await page.waitForFunction(element => element.complete && element.naturalWidth > 0, await image.elementHandle());

  const rtl = page.locator('.paper-box').filter({ hasText: 'RTLocating:' });
  assert.equal(await rtl.count(), 1);
  assert.equal(await rtl.getAttribute('data-themes'), 'llm-hardware-design');
  assert.equal((await rtl.locator('.paper-note').innerText()).trim(), 'arXiv preprint (v1); under review.');
  assert.equal(await rtl.locator('.paper-title a').getAttribute('href'), 'https://doi.org/10.48550/arXiv.2603.00434');
  assert.match(await rtl.locator('.paper-citations').getAttribute('href'), /roLk4NBRz8UC/);
  for (const label of ['PDF (arXiv v1)', 'BibTeX']) {
    const url = await rtl.getByRole('link', { name: label, exact: true }).getAttribute('href');
    assert.equal((await page.request.get(BASE_URL + url)).ok(), true, `RTLocating ${label} is available`);
  }
  const rtlImage = rtl.locator('img');
  assert.equal(await rtlImage.getAttribute('src'), '/images/rtlocating-figure2.png');
  await rtlImage.scrollIntoViewIfNeeded();
  await page.waitForFunction(element => element.complete && element.naturalWidth > 0, await rtlImage.elementHandle());

  for (const theme of THEMES) {
    const button = filters.getByRole('button', { name: `${theme.name} (${theme.count})` });
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.equal(await all.getAttribute('aria-pressed'), 'false');
    assert.equal((await visibleTitles(page)).length, theme.count, theme.name);
    assert.deepEqual(await stats.locator('span').allInnerTexts(), summary);
    await assertCitationOrder(page);
    assert.equal(new URL(page.url()).searchParams.get('theme'), theme.id);
    assert.equal(await status.innerText(), `Showing ${theme.count} of ${TOTAL_PAPERS} publications`);
  }
  await filters.getByRole('button', { name: 'Scientific Data Management (4)' }).click();
  const scientific = await visibleTitles(page);
  assert.ok(scientific.every(title => /^(ICEAGE|PSQS|Kv2vec|Exploring Metadata Search)/.test(title)),
    scientific.join('\n'));

  await all.click();
  assert.equal((await visibleTitles(page)).length, TOTAL_PAPERS);
  assert.equal(new URL(page.url()).search, '');
  assert.equal(errors.length, 0, errors.join('\n'));
  await context.close();

  const linked = await openPage(browser, '/publications/?theme=llm-hardware-design');
  const titles = await visibleTitles(linked.page);
  assert.equal(titles.length, 3);
  assert.ok(titles.some(title => title.startsWith('FIXME')) && titles.some(title => title.startsWith('MicroEvo')));
  assert.ok(titles.some(title => title.startsWith('RTLocating')));
  assert.equal(linked.errors.length, 0, linked.errors.join('\n'));
  await linked.context.close();

  const unknown = await openPage(browser, '/publications/?theme=%3Cscript%3E');
  assert.equal((await visibleTitles(unknown.page)).length, TOTAL_PAPERS, 'Unknown themes show every paper');
  assert.equal(await unknown.page.getByRole('button', { name: ALL_PAPERS_LABEL }).getAttribute('aria-pressed'), 'true');
  assert.equal(unknown.errors.length, 0, unknown.errors.join('\n'));
  await unknown.context.close();
  console.log('Theme filters, shareable URLs and unknown themes passed');
}

async function checkCopy(browser) {
  const { context, page, errors } = await openPage(browser, '/publications/');
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE_URL });
  const copyButtons = page.getByRole('button', { name: /^Copy BibTeX:/ });
  assert.equal(await copyButtons.count(), TOTAL_PAPERS, 'Every BibTeX link gets a copy button');
  const target = await copyButtons.first().boundingBox();
  assert.ok(target.height >= 24 && target.width >= 24, `Copy target is at least 24px: ${JSON.stringify(target)}`);
  const button = page.getByRole('button', { name: /^Copy BibTeX: TokenPowerBench/ });
  await button.click();
  await page.waitForFunction(element => element.textContent.trim() === 'Copied', await button.elementHandle());
  const expected = await (await page.request.get(BASE_URL + '/assets/bib/aaai2026-tokenpowerbench.bib')).text();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), expected);

  await page.route('**/assets/bib/aaai2026-fixme.bib', route => route.fulfill({ status: 404, body: 'missing' }));
  const failing = page.getByRole('button', { name: /^Copy BibTeX: FIXME/ });
  await failing.click();
  await page.waitForFunction(element => element.textContent.trim() === 'Copy failed', await failing.elementHandle());
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), expected,
    'A failed copy leaves the previous clipboard contents');
  const fallback = failing.locator('xpath=ancestor::p[1]').getByRole('link', { name: 'BibTeX' });
  assert.equal(await fallback.isVisible(), true, 'The download link stays available after a failed copy');
  assert.equal(errors.length, 0, errors.join('\n'));
  await context.close();

  const home = await openPage(browser, '/');
  assert.equal(await home.page.getByRole('button', { name: /^Copy BibTeX:/ }).count(), 5);
  const selectedLaw = home.page.locator('.paper-box', { hasText: 'The 1/W Law:' });
  assert.equal(await selectedLaw.getByRole('link', { name: 'Code' }).getAttribute('href'),
    'https://github.com/BokwaiHo/gpu-fleet-sim');
  assert.equal(await home.page.locator('.publication-stats').count(), 0);
  const selectedMicro = home.page.locator('.paper-box', { hasText: 'MicroEvo:' });
  assert.equal(await selectedMicro.locator('.badge').innerText(), 'ICCAD 2026');
  assert.equal(await selectedMicro.locator('.paper-title a').getAttribute('href'),
    'https://arxiv.org/abs/2608.06183v2');
  assert.equal(await home.page.locator('.paper-title').filter({ hasText: 'The Token-Energy Law of LLM Decode' }).count(), 0);
  assert.equal(await home.page.locator('.paper-title').filter({ hasText: 'RTLocating:' }).count(), 0);
  assert.equal(await home.page.getByText('Attestation is All You Need', { exact: false }).count(), 0);
  await assertCitationOrder(home.page);
  assert.equal(await home.page.getByRole('group', { name: 'Filter publications by research theme' }).count(), 0,
    'Selected publications on the homepage are not filtered');
  assert.equal(home.errors.length, 0, home.errors.join('\n'));
  await home.context.close();
  console.log('BibTeX copy, failure fallback and homepage buttons passed');
}

// A paper without `themes:` in the data must not leak into every theme filter.
async function checkPaperWithoutThemes(browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route(url => new URL(url).pathname === '/publications/', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(' data-themes="scientific-data"', '');
    await route.fulfill({ response, body });
  });
  await page.goto(BASE_URL + '/publications/?theme=energy-ai-hpc', { waitUntil: 'domcontentloaded' });
  await page.locator('.paper-filters').waitFor({ state: 'visible' });
  assert.equal((await visibleTitles(page)).length, 6, 'An unthemed paper is hidden while a theme is selected');
  assert.equal(await page.getByRole('status').innerText(), `Showing 6 of ${TOTAL_PAPERS} publications`);
  await page.getByRole('button', { name: ALL_PAPERS_LABEL }).click();
  assert.equal((await visibleTitles(page)).length, TOTAL_PAPERS);
  assert.equal(errors.length, 0, errors.join('\n'));
  await context.close();
  console.log('Papers without themes only appear under All');
}

async function checkUrlHandling(browser) {
  const { context, page, errors } = await openPage(browser, '/publications/?ref=cv#top');
  await page.locator('.paper-filters').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: /^LLMs for Hardware Design/ }).click();
  const url = new URL(page.url());
  assert.equal(url.searchParams.get('ref'), 'cv', 'Other query parameters are kept');
  assert.equal(url.searchParams.get('theme'), 'llm-hardware-design');
  assert.equal(url.hash, '#top', 'The fragment is kept');
  assert.equal(errors.length, 0, errors.join('\n'));
  await context.close();

  const unknown = await openPage(browser, '/publications/?theme=%3Cscript%3E&ref=cv');
  await unknown.page.locator('.paper-filters').waitFor({ state: 'visible' });
  assert.equal(new URL(unknown.page.url()).search, '?ref=cv', 'Unknown themes are removed from the URL');
  await unknown.context.close();
  console.log('Filter URLs keep other parameters and drop unknown themes');
}

async function checkCopyRobustness(browser) {
  const { context, page, errors } = await openPage(browser, '/publications/');
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE_URL });
  let requests = 0;
  await page.route('**/assets/bib/aaai2026-tokenpowerbench.bib', async route => {
    requests += 1;
    await new Promise(resolve => setTimeout(resolve, 600));
    await route.continue();
  });
  const button = page.getByRole('button', { name: /^Copy BibTeX: TokenPowerBench/ });
  await button.click();
  await button.click();
  await button.click();
  await page.waitForFunction(element => element.textContent.trim() === 'Copied', await button.elementHandle());
  assert.equal(requests, 1, 'Clicks while a copy is pending are ignored');
  const announcer = page.locator('.visually-hidden[aria-live="polite"]');
  assert.equal(await announcer.getAttribute('aria-atomic'), 'true');
  assert.equal(await announcer.textContent(), 'BibTeX copied to clipboard');
  await page.waitForFunction(element => element.textContent.trim() === 'Copy', await button.elementHandle(),
    { timeout: 4000 });
  assert.equal(await announcer.textContent(), '', 'The announcement clears so a repeat copy is announced again');
  assert.equal(errors.length, 0, errors.join('\n'));
  const expected = await (await page.request.get(BASE_URL + '/assets/bib/aaai2026-tokenpowerbench.bib')).text();
  await context.close();

  const variants = [
    ['without ClipboardItem', () => { delete window.ClipboardItem; }],
    ['when ClipboardItem rejects promise values', () => {
      window.ClipboardItem = function () { throw new TypeError('Promise values are not supported'); };
    }],
  ];
  for (const [label, init] of variants) {
    const fallback = await browser.newContext();
    await fallback.addInitScript(init);
    await fallback.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE_URL });
    const fallbackPage = await fallback.newPage();
    const fallbackErrors = [];
    fallbackPage.on('pageerror', error => fallbackErrors.push(error.message));
    await fallbackPage.goto(BASE_URL + '/publications/', { waitUntil: 'domcontentloaded' });
    const copy = fallbackPage.getByRole('button', { name: /^Copy BibTeX: TokenPowerBench/ });
    await copy.click();
    await fallbackPage.waitForFunction(element => element.textContent.trim() === 'Copied', await copy.elementHandle());
    assert.equal(await fallbackPage.evaluate(() => navigator.clipboard.readText()), expected, label);
    assert.equal(fallbackErrors.length, 0, `${label}: ${fallbackErrors.join('\n')}`);
    await fallback.close();
  }
  console.log('BibTeX copy ignores repeat clicks, re-announces, and falls back to writeText');
}

async function checkWithoutJavaScript(browser) {
  const { context, page } = await openPage(browser, '/publications/', { javaScriptEnabled: false });
  assert.equal(await page.locator('.paper-box:visible').count(), TOTAL_PAPERS);
  await assertCitationOrder(page);
  assert.equal(await page.locator('.paper-filters').isVisible(), false);
  assert.equal(await page.locator('.publication-stats strong').count(), 4);
  assert.equal(await page.locator('.paper-copy-bib:visible').count(), 0);
  assert.equal(await page.locator('.paper-links a', { hasText: 'BibTeX' }).count(), TOTAL_PAPERS);
  await context.close();
  console.log('Publications stay complete without JavaScript');
}

async function checkLayout(browser) {
  for (const viewport of VIEWPORTS) {
    const { context, page } = await openPage(browser, '/publications/?theme=energy-ai-hpc', { viewport });
    await assertNoHorizontalOverflow(page, `/publications/ at ${viewport.width}px`);
    await settle(page);
    const law = page.locator('.paper-box').filter({ hasText: 'The 1/W Law:' });
    const badge = await law.locator('.badge').boundingBox();
    const figure = await law.locator('img').boundingBox();
    assert.ok(badge.y + badge.height <= figure.y, 'NeurIPS badge clears the figure heading');
    await page.screenshot({ path: `/tmp/chenxu-publications-${viewport.width}.png`, fullPage: false });
    await context.close();
  }
  console.log('Publications layout passed at every viewport');
}

runCheck(async () => {
  const browser = await launchBrowser();
  try {
    await checkSecurityPreprint(browser);
    await checkConferenceVersions(browser);
    await checkFilters(browser);
    await checkCopy(browser);
    await checkPaperWithoutThemes(browser);
    await checkUrlHandling(browser);
    await checkCopyRobustness(browser);
    await checkWithoutJavaScript(browser);
    await checkLayout(browser);
  } finally {
    await browser.close();
  }
});
