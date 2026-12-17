const assert = require('node:assert/strict');
const { launchBrowser, openPage, runCheck } = require('./e2e-browser.cjs');

const EXPECTED_NEWS = [
  {
    logo: '/images/icons/conferences/iclr-2027.svg', logoClass: 'news-logo', datetime: '2026-12',
    href: null, emphasized: true,
    text: '2026.12 Our paper Where Does a Hardware Change Act? Intent-Conditioned Modification Support Recovery in Evolving RTL Designs has been accepted at ICLR 2027.',
  },
  {
    logo: '/images/icons/conferences/sigmetrics-2027-acm.svg', logoClass: 'news-logo', datetime: '2026-12',
    href: null, emphasized: true,
    text: '2026.12 Our paper ECHO: Measurement-Driven CPU Frequency Control for Energy-Efficient HPC has been accepted at ACM SIGMETRICS 2027.',
  },
  {
    logo: '/images/icons/conferences/neurips-2026.png', logoClass: 'news-logo', datetime: '2026-09',
    href: '/assets/pdf/neurips2026-one-over-w-law.pdf', emphasized: true,
    text: '2026.09 Our paper The 1/W Law: Context Length is the Dominant Energy Lever in LLM Inference Fleets. has been accepted at NeurIPS 2026 (camera-ready PDF).',
  },
  {
    logo: '/images/icons/conferences/iccad-2026.webp', logoClass: 'news-logo news-logo--iccad', datetime: '2026-08',
    href: 'https://arxiv.org/abs/2608.06183', emphasized: false,
    text: '2026.08 An arXiv preprint of our paper MicroEvo: Knowledge-Guided LLM Sampling for Efficient Microarchitecture Design Space Exploration. is now available. The paper has been accepted for presentation at ICCAD 2026; the proceedings version is forthcoming.',
  },
  {
    logo: '/images/icons/conferences/pearc-2026.jpg', logoClass: 'news-logo news-logo--pearc', datetime: '2026-07',
    href: 'https://doi.org/10.1145/3785462.3815795', emphasized: false,
    text: '2026.07 Our paper Power-Centric Observability for HPC Systems: Design, Deployment, and Evaluation on REPACSS. has been published in the Proceedings of PEARC 2026.',
  },
  {
    logo: '/images/icons/conferences/aaai-2026.png', logoClass: 'news-logo news-logo--aaai', datetime: '2026-04',
    href: '/assets/pdf/aaai2026-tokenpowerbench.pdf', emphasized: false,
    text: '2026.04 Our paper TokenPowerBench: Benchmarking the Power Consumption of LLM Inference. has been published in the Proceedings of AAAI 2026 (acceptance rate: 17.6%).',
  },
  {
    logo: '/images/icons/conferences/aaai-2026.png', logoClass: 'news-logo news-logo--aaai', datetime: '2026-04',
    href: '/assets/pdf/aaai2026-fixme.pdf', emphasized: false,
    text: '2026.04 Our paper FIXME: Towards End-to-End Benchmarking of LLM-Aided Design Verification. has been published in the Proceedings of AAAI 2026 (acceptance rate: 17.6%).',
  },
];

runCheck(async () => {
  const browser = await launchBrowser();
  try {
    const { context, page, errors } = await openPage(browser, '/');
    assert.equal(await page.locator('#-news').count(), 1, 'The navigation anchor for News must remain');
    const items = await page.locator('.news-item').evaluateAll(nodes => nodes.map(node => {
      const link = node.querySelector('.news-entry a');
      return {
        logo: node.querySelector('.news-logo img').getAttribute('src'),
        logoClass: node.querySelector('.news-logo').className,
        datetime: node.querySelector('time').getAttribute('datetime'),
        href: link?.getAttribute('href') ?? null,
        emphasized: Boolean(node.querySelector('.news-entry em')),
        text: node.querySelector('.news-entry').textContent.replace(/\s+/g, ' ').trim(),
      };
    }));
    assert.deepEqual(items, EXPECTED_NEWS);
    const latest = page.locator('.news-item').first();
    assert.equal(await latest.locator('.news-entry strong').innerText(), 'ICLR 2027');
    const logo = latest.locator('.news-logo img');
    await page.waitForFunction(img => img.complete && img.naturalWidth > 0, await logo.elementHandle());
    const external = await page.locator('.news-entry a').evaluateAll(links =>
      links.every(link => link.target === '_blank' && link.rel === 'noopener noreferrer'));
    assert.ok(external, 'News links open in a new tab without an opener');
    assert.equal(errors.length, 0, errors.join('\n'));
    await context.close();
    console.log('Homepage News renders the latest acceptance and preserves earlier entries');
  } finally {
    await browser.close();
  }
});
