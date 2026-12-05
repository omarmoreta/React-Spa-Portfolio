import { mkdirSync, writeFileSync } from "node:fs";
import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";
import { launch } from "chrome-launcher";
import { preview } from "vite";

// Usage: node scripts/lighthouse.mjs [url]
// Without a URL it builds-then-previews the app from ./dist (run `npm run build` first).
// MIN_SCORE (default 100) is the minimum accepted score for every category.
const minScore = Number(process.env.MIN_SCORE ?? 100);
const targetUrl = process.argv[2];
const outDir = "lighthouse-reports";

let server;
let url = targetUrl;
if (!url) {
  server = await preview({ appType: "mpa", preview: { port: 4173, strictPort: true } });
  url = server.resolvedUrls.local[0];
}

const chrome = await launch({
  chromeFlags: ["--headless=new", "--no-sandbox"],
});

mkdirSync(outDir, { recursive: true });
let failed = false;

try {
  for (const [name, config] of [
    ["mobile", undefined],
    ["desktop", desktopConfig],
  ]) {
    const result = await lighthouse(
      url,
      {
        port: chrome.port,
        // the unauthenticated GitHub API rate-limits (403) and logs a console error
        blockedUrlPatterns: ["*api.github.com*"],
        output: ["html", "json"], logLevel: "error" },
      config
    );
    const [html, json] = result.report;
    writeFileSync(`${outDir}/${name}.html`, html);
    writeFileSync(`${outDir}/${name}.json`, json);

    console.log(`\n${name} (${url})`);
    for (const category of Object.values(result.lhr.categories)) {
      const score = Math.round(category.score * 100);
      const ok = score >= minScore;
      if (!ok) failed = true;
      console.log(`  ${ok ? "PASS" : "FAIL"} ${category.title}: ${score}`);
      if (!ok) {
        for (const ref of category.auditRefs) {
          const audit = result.lhr.audits[ref.id];
          if (
            ref.weight > 0 &&
            audit.score !== null &&
            audit.score < 1 &&
            audit.scoreDisplayMode !== "notApplicable"
          ) {
            console.log(`      - ${audit.id}: ${audit.title}`);
          }
        }
      }
    }
  }
} finally {
  await chrome.kill();
  await server?.close();
}

process.exit(failed ? 1 : 0);
