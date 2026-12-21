import { cp, rm, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { optimiseStaticSite } from "./optimise-static-site.mjs";

const output = fileURLToPath(new URL("../cic-out/", import.meta.url));
await rm(output, { recursive: true, force: true });
await cp(fileURLToPath(new URL("../cic-site/", import.meta.url)), output, { recursive: true });
await optimiseStaticSite(output, { cic: true });

// Cloudflare Pages redirects .html to the clean path. Keep the source files
// directly browsable, but publish links and discovery metadata at the final URL.
const cleanPath = (pathname) => pathname.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
const discoveryFiles = new Set(["sitemap.xml", "llms.txt", "ai-summary.json"]);
// Use the registered identity across page, service and publisher data.
// Keep page-specific fields such as contact points and team members.
const profile = JSON.parse(await readFile(path.join(output, "ai-summary.json"), "utf8"));
const organisationId = profile.url + "#organisation";
function identifyOrganisation(key, value) {
  if (key === "@id" && value === profile.url + "#organization") return organisationId;
  if (value?.name !== profile.name || ![value["@type"]].flat().includes("Organization")) return value;
  value["@id"] = organisationId;
  if (value.url === profile.url) {
    value["@type"] = "Organization";
    value.legalName = profile.name;
    value.identifier = profile.companyNumber;
    value.sameAs = [...new Set([value.sameAs, profile.companyRegister].flat().filter(Boolean))];
    // Service recognition is an organisational status, not a prize.
    if (value.award?.startsWith("NCPS Recognised Counselling Service")) delete value.award;
  }
  return value;
}

for (const file of await readdir(output, { recursive: true })) {
  if (!file.endsWith(".html") && !discoveryFiles.has(file)) continue;
  const filename = path.join(output, file);
  const base = new URL(file, "https://pathfindertherapy.org.uk/");
  const source = await readFile(filename, "utf8");
  let published = source
    // Resolve local page links from the containing document, including nested pages.
    .replace(/(<(?:a|area|link)\b[^>]*?\shref\s*=\s*["'])(?!\/\/)([\w./-]+\.html)(?=["'?#])/gi,
      (_, prefix, href) => prefix + cleanPath(new URL(href, base).pathname))
    // Canonicals, social metadata, JSON-LD and public discovery documents.
    .replace(/((?:^|[\s>"'(])https:\/\/pathfindertherapy\.org\.uk)(\/[\w./-]+\.html)(?=[\s<"')?#]|$)/g,
      (_, prefix, pathname) => prefix + cleanPath(pathname));
  if (file.endsWith(".html")) {
    published = published.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g,
      (_, start, raw, end) => {
        const data = JSON.parse(raw, identifyOrganisation);
        return start + JSON.stringify(data).replaceAll("<", "\\u003c") + end;
      });
  }
  if (published !== source) await writeFile(filename, published);
}

const headersFile = path.join(output, "_headers");
const sha = process.env.PATHFINDER_BUILD_SHA || process.env.GITHUB_SHA || "local";
const headers = await readFile(headersFile, "utf8");
await writeFile(headersFile, headers.replace(/X-Pathfinder-Build: .*/, `X-Pathfinder-Build: ${sha}`));
