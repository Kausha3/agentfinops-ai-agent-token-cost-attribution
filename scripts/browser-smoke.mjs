import puppeteer from "puppeteer-core";

const baseUrl = process.env.AGENTFINOPS_TEST_URL ?? "http://127.0.0.1:3000";
const executablePath =
  process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const viewports = [
  { width: 320, height: 900, name: "narrow-mobile" },
  { width: 390, height: 1000, name: "mobile" },
  { width: 768, height: 1100, name: "tablet" },
  { width: 1440, height: 1100, name: "desktop" }
];

const browser = await puppeteer.launch({
  headless: true,
  executablePath,
  args: ["--no-sandbox"]
});

const failures = [];

try {
  for (const viewport of viewports) {
    const page = await browser.newPage();
    const consoleErrors = [];
    page.on("console", (message) => {
      if (message.type() === "error") {
        consoleErrors.push(message.text());
      }
    });
    page.on("pageerror", (error) => {
      consoleErrors.push(error.message);
    });

    await page.setViewport({ ...viewport, deviceScaleFactor: 1 });
    await page.goto(baseUrl, { waitUntil: "networkidle0" });

    const metrics = await page.evaluate(() => ({
      h1: document.querySelector("h1")?.textContent ?? "",
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      actionLinks: document.querySelectorAll("a.iconButton").length,
      metricCards: document.querySelectorAll(".metricCard").length,
      budgetRows: document.querySelectorAll(".budgetRow").length,
      chargebackRows: document.querySelectorAll("tbody tr").length,
      bodyTextLength: document.body.textContent?.length ?? 0
    }));

    if (metrics.h1 !== "AI agent spend command center") {
      failures.push({ viewport: viewport.name, issue: "missing heading", metrics });
    }

    if (metrics.scrollWidth !== metrics.clientWidth) {
      failures.push({ viewport: viewport.name, issue: "horizontal overflow", metrics });
    }

    if (metrics.actionLinks !== 2 || metrics.metricCards !== 3 || metrics.budgetRows < 5 || metrics.chargebackRows < 8) {
      failures.push({ viewport: viewport.name, issue: "missing expected dashboard content", metrics });
    }

    if (metrics.bodyTextLength < 1000) {
      failures.push({ viewport: viewport.name, issue: "page rendered too little content", metrics });
    }

    if (consoleErrors.length > 0) {
      failures.push({ viewport: viewport.name, issue: "console errors", consoleErrors });
    }

    await page.close();
  }
} finally {
  await browser.close();
}

if (failures.length > 0) {
  console.error(JSON.stringify({ baseUrl, failures }, null, 2));
  process.exit(1);
}

console.log(JSON.stringify({ baseUrl, status: "passed", viewports: viewports.map((viewport) => viewport.name) }, null, 2));
