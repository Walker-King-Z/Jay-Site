import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const site = new URL("https://labj.dev");
const root = new URL("../", import.meta.url);
const output = new URL(".astro/indexing/", root);
const locations = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const sitemapIndex = await readFile(new URL("dist/sitemap-index.xml", root), "utf8");
const sitemaps = locations(sitemapIndex);
assert(sitemaps.length > 0, "Sitemap index has no child sitemaps");
const urls = [];

for (const location of sitemaps) {
  const sitemap = new URL(location);
  assert.equal(sitemap.origin, site.origin, "Sitemap must use the production domain");
  assert(/^\/sitemap-[0-9]+\.xml$/.test(sitemap.pathname), "Unexpected child sitemap path");
  urls.push(...locations(await readFile(new URL(`dist${sitemap.pathname}`, root), "utf8")));
}

assert(urls.length > 0, "No URLs found in sitemaps");
assert.equal(new Set(urls).size, urls.length, "Duplicate URLs found in sitemaps");
const robots = await readFile(new URL("dist/robots.txt", root), "utf8");
assert(!/<[a-z!/]/i.test(robots), "robots.txt contains HTML");
assert(robots.includes(`Sitemap: ${site.origin}/sitemap-index.xml`), "Missing sitemap declaration");
const baiduRules = robots.match(/User-agent: Baiduspider\s*\n([\s\S]*?)(?:\n\s*\n|$)/i)?.[1];
assert(baiduRules?.includes("Allow: /"), "Baiduspider must be allowed");
assert(!/^Disallow:\s*\/\s*$/im.test(baiduRules), "Baiduspider is blocked");

for (const location of urls) {
  const page = new URL(location);
  assert.equal(page.origin, site.origin, "Page must use the production domain");
  assert(page.pathname.endsWith("/") && !page.search && !page.hash, "Page URL must be canonical");
  assert(!page.pathname.startsWith("/api/"), "API URL must not be submitted");
  const htmlPath = join(fileURLToPath(root), "dist", decodeURIComponent(page.pathname), "index.html");
  const html = await readFile(htmlPath, "utf8");
  const canonicals = [...html.matchAll(/<link\b[^>]*rel="canonical"[^>]*>/g)];
  assert.equal(canonicals.length, 1, `Expected one canonical in ${location}`);
  assert.equal(canonicals[0][0].match(/href="([^"]+)"/)?.[1], location, `Canonical differs from sitemap: ${location}`);
  assert(!/<meta\b[^>]*name="robots"[^>]*content="[^"]*noindex/i.test(html), `Page is noindex: ${location}`);
}

await mkdir(output, { recursive: true });
await writeFile(new URL("urls.txt", output), `${urls.join("\n")}\n`);
const articles = urls.filter((location) => new URL(location).pathname.startsWith("/posts/") && new URL(location).pathname !== "/posts/");
await writeFile(new URL("article-urls.txt", output), `${articles.join("\n")}\n`);
console.log(`SEO preparation passed: ${urls.length} pages, ${articles.length} articles.`);
console.log(`Submission URL lists: ${fileURLToPath(output)}`);
console.log("Local build checked only. No search-engine submissions were sent.");
