// Reproducible Lighthouse gate: runs Lighthouse 13 against the home page and a
// live product page, saves JSON reports under reports/lighthouse-check/ and
// exits non-zero if any category drops below 90.
//
// Usage: npm run lighthouse
// Env: SHOP_URL (default http://localhost:3000), CHROME_PATH (optional).
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const base = new URL(process.env.SHOP_URL || "http://localhost:3000").origin;
if (!/^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(base)) throw new Error("Invalid SHOP_URL");
const targets = [
  { name: "home", url: base + "/" },
  { name: "product", url: base + "/product/product-1" },
];
const outDir = join("reports", "lighthouse-check");
mkdirSync(outDir, { recursive: true });

const env = { ...process.env };
if (!process.env.CHROME_PATH) delete env.CHROME_PATH;
const npm = process.env.npm_execpath;
if (!npm) throw new Error("Run this check with npm run lighthouse");
let failed = false;

for (const target of targets) {
  const out = join(outDir, target.name + ".json");
  console.log("\nLighthouse: " + target.url);
  const run = spawnSync(
    process.execPath,
    [
      npm,
      "exec",
      "--yes",
      "--package=lighthouse@13.0.1",
      "--",
      "lighthouse",
      target.url,
      "--only-categories=performance,accessibility,best-practices,seo",
      "--output=json",
      "--output-path=" + out,
      "--chrome-flags=--headless=new",
      "--quiet",
    ],
    { stdio: "inherit", env },
  );
  if (run.status !== 0) {
    console.error("Lighthouse could not run for " + target.name);
    failed = true;
    continue;
  }
  const report = JSON.parse(readFileSync(out, "utf8"));
  const scores = Object.fromEntries(
    Object.entries(report.categories).map(([key, value]) => [
      key,
      Math.round(value.score * 100),
    ]),
  );
  console.log(target.name, JSON.stringify(scores));
  for (const [category, score] of Object.entries(scores)) {
    if (score < 90) {
      console.error(
        "FAIL " + target.name + " " + category + " = " + score + " (< 90)",
      );
      failed = true;
    }
  }
}

if (failed) {
  console.error("\nLighthouse thresholds not met (all categories must be >= 90).");
  process.exit(1);
}
console.log("\nAll Lighthouse categories are >= 90.");
