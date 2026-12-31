import puppeteer from 'puppeteer';

export default async function check(encodedUrl, encodedFlag) {
  const url = new URL(atob(encodedUrl));
  const flag = atob(encodedFlag);

  let browser;
  try {
    browser = await puppeteer.launch({
      ...process.env.PUPPETEER_SKIP_DOWNLOAD ? {
        headless: 'shell',
        executablePath: '/usr/bin/chromium'
      } : {
        headless: true,
      },
      args: [
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--js-flags=--noexpose_wasm,--jitless'
      ],
    });

    console.log(url.toString());
    let page = await browser.newPage();

    await page.goto('http://localhost:5173/', { waitUntil: 'load' }),
    await page.setJavaScriptEnabled(true);

    const result = await page.evaluate((flag) => {
      return new Promise((resolve) => {
        document.cookie = `flag=${flag}`;
        resolve(document.cookie);
      });
    }, flag);
    console.log(result);

    await Promise.all([
      await page.goto(url.toString(), { waitUntil: 'load' }),
      await page.waitForNavigation(),
    ]);

    console.log(await page.content());

    await page.close();
    await browser.close();

    browser = null;
  } catch (err) {
    console.error(err);
  } finally {
    if (browser) await browser.close();
  }
}
