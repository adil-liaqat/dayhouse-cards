// Opens a page with the built cards and the stand-in for Home Assistant (see tools.js).
// BROWSER=webkit runs the tests in Safari's engine. PLAYWRIGHT can name another installed copy (its index.mjs).
const { chromium, webkit } = await import(process.env.PLAYWRIGHT || "playwright");

const ROOT = new URL("../../", import.meta.url).pathname;
const ADDRESS = "http://ha.test/";
const PAGE = "<!DOCTYPE html><html><body style='margin:0;font-family:Roboto,system-ui'></body></html>";
let browser;
let launching;

const launch = () =>
  process.env.BROWSER === "webkit"
    ? webkit.launch()
    : chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined });

// page.errors: everything that went wrong in the page. page.asked: addresses on the internet that were asked for.
export const open = async ({ width = 900, height = 800, scale = 1 } = {}) => {
  launching = launching || launch(); // one browser, also when several pages open at once
  browser = await launching;
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  page.errors = [];
  page.on("pageerror", (error) => page.errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && page.errors.push(message.text()));
  await page.route(/^https?:/, (route) => {
    const url = route.request().url();
    if (url === ADDRESS) {
      return route.fulfill({ contentType: "text/html", body: PAGE });
    }
    page.asked = [...(page.asked || []), url];
    return route.abort();
  });
  await page.goto(ADDRESS);
  await page.addScriptTag({ path: `${ROOT}demo/build/test-tools.js` });
  await page.addScriptTag({ path: `${ROOT}dist/dayhouse-cards.js` });
  return page;
};
// The demo page as it is opened from the folder
export const openDemo = async () => {
  launching = launching || launch();
  browser = await launching;
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  page.errors = [];
  page.on("pageerror", (error) => page.errors.push(error.message));
  await page.goto(`file://${ROOT}demo/index.html`);
  return page;
};
export const close = () => browser && browser.close();
