import { applyDiscoveryCallCopy } from "./site-discovery-call.mjs";
import { mkdir, readFile, writeFile, cp, rm, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  BOOKING_LABEL,
  BOOKING_PATH,
  ENQUIRY_LABEL,
  ENQUIRY_PATH,
  buildAiSummaryJson,
  buildLlmsTxt
} from "./site-ux-layer.mjs";
import {
  applyShellV2,
  buildContactPageBody,
  buildStickyBar,
  extractPageParts,
  wrapInShellV2
} from "./site-shell-v2.mjs";
import { buildHomePageV2, SPRINT2_CSS, wrapWithBookingPanel, AD_LANDING_SCRIPT } from "./site-sprint2.mjs";
import { applySprint3Transforms, stripHydrationScripts } from "./site-sprint3.mjs";
import {
  BOOK_CONFIRMED_PATH,
  BOOK_PATH,
  BOOKING_CSS,
  BOOKING_INLINE_SCRIPT,
  buildBookConfirmedBody,
  buildBookPageBody,
  DEFAULT_BOOKING_URL
} from "./site-booking.mjs";
import {
  GOOGLE_ADS_HELPER_SCRIPT,
  injectGtag,
  logGoogleAdsBuildConfig
} from "./site-google-ads.mjs";
import { applyCredentialCopy } from "./site-credentials.mjs";
import { buildEataBadge, injectEataBadgeStyles } from "./site-eata.mjs";
import { injectCookieConsent } from "./site-cookie-consent.mjs";
import { patchGlobalSchema } from "./site-schema.mjs";
import { buildCrisisPage } from "./site-crisis.mjs";
import {
  LOCAL_LANDING_PAGES,
  buildLocalLandingPage,
  getLocalLandingRoutes
} from "./site-local-landings.mjs";
import { injectLocationStyles } from "./site-location.mjs";
import {
  buildKnowledgeArticlePage,
  buildKnowledgeLibraryIndexPage,
  getKnowledgeLibraryBuiltRoutes,
  loadKnowledgeArticles,
  KNOWLEDGE_ARTICLE_META
} from "./site-knowledge-articles.mjs";
import { buildAllServicePages, getServicePageRoutes } from "./site-service-pages.mjs";
import { applyUkEmdrLanding, UK_EMDR_ROUTE } from "./site-uk-emdr.mjs";
import { CONTACT_VISUAL_CSS } from "./site-contact-visual.mjs";
import { optimiseStaticSite } from "./optimise-static-site.mjs";
import { applyLisbonRedesign } from "./site-lisbon-redesign.mjs";
import { applyLisbonBrand } from "./site-lisbon-brand.mjs";
import { applyLisbonRefinement } from "./site-lisbon-refinement.mjs";
import { applyLisbonImagery } from "./site-lisbon-imagery.mjs";
import { applyAlcobacaPractice, ALCOBACA_ROUTE } from "./site-alcobaca.mjs";
import { buildPractitionerGuide, guideRoute, guideUrl, programmePdf, worksheetPdf } from "./site-emdr-practitioner.mjs";
import { buildIntensivePage, intensiveRoute, intensiveUrl, intensiveFeeRows } from "./site-emdr-intensives.mjs";
import { buildJournalPage } from "./site-journal.mjs";

const PREVIEW_ORIGIN =
  process.env.PATHFINDER_PREVIEW_ORIGIN ?? "https://9aa49f15.pathfinder-therapy-web.pages.dev";
const LIVE_SITEMAP =
  process.env.PATHFINDER_SITEMAP_URL ?? "https://www.pathfindertherapy.com/sitemap.xml";
const FALLBACK_SITEMAP = `${PREVIEW_ORIGIN}/sitemap.xml`;
const OUT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "out");
const selfTestRoute = "/ptsd-self-test/";

const ATTRIBUTION_SCRIPT = `<script id="pathfinder-lead-attribution">
(function () {
  var KEY = "pathfinder_lead_attribution";
  var PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"];

  function readParams() {
    var params = new URLSearchParams(window.location.search);
    var incoming = {};
    PARAMS.forEach(function (key) {
      var value = params.get(key);
      if (value) incoming[key] = value;
    });
    return incoming;
  }

  function loadStored() {
    try {
      var raw = sessionStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (error) {
      return {};
    }
  }

  function saveStored(next) {
    try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch (error) {}
  }

  function capture() {
    var incoming = readParams();
    if (!Object.keys(incoming).length) return loadStored();
    var existing = loadStored();
    var merged = Object.assign({}, existing, incoming, {
      landing_page: existing.landing_page || window.location.pathname,
      captured_at: new Date().toISOString()
    });
    saveStored(merged);
    return merged;
  }

  function appendAttribution(url) {
    var stored = loadStored();
    var next = new URL(url, window.location.origin);
    PARAMS.forEach(function (key) {
      if (stored[key] && !next.searchParams.has(key)) next.searchParams.set(key, stored[key]);
    });
    return next.origin === window.location.origin ? next.pathname + next.search + next.hash : next.toString();
  }

  window.pathfinderLead = {
    capture: capture,
    appendAttribution: appendAttribution,
    payload: function () {
      return loadStored();
    }
  };

  capture();

  // Keep the link's original destination, including referral and enquiry anchors.
  function decorateLink(link) {
    var href = link.getAttribute("href");
    if (!href) return;
    var internal = href.startsWith("/") && link.origin === window.location.origin &&
      ["/contact", "/contact/", "/start", "/start/", "/book", "/book/"].includes(link.pathname);
    var booking = link.origin === "https://booking.pathfindertherapy.com" &&
      ["/book", "/book/enquiry"].includes(link.pathname);
    if (!internal && !booking) return;
    var nextHref = appendAttribution(href);
    if (nextHref !== href) link.setAttribute("href", nextHref);
  }

  document.addEventListener("click", function (event) {
    var link = event.target.closest("a[href]");
    if (link) decorateLink(link);
  });

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll('a[href^="https://booking.pathfindertherapy.com/book"]').forEach(decorateLink);
  });
})();
</script>`;

const FORM_ENHANCEMENT_SCRIPT = `<script id="pathfinder-form-enhancement">
(function () {
  function track(eventName, label) {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, { event_category: "lead_funnel", event_label: label });
    }
  }

  var originalFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : input.url;
    var nextInit = init ? Object.assign({}, init) : undefined;

    if (url.indexOf("/api/contact") >= 0 && nextInit && nextInit.body && typeof nextInit.body === "string") {
      try {
        var body = JSON.parse(nextInit.body);
        var payload = window.pathfinderLead ? window.pathfinderLead.payload() : {};
        Object.assign(body, payload);
        body.source = window.location.pathname.indexOf("/start") === 0 ? "start_landing" : "contact_page";
        nextInit.body = JSON.stringify(body);
      } catch (error) {}
    }

    return originalFetch.call(this, input, nextInit).then(function (response) {
      if (url.indexOf("/api/contact") >= 0) {
        response.clone().json().then(function (data) {
          if (data && data.ok) {
            setTimeout(function () {
              window.location.href = "/thank-you/";
            }, 600);
          }
        }).catch(function () {});
      }
      return response;
    });
  };

  function bodySource() {
    return window.location.pathname.indexOf("/start") === 0 ? "start_landing" : "contact_page";
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (window.location.pathname.indexOf("/start") === 0) {
      track("ad_landing_view", "start");
    }

    document.querySelectorAll('a[href^="tel:"]').forEach(function (link) {
      link.addEventListener("click", function () {
        track("phone_click", bodySource());
        if (window.pathfinderAds) {
          window.pathfinderAds.firePhoneConversion();
        }
      });
    });

    document.querySelectorAll('a[href^="https://wa.me/"]').forEach(function (link) {
      link.addEventListener("click", function () {
        track("whatsapp_click", bodySource());
      });
    });

    document.querySelectorAll('select[name="enquiryType"]').forEach(function (select) {
      var params = new URLSearchParams(window.location.search);
      var value = params.get("enquiryType") || params.get("enquiry");
      if (!value) return;
      for (var i = 0; i < select.options.length; i += 1) {
        if (select.options[i].value === value || select.options[i].textContent === value) {
          select.selectedIndex = i;
          break;
        }
      }
    });

    document.querySelectorAll("form.contactForm").forEach(function (form) {
      var started = false;
      form.addEventListener("focusin", function () {
        if (started) return;
        started = true;
        track("form_start", bodySource());
      });

      form.addEventListener("submit", function (event) {
        if (form.dataset.enhanced === "true") return;
        event.preventDefault();
        form.dataset.enhanced = "true";
        var submitButton = form.querySelector('button[type="submit"]');
        if (submitButton) {
          submitButton.disabled = true;
          submitButton.textContent = "Sending...";
        }
        var fields = Object.fromEntries(new FormData(form).entries());
        var payload = window.pathfinderLead ? window.pathfinderLead.payload() : {};
        Object.assign(fields, payload, { source: bodySource() });
        fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fields)
        })
          .then(function (response) {
            return response.json().then(function (data) {
              return { response: response, data: data };
            });
          })
          .then(function (result) {
            if (!result.response.ok || !result.data.ok) {
              throw new Error(result.data.message || "The enquiry could not be sent.");
            }
            window.location.href = "/thank-you/";
          })
          .catch(function (error) {
            form.dataset.enhanced = "false";
            if (submitButton) {
              submitButton.disabled = false;
              submitButton.textContent = submitButton.dataset.label || "Send an enquiry";
            }
            var status = form.querySelector(".contactStatus");
            if (!status) {
              status = document.createElement("p");
              status.className = "contactStatus contactStatus-error";
              status.setAttribute("role", "alert");
              form.appendChild(status);
            }
            status.textContent = error.message || "The enquiry could not be sent. Please contact us directly.";
          });
      });
    });
  });
})();
</script>`;

const THANK_YOU_SCRIPT = `<script id="pathfinder-thank-you-conversion">
document.addEventListener("DOMContentLoaded", function () {
  if (window.pathfinderAds) window.pathfinderAds.fireLeadConversion("thank_you_page");
});
</script>`;

async function fetchText(url) {
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  }
  return response.text();
}

function extractAssetPaths(html) {
  const assets = new Set();
  const patterns = [
    /\/_next\/static\/[A-Za-z0-9_./-]+/g,
    /\/assets\/[A-Za-z0-9_./-]+/g,
    /\/favicon\.(?:ico|svg)/g
  ];

  for (const pattern of patterns) {
    for (const match of html.matchAll(pattern)) {
      assets.add(match[0].split("?")[0]);
    }
  }

  return assets;
}

function routeToFilePath(route) {
  let pathname = route;
  if (!pathname.endsWith("/")) pathname += "/";
  if (pathname === "/") return "index.html";
  return `${pathname.slice(1)}index.html`;
}

async function writeRoute(origin, route, html) {
  const filePath = path.join(OUT_DIR, routeToFilePath(route));
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, applyCredentialCopy(html), "utf8");
}

async function walkHtmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkHtmlFiles(fullPath)));
    } else if (entry.name === "index.html") {
      files.push(fullPath);
    }
  }
  return files;
}

// Protect only links to the standalone screen. The browser still performs
// normal navigation, including keyboard activation and opening a new tab.
function protectSelfTestLinks(html) {
  if (!html.includes(`href="${selfTestRoute}"`)) return html;
  const guard = `<script id="pathfinder-private-navigation">
(function () {
  function privateLink(event) {
    if (event.target.closest?.("a[data-private-screen]")) event.stopImmediatePropagation();
  }
  ["click", "auxclick"].forEach(function (name) {
    window.addEventListener(name, privateLink, true);
  });
})();
</script>`;
  return html
    .replace(/<a\b([^>]*?)href="\/ptsd-self-test\/"/g, '<a$1href="/ptsd-self-test/" rel="noreferrer" data-private-screen')
    .replace(/<script\b/i, marker => guard + marker);
}

async function embedBuildProvenance() {
  const sha = process.env.PATHFINDER_BUILD_SHA || process.env.GITHUB_SHA || process.env.CF_PAGES_COMMIT_SHA || "local";
  const marker = `<meta name="x-pathfinder-build-sha" content="${sha}"/>`;
  const htmlFiles = await walkHtmlFiles(OUT_DIR);
  for (const filePath of htmlFiles) {
    let html = await readFile(filePath, "utf8");
    html = html.replace(/<meta name="x-pathfinder-build-sha" content="[^"]*"\/?>\n?/g, "");
    if (!html.includes("</head>")) continue;
    html = html.replace("</head>", `${marker}\n</head>`);
    await writeFile(filePath, html, "utf8");
  }
  console.log(`Embedded build SHA ${sha} in ${htmlFiles.length} HTML files`);
}

function injectBeforeBodyClose(html, snippet) {
  if (html.includes(snippet)) return html;
  return html.replace("</body>", `${snippet}\n</body>`);
}

function patchOpenGraph(html, { title, description, canonical, ogImage }) {
  let next = html;
  const ogTitle = title;
  const ogDescription = description;
  const ogUrl = canonical;
  const image =
    ogImage || "https://www.pathfindertherapy.com/assets/images/hero-01.webp";

  next = next.replace(/<meta\b(?=[^>]*(?:property="og:|name="twitter:))[^>]*>/g, "");

  const ogBlock = `<meta property="og:type" content="website"/>
<meta property="og:site_name" content="Pathfinder Therapy"/>
<meta property="og:title" content="${ogTitle}"/>
<meta property="og:description" content="${ogDescription}"/>
<meta property="og:url" content="${ogUrl}"/>
<meta property="og:image" content="${image}"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${ogTitle}"/>
<meta name="twitter:description" content="${ogDescription}"/>
<meta name="twitter:image" content="${image}"/>`;

  return next.replace("</head>", `${ogBlock}\n</head>`);
}

function patchHtml(html, { robots = null, title = null, canonical = null, description = null, ogImage = null } = {}) {
  let next = html;

  if (robots) {
    next = next.replace(/<meta name="robots" content="[^"]*"\/>/g, "");
    next = next.replace("</head>", `<meta name="robots" content="${robots}"/>\n</head>`);
  }

  if (title) {
    next = next.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
  }

  if (description) {
    next = next.replace(/<meta name="description" content="[^"]*"\s*\/?>/g, "");
    next = next.replace("</head>", `<meta name="description" content="${description}"/>\n</head>`);
  }

  if (canonical) {
    next = next.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/g, "");
    next = next.replace("</head>", `<link rel="canonical" href="${canonical}"/>\n</head>`);
  }

  if (title && description && canonical) {
    next = patchOpenGraph(next, { title, description, canonical, ogImage });
  }

  next = injectGtag(next);
  next = injectEataBadgeStyles(next);
  next = patchGlobalSchema(next);
  next = injectCookieConsent(next);
  next = injectBeforeBodyClose(next, GOOGLE_ADS_HELPER_SCRIPT);
  next = injectBeforeBodyClose(next, ATTRIBUTION_SCRIPT);
  next = injectBeforeBodyClose(next, FORM_ENHANCEMENT_SCRIPT);
  return next;
}

const LANDING_CSS = `<style id="pathfinder-landing-cro">
.lpShell { min-height: 100vh; background: var(--color-forest-deep, #08100f); color: var(--color-linen, #f6f2ea); }
.lpHeader { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 16px clamp(20px, 4vw, 40px); border-bottom: 1px solid rgba(246,242,234,.08); }
.lpBrand { display: flex; align-items: center; gap: 12px; color: var(--color-bronze, #c89a58); text-decoration: none; }
.lpBrandWord { font-family: Georgia, serif; letter-spacing: .08em; font-size: 14px; }
.lpHeaderPhone { border: 1px solid rgba(200,154,88,.55); color: var(--color-bronze-soft, #d9b777); padding: 10px 14px; border-radius: 999px; font-size: 13px; text-decoration: none; white-space: nowrap; }
.lpMain { padding: clamp(20px, 4vw, 40px) clamp(20px, 4vw, 48px) 120px; max-width: 1180px; margin: 0 auto; }
.lpGrid { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(320px, .95fr); gap: clamp(24px, 4vw, 40px); align-items: start; }
.lpHero { display: grid; gap: 18px; }
.lpKicker { margin: 0; color: var(--color-bronze-soft, #d9b777); font-size: 12px; letter-spacing: .18em; text-transform: uppercase; }
.lpTitle { margin: 0; font-family: Georgia, "Times New Roman", serif; font-size: clamp(2rem, 4.8vw, 3.4rem); line-height: 1.02; font-weight: 600; color: var(--color-linen, #f6f2ea); text-wrap: balance; }
.lpLead { margin: 0; font-size: clamp(1.05rem, 2.2vw, 1.25rem); line-height: 1.65; color: color-mix(in srgb, var(--color-linen, #f6f2ea) 86%, #8d867b); max-width: 38rem; }
.lpHeroActions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 4px; }
.lpPrimaryCta, .lpSecondaryCta { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 20px; border-radius: 999px; font-size: 14px; font-weight: 600; text-decoration: none; letter-spacing: .04em; }
.lpPrimaryCta { background: rgba(200,154,88,.18); border: 1px solid rgba(200,154,88,.75); color: var(--color-bronze-soft, #d9b777); }
.lpSecondaryCta { border: 1px solid rgba(246,242,234,.18); color: rgba(246,242,234,.88); }
.lpTherapist { display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: 14px; align-items: center; padding: 16px; border: 1px solid rgba(246,242,234,.1); border-radius: 16px; background: rgba(8,16,15,.45); }
.lpTherapist img { width: 72px; height: 72px; border-radius: 50%; object-fit: cover; }
.lpTherapistName { margin: 0 0 4px; font-weight: 600; }
.lpTherapistRole { margin: 0; font-size: 14px; color: rgba(246,242,234,.72); line-height: 1.5; }
.lpTrustList { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
.lpTrustList li { padding: 8px 12px; border-radius: 999px; border: 1px solid rgba(200,154,88,.28); background: rgba(200,154,88,.08); font-size: 12px; letter-spacing: .04em; color: rgba(246,242,234,.84); }
.lpSteps { display: grid; gap: 12px; margin: 0; padding: 0; list-style: none; }
.lpSteps li { display: grid; grid-template-columns: 28px minmax(0, 1fr); gap: 12px; align-items: start; font-size: 15px; line-height: 1.55; color: rgba(246,242,234,.78); }
.lpStepNum { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; border: 1px solid rgba(200,154,88,.45); color: var(--color-bronze-soft, #d9b777); font-size: 12px; font-weight: 700; }
.lpFormPanel { position: sticky; top: 20px; border: 1px solid rgba(246,242,234,.12); border-radius: 18px; padding: clamp(18px, 3vw, 24px); background: rgba(8,16,15,.72); box-shadow: 0 24px 80px rgba(0,0,0,.28); }
.lpFormIntro { margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: rgba(246,242,234,.76); }
.lpFormPanel .contactForm { margin-top: 0; max-width: none; }
.lpFormPanel .contactSubmit { width: 100%; min-height: 52px; font-size: 14px; }
.lpReassurance { margin: 14px 0 0; font-size: 13px; line-height: 1.6; color: rgba(246,242,234,.62); }
.lpTrustStrip { margin-top: 36px; display: grid; gap: 12px; padding-top: 24px; border-top: 1px solid rgba(246,242,234,.08); }
.lpTrustStrip p { margin: 0; font-size: 14px; line-height: 1.65; color: rgba(246,242,234,.72); }
.lpLocal { margin-top: 28px; font-size: 14px; line-height: 1.7; color: rgba(246,242,234,.58); }
.lpFooter { margin-top: 28px; padding-top: 18px; border-top: 1px solid rgba(246,242,234,.08); font-size: 12px; color: rgba(246,242,234,.48); display: flex; flex-wrap: wrap; gap: 12px 20px; }
.lpFooter a { color: rgba(246,242,234,.62); }
.lpStickyCta { position: fixed; left: 0; right: 0; bottom: 0; z-index: 40; display: none; padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); background: rgba(8,16,15,.94); border-top: 1px solid rgba(246,242,234,.1); backdrop-filter: blur(10px); }
.lpStickyCta a { display: flex; align-items: center; justify-content: center; min-height: 48px; border-radius: 999px; background: rgba(200,154,88,.18); border: 1px solid rgba(200,154,88,.75); color: var(--color-bronze-soft, #d9b777); font-weight: 600; text-decoration: none; }
.siteShell, .siteSidebar, .mobileSidebar, .mobileSidebarPanel { display: none !important; }
@media (max-width: 900px) {
  .lpGrid { grid-template-columns: 1fr; }
  .lpFormPanel { position: static; order: 2; }
  .lpHero { order: 1; }
  .lpStickyCta { display: block; }
  .lpHeaderPhone span { display: none; }
}
</style>`;

const LANDING_SCRIPT = `<script id="pathfinder-landing-cro">
document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll('[data-scroll-target]').forEach(function (button) {
    button.addEventListener("click", function (event) {
      var target = document.querySelector(button.getAttribute("data-scroll-target"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
});
</script>`;

const LANDING_SCHEMA = `<script type="application/ld+json">
{"@context":"https://schema.org","@type":"MedicalWebPage","name":"Arrange an initial psychotherapy consultation in Lisbon","url":"https://www.pathfindertherapy.com/start/","about":{"@type":"MedicalTherapy","name":"Trauma-informed psychotherapy"},"mainEntity":{"@type":"MedicalBusiness","name":"Pathfinder Therapy","url":"https://www.pathfindertherapy.com","telephone":"+351914775365","priceRange":"EUR95","medicalSpecialty":["Psychotherapy","Trauma therapy","EMDR"],"address":{"@type":"PostalAddress","addressLocality":"Lisboa","addressCountry":"PT"}},"provider":{"@type":"Person","name":"Brent Kelly","jobTitle":"Therapist","knowsAbout":["Trauma","EMDR","Transactional Analysis","Military veterans"]}}
</script>`;

function prepareLandingForm(formHtml) {
  let next = formHtml
    .replace(
      /<button class="contactSubmit" type="submit">[^<]*<\/button>/,
      '<button class="contactSubmit" type="submit" data-label="Send an enquiry">Send an enquiry</button>'
    )
    .replace(/value="yes"/, 'value="on"')
    .replace(
      /<textarea([^>]*)><\/textarea>/,
      '<textarea$1 placeholder="A brief note is enough — no need to share your full history here."></textarea>'
    )
    .replace(
      '<p class="contactSecureIntro">',
      '<p class="contactSecureIntro" id="consultation-form-intro">'
    );

  if (!next.includes("Immersive EMDR Therapy")) {
    next = next.replace(
      "<option>EMDR</option>",
      "<option>EMDR</option><option>Immersive EMDR Therapy</option>"
    );
  }

  if (!next.includes("Nature-based therapy in Alcobaça")) {
    next = next.replace("<option>EMDR</option>", "<option>EMDR</option><option>Nature-based therapy in Alcobaça</option>");
  }

  if (!next.includes("Provider collaboration in Alcobaça")) {
    next = next.replace("<option>EMDR</option>", "<option>EMDR</option><option>Provider collaboration in Alcobaça</option>");
  }

  return next;
}

function extractHeadAndTail(contactHtml) {
  const headEnd = contactHtml.indexOf("</head>") + 7;
  const head = contactHtml.slice(0, headEnd);
  const tailMatch = contactHtml.match(/<script id="pathfinder-google-tag-loader"[\s\S]*$/);
  const tail = tailMatch ? tailMatch[0].replace("</body></html>", "") : "";
  return { head, tail };
}

const START_PAGE_CSS = `<style id="pathfinder-start-pathways">
.lpStartIntro { display: grid; gap: 18px; max-width: 44rem; margin-bottom: clamp(24px, 4vw, 36px); }
.lpStartPathways { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(20px, 4vw, 28px); align-items: start; }
.lpStartPathCard { padding: clamp(20px, 3vw, 24px); border: 1px solid rgba(246,242,234,.12); border-radius: 16px; background: rgba(8,16,15,.45); display: grid; gap: 14px; }
.lpStartPathCard--primary { border-color: rgba(200,154,88,.42); background: rgba(200,154,88,.08); }
.lpStartPathLabel { margin: 0; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: #d9b777; }
.lpStartPathCard h2 { margin: 0; font-family: Georgia, serif; font-size: clamp(1.2rem, 2.4vw, 1.45rem); line-height: 1.2; color: #f6f2ea; font-weight: 600; }
.lpStartPathCard p { margin: 0; font-size: 14px; line-height: 1.65; color: rgba(246,242,234,.76); }
.lpStartPathCard .contactForm { margin-top: 4px; max-width: none; }
.lpStartPathCard .contactSubmit { width: 100%; }
#enquiry { scroll-margin-top: calc(var(--lp-header-offset, 72px) + 12px); }
.lpStartEnquiryPanel { display: none; margin-top: clamp(28px, 4vw, 36px); padding-top: clamp(24px, 4vw, 32px); border-top: 1px solid rgba(246,242,234,.08); max-width: 40rem; }
.lpStartEnquiryPanel.isOpen { display: grid; gap: 14px; }
.lpStartEnquiryPanel:target { display: grid; gap: 14px; }
@media (max-width: 900px) {
  .lpStartPathways { grid-template-columns: 1fr; }
  .lpHeroActions { flex-direction: column; align-items: stretch; }
  .lpHeroActions .lpPrimaryCta, .lpHeroActions .lpSecondaryCta { width: 100%; }
}
</style>`;

const START_ENQUIRY_SCRIPT = `<script id="pathfinder-start-enquiry">
document.addEventListener("DOMContentLoaded", function () {
  var panel = document.getElementById("enquiry");
  var header = document.querySelector(".lpHeader");
  function headerOffset() {
    return header ? Math.ceil(header.getBoundingClientRect().height) + 12 : 84;
  }
  function scrollToPanel() {
    if (!panel) return;
    var top = panel.getBoundingClientRect().top + window.scrollY - headerOffset();
    window.scrollTo({
      top: Math.max(0, top),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    });
  }
  function focusEnquiry() {
    if (!panel) return;
    var first = panel.querySelector('input:not([type="hidden"]):not([tabindex="-1"]), textarea, select');
    var heading = document.getElementById("start-enquiry");
    requestAnimationFrame(function () {
      if (first) first.focus();
      else if (heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus();
      }
    });
  }
  function openEnquiry(options) {
    if (!panel) return;
    panel.classList.add("isOpen");
    if (options && options.scroll) scrollToPanel();
    if (!options || options.focus !== false) focusEnquiry();
  }
  document.querySelectorAll("[data-open-enquiry]").forEach(function (trigger) {
    trigger.addEventListener("click", function (event) {
      event.preventDefault();
      if (window.history && window.history.pushState) {
        window.history.pushState(null, "", "#enquiry");
      } else {
        window.location.hash = "enquiry";
      }
      openEnquiry({ scroll: true });
    });
  });
  window.addEventListener("hashchange", function () {
    if (window.location.hash === "#enquiry") openEnquiry({ scroll: true });
  });
  if (window.location.hash === "#enquiry") {
    openEnquiry({ scroll: true });
  }
});
</script>`;

function buildStartPageBody(formHtml) {
  return `<section class="lpStartIntro" aria-labelledby="start-title">
  <p class="lpKicker">Getting started · Lisbon and online</p>
  <h1 class="lpTitle" id="start-title">Begin with Pathfinder Therapy</h1>
  <p class="lpLead">You can book a 15-minute Discovery Call or enquire about availability and next steps. An enquiry or consultation does not guarantee a therapy place or start date. Both routes are confidential and non-urgent.</p>
</section>
<div class="lpStartPathways">
  <article class="lpStartPathCard lpStartPathCard--primary" aria-labelledby="start-book-direct">
    <p class="lpStartPathLabel">Initial conversation</p>
    <h2 id="start-book-direct">Arrange a consultation directly</h2>
    <p>A confidential initial conversation by Zoom is separate from a therapy appointment. It does not guarantee a therapy place or start date.</p>
    <a class="lpPrimaryCta" href="${BOOKING_PATH}">${BOOKING_LABEL}</a>
  </article>
  <article class="lpStartPathCard" aria-labelledby="start-enquiry-card">
    <h2 id="start-enquiry-card">Ask about availability</h2>
    <p>Ask about suitable options, current availability or the face-to-face waiting list before choosing a time.</p>
    <a class="lpSecondaryCta" href="#enquiry" data-open-enquiry>Enquire about availability and next steps</a>
  </article>
</div>
<noscript><style>.lpStartEnquiryPanel { display: grid !important; gap: 14px; }</style></noscript>
<section class="lpStartEnquiryPanel" id="enquiry" aria-labelledby="start-enquiry">
  <h2 class="lpSectionTitle" id="start-enquiry" tabindex="-1">Confidential enquiry</h2>
  <p class="lpFormIntro" id="consultation-form-intro">This takes about two minutes. Your details are sent securely to Brent — for non-urgent enquiries only.</p>
  ${formHtml}
</section>`;
}

function buildStartPage(contactHtml) {
  const parts = extractPageParts(contactHtml);
  const formHtml = prepareLandingForm(
    contactHtml.match(/<form class="contactForm"[\s\S]*?<\/form>/)?.[0] ?? ""
  );
  let head = parts.head.replace("</head>", `${START_PAGE_CSS}\n</head>`);
  let html = wrapInShellV2({
    ...parts,
    head,
    route: "/start/",
    mainInner: buildStartPageBody(formHtml),
    interior: false
  });
  html = html.replace("</head>", `${LANDING_SCHEMA}\n</head>`);
  html = html.replace(buildStickyBar(), buildStickyBar("#enquiry", ENQUIRY_LABEL));
  html = injectBeforeBodyClose(html, START_ENQUIRY_SCRIPT);
  html = patchHtml(html, {
    robots: "noindex, nofollow",
    title: "Arrange an Initial Consultation | Therapist Lisbon | Pathfinder Therapy",
    description:
      "Arrange a confidential initial psychotherapy consultation with Brent Kelly in Lisbon or online. Trauma-informed therapy, EMDR, English-speaking. Response within one working day.",
    canonical: "https://www.pathfindertherapy.com/start/"
  });
  return html;
}

const BOOK_CONFIRMED_SCRIPT = `<script id="pathfinder-book-confirmed-conversion">
document.addEventListener("DOMContentLoaded", function () {
  if (window.pathfinderAds) window.pathfinderAds.fireBookingConversion("book_confirmed_page");
});
</script>`;

function buildBookPage(contactHtml) {
  const parts = extractPageParts(contactHtml);
  let head = parts.head.replace(
    "</head>",
    `${BOOKING_CSS}\n</head>`
  );
  let html = wrapInShellV2({
    ...parts,
    head,
    route: BOOK_PATH,
    mainInner: buildBookPageBody(),
    interior: false
  });
  html = html.replace(buildStickyBar(), buildStickyBar("#native-booking", BOOKING_LABEL));
  html = injectBeforeBodyClose(html, `${LANDING_SCRIPT}\n${BOOKING_INLINE_SCRIPT}`);
  html = patchHtml(html, {
    robots: "noindex, nofollow",
    title: "Arrange an Initial Consultation | Pathfinder Therapy Lisbon",
    description:
      "Arrange a confidential initial consultation with Brent Kelly by secure Zoom. Trauma-informed therapy in English — Lisbon and online.",
    canonical: `https://www.pathfindertherapy.com${BOOK_PATH}`
  });
  return html;
}

function buildBookConfirmedPage(contactHtml) {
  const parts = extractPageParts(contactHtml);
  let html = wrapInShellV2({
    ...parts,
    route: BOOK_CONFIRMED_PATH,
    mainInner: buildBookConfirmedBody(),
    interior: false
  });
  html = injectBeforeBodyClose(html, BOOK_CONFIRMED_SCRIPT);
  html = patchHtml(html, {
    robots: "noindex, nofollow",
    title: "Zoom Consultation Booked | Pathfinder Therapy",
    description: "Your initial Zoom consultation with Pathfinder Therapy is confirmed.",
    canonical: `https://www.pathfindertherapy.com${BOOK_CONFIRMED_PATH}`
  });
  return html;
}

function buildInteriorPageWithBookingPanel(shellHtml, { title, description, canonical, mainInner, schema = "", slimBookingPanel = false }) {
  const route = new URL(canonical).pathname;
  const parts = extractPageParts(shellHtml);
  let head = parts.head;
  if (schema) {
    head = head.replace("</head>", `${schema}\n</head>`);
  }
  if (!head.includes("pathfinder-sprint2")) {
    head = head.replace("</head>", `${SPRINT2_CSS}\n</head>`);
  }
  let html = wrapInShellV2({
    ...parts,
    head,
    route,
    mainInner: wrapWithBookingPanel(mainInner, { slim: slimBookingPanel })
  });
  html = patchHtml(html, { title, description, canonical });
  return html;
}

function buildInteriorPageV2(shellHtml, { title, description, canonical, mainInner, schema = "", ogImage = null }) {
  const route = new URL(canonical).pathname;
  const parts = extractPageParts(shellHtml);
  let head = parts.head;
  if (schema) {
    head = head.replace("</head>", `${schema}\n</head>`);
  }
  let html = wrapInShellV2({ ...parts, head, route, mainInner });
  html = patchHtml(html, { title, description, canonical, ogImage });
  return html;
}

function buildContactPageV2(contactHtml) {
  const parts = extractPageParts(contactHtml);
  const formHtml = prepareLandingForm(
    contactHtml.match(/<form class="contactForm"[\s\S]*?<\/form>/)?.[0] ?? ""
  );
  const mainInner = buildContactPageBody(formHtml);
  let head = parts.head.replace("</head>", `${CONTACT_VISUAL_CSS}\n</head>`);
  let html = wrapInShellV2({
    ...parts,
    head,
    route: "/contact/",
    mainInner,
    interior: false
  });
  html = html.replace(
    buildStickyBar(),
    buildStickyBar(BOOKING_PATH, BOOKING_LABEL)
  );
  html = patchHtml(html, {
    title: "Contact | Lisbon, Alcobaça & Online | Pathfinder Therapy",
    description:
      "Contact Brent Kelly about therapy in Lisbon, nature-based Eco-TA and EMDR in Alcobaça, or online sessions. Arrange a free initial Zoom consultation.",
    canonical: "https://www.pathfindertherapy.com/contact/"
  });
  return html;
}

function replaceMainContent(html, mainInner) {
  return html.replace(
    /<main id="main-content"[\s\S]*?<\/main>/,
    `<main id="main-content" class="siteMain interiorMain" tabindex="-1">${mainInner}</main>`
  );
}

function buildInteriorPage(shellHtml, options) {
  return buildInteriorPageV2(shellHtml, options);
}

const ABOUT_PAGE_CSS = `<style id="pathfinder-about-team">
.pfAboutPage { display: grid; gap: 0; }
.pfAboutHero { padding: clamp(36px, 6vw, 72px) var(--pf-space-inline); border-bottom: 1px solid rgba(246,242,234,.08); }
.pfAboutHeroInner { max-width: 1180px; margin: 0 auto; display: grid; gap: 16px; }
.pfAboutHero .pfSectionTitle { max-width: 25ch; text-wrap: balance; }
.pfAboutHero .pfSectionLead { max-width: 46rem; }
.pfAboutHero a { color: inherit; text-decoration: underline; text-underline-offset: .2em; }
.pfAboutHero a:hover, .pfAboutHero a:focus-visible { color: var(--pf-linen); }
.pfAboutNote { margin: 4px 0 0; max-width: 54rem; font-family: var(--pf-font-sans); font-size: var(--pf-text-body-sm); line-height: var(--pf-leading-body); color: var(--pf-linen-muted); }
.pfTeamSection { padding: clamp(40px, 6vw, 72px) var(--pf-space-inline); background: var(--pf-parchment); color: var(--pf-stone); }
.pfTeamInner { max-width: 1180px; margin: 0 auto; display: grid; gap: 28px; }
.pfTeamIntro { display: grid; gap: 10px; max-width: 48rem; }
.pfTeamIntro h2 { margin: 0; font-family: var(--pf-font-serif); font-size: clamp(1.8rem, 4vw, 3rem); line-height: 1.05; color: var(--pf-stone); }
.pfTeamIntro p { margin: 0; font-family: var(--pf-font-sans); font-size: var(--pf-text-body); line-height: var(--pf-leading-body); color: var(--pf-stone-muted); }
.pfTeamGrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; align-items: stretch; }
.pfTherapistCard { display: grid; grid-template-rows: auto 1fr; overflow: hidden; border: 1px solid var(--pf-border-light); border-radius: var(--pf-radius-md); background: #fff; box-shadow: var(--pf-shadow-card); }
.pfTherapistCard img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; object-position: center 18%; display: block; background: #111a18; }
.pfTherapistCopy { display: grid; gap: 12px; padding: clamp(18px, 3vw, 24px); }
.pfTherapistAvailability { width: fit-content; margin: 0; padding: 6px 10px; border: 1px solid rgba(200,154,88,.4); border-radius: var(--pf-radius-pill); color: var(--pf-bronze); font-family: var(--pf-font-sans); font-size: 0.6875rem; font-weight: 700; letter-spacing: .11em; text-transform: uppercase; }
.pfTherapistCopy h3 { margin: 0; font-family: var(--pf-font-serif); font-size: clamp(1.6rem, 2.8vw, 2.15rem); line-height: 1.05; color: var(--pf-stone); }
.pfTherapistRole { margin: -4px 0 0; font-family: var(--pf-font-sans); font-weight: 700; color: var(--pf-stone); }
.pfTherapistCopy p { margin: 0; font-family: var(--pf-font-sans); font-size: var(--pf-text-body-sm); line-height: var(--pf-leading-body); color: var(--pf-stone-muted); }
.pfTherapistTags { margin: 4px 0 0; padding: 0; list-style: none; display: flex; flex-wrap: wrap; gap: 8px; }
.pfTherapistTags li { padding: 6px 9px; border-radius: var(--pf-radius-pill); background: var(--pf-parchment-muted); color: var(--pf-stone); font-family: var(--pf-font-sans); font-size: 0.75rem; }
.pfAboutBoundary { padding: clamp(40px, 6vw, 72px) var(--pf-space-inline); background: var(--pf-forest-deep); color: var(--pf-linen); border-top: 1px solid rgba(246,242,234,.08); }
.pfAboutBoundaryInner { max-width: 1180px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, .7fr) minmax(0, 1fr); gap: clamp(24px, 4vw, 52px); align-items: start; }
.pfAboutBoundary p { margin: 0; font-family: var(--pf-font-sans); font-size: var(--pf-text-body); line-height: var(--pf-leading-body); color: var(--pf-linen-muted); }
.pfAboutPage .lpEndCta { padding: clamp(40px, 6vw, 72px) var(--pf-space-inline); background: var(--pf-forest-deep); color: var(--pf-linen); border-top: 1px solid rgba(246,242,234,.08); }
.pfAboutPage .lpEndCtaInner { max-width: 1180px; margin: 0 auto; display: grid; gap: 16px; }
.pfAboutPage .lpEndCta .pfSectionTitle { max-width: 14ch; color: var(--pf-linen); }
.pfAboutPage .lpEndCta .pfSectionLead { color: var(--pf-linen-muted); }
@media (max-width: 960px) {
  .pfTeamGrid, .pfAboutBoundaryInner { grid-template-columns: 1fr; }
}
</style>`;

function buildAboutPage(shellHtml) {
  const heading = "Meet Brent Kelly and the Pathfinder Therapy team";
  const description =
    "Meet Brent Kelly for therapy in Lisbon and online, Tim Felton for online EMDR in the UK and Sophie Gidley for online couples therapy.";
  const canonical = "https://www.pathfindertherapy.com/about/";
  const therapists = [
    {
      name: "Brent Kelly",
      role: "Trauma-informed psychotherapist · EMDR Therapist",
      availability: "Lisbon clinic and online",
      image: "/assets/images/team/brent-kelly.jpeg",
      alt: "Brent Kelly, therapist at Pathfinder Therapy Lisbon",
      summary:
        "Brent leads Pathfinder Therapy. He meets adults at the Lisbon clinic, at our nature-based practice in Alcobaça and online.",
      detail:
        "His work is relational, trauma-informed and grounded in Transactional Analysis, EMDR and careful attention to attachment, identity, anxiety and life transitions.",
      tags: ["EATA registered", "ITAA member", `<a href="https://www.emdria.org/" style="color:inherit;text-decoration:underline;text-underline-offset:3px">Member of EMDRIA</a>`, "EMDR Therapist", "Transactional Analysis"]
    },
    {
      name: "Tim Felton",
      role: "Online therapist · EMDR Therapist",
      availability: "Online sessions only",
      image: "/assets/images/team/tim-felton.jpeg",
      alt: "Tim Felton, online therapist with Pathfinder Therapy",
      summary:
        "Tim supports Pathfinder clients online, offering a steady therapeutic space for people navigating stress, change and the impact of difficult life experiences.",
      detail:
        "His background brings together clinical training, lived experience and a calm, practical approach to helping clients make sense of what they are carrying.",
      tags: ["Therapist", "EMDR Therapist", "Veteran", "Online therapy"]
    },
    {
      name: "Sophie Gidley",
      role: "Online couples therapist",
      availability: "Online couples therapy",
      image: "/assets/images/team/sophie-gidley.webp",
      alt: "Sophie Gidley, online couples therapist with Pathfinder Therapy",
      summary:
        "Sophie is a psychotherapeutic counsellor who works with couples and individuals, with a particular focus on relationship patterns, communication and repair.",
      detail:
        "Her practice is grounded in Transactional Analysis and a down-to-earth, non-judgemental therapeutic style. Through Pathfinder Therapy, Sophie offers online couples sessions only.",
      tags: ["BACP member", "UKATA member", "TA diploma", "Couples counselling"]
    }
  ];

  const teamCards = therapists
    .map(
      (therapist) => `<article class="pfTherapistCard" id="${therapist.name.toLowerCase().replaceAll(" ", "-")}">
  <img src="${therapist.image}" width="320" height="400" alt="${therapist.alt}" loading="lazy" decoding="async" />
  <div class="pfTherapistCopy">
    <p class="pfTherapistAvailability">${therapist.availability}</p>
    <h3>${therapist.name}</h3>
    <p class="pfTherapistRole">${therapist.role}</p>
    <p>${therapist.summary}</p>
    <p>${therapist.detail}</p>
    <ul class="pfTherapistTags" aria-label="${therapist.name} credentials">${therapist.tags
      .map((tag) => `<li>${tag}</li>`)
      .join("")}</ul>
  </div>
</article>`
    )
    .join("");

  const mainInner = `<article class="pfAboutPage">
<section class="pfAboutHero" aria-labelledby="about-title">
  <div class="pfAboutHeroInner">
    <p class="pfKicker">About Pathfinder Therapy</p>
    <h1 class="pfSectionTitle" id="about-title">${heading}</h1>
    <p class="pfSectionLead">Brent Kelly is an English-speaking therapist offering <a href="/therapy/individual/">individual psychotherapy</a> and <a href="/emdr-therapy-lisbon/">EMDR in Lisbon</a>. You can also meet Brent online across Portugal or at our <a href="/nature-based-therapy-alcobaca/">nature-based practice in Alcobaça</a>.</p>
    <p class="pfAboutNote">Tim Felton and Brent offer <a href="/online-emdr-therapy-uk/">online EMDR for adults in the UK</a>. Sophie Gidley offers <a href="/therapy/couples/">online couples therapy</a>.</p>
  </div>
</section>
<section class="pfTeamSection" aria-labelledby="team-title">
  <div class="pfTeamInner">
    <div class="pfTeamIntro">
      <p class="pfKicker">The team</p>
      <h2 id="team-title">Who you may work with</h2>
      <p>Brent sees clients in person and online. Tim and Sophie work online only.</p>
    </div>
    <div class="pfTeamGrid">${teamCards}</div>
  </div>
</section>
<section class="pfAboutBoundary" aria-labelledby="clinic-boundary-title">
  <div class="pfAboutBoundaryInner">
    <div>
      <p class="pfKicker">Lisbon and online</p>
      <h2 class="pfSectionTitle" id="clinic-boundary-title">Who will I speak to first?</h2>
    </div>
    <p>Your 15-minute Discovery Call is with Brent. You can tell him what brings you here, ask about a particular therapist and check current availability. The call is separate from a paid session and does not guarantee a place or a start date.</p>
  </div>
</section>
<section class="lpEndCta" aria-labelledby="about-next-step">
  <div class="lpEndCtaInner">
    <p class="pfKicker">Next step</p>
    <h2 class="pfSectionTitle" id="about-next-step">Meet the right therapist.</h2>
    <p class="pfSectionLead">Arrange a Discovery Call or send a question first if you are unsure who to see.</p>
    <div class="lpHeroActions">
      <a class="lpPrimaryCta" href="${BOOKING_PATH}">${BOOKING_LABEL}</a>
      <a class="lpSecondaryCta" href="${ENQUIRY_PATH}">${ENQUIRY_LABEL}</a>
    </div>
  </div>
</section>
</article>`;

  const schema = `${ABOUT_PAGE_CSS}
<script type="application/ld+json">
${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: heading,
    description,
    url: canonical,
    about: { "@id": "https://www.pathfindertherapy.com/#medical-business" },
    mainEntity: therapists.map(({ name }) => ({ "@id": `${canonical}#${name.toLowerCase().replaceAll(" ", "-")}` }))
  })}
</script>`;

  return buildInteriorPageV2(shellHtml, {
    title: "Brent Kelly & Team | Pathfinder Therapy Lisbon",
    description,
    canonical,
    mainInner,
    schema
  });
}

function buildFaqPage(shellHtml) {
  const mainInner = `<article class="approachPage">
<section class="approachHero" aria-labelledby="faq-title">
  <div class="approachHeroCopy">
    <p class="sectionKicker">Questions</p>
    <h1 class="approachHeroTitle" id="faq-title">Frequently asked questions</h1>
    <p class="approachHeroText">Clear answers about therapy with Pathfinder Therapy in Lisbon and online — so you can decide your next step with less uncertainty.</p>
  </div>
</section>
<section class="approachEssay" aria-labelledby="faq-booking">
  <div class="approachEssayInner">
    <p class="sectionKicker">Booking</p>
    <h2 class="approachSectionTitle" id="faq-booking">How do I arrange an initial consultation?</h2>
    <div class="approachBody">
      <p>You can <a href="${BOOKING_PATH}">arrange an initial consultation directly</a> or <a href="${ENQUIRY_PATH}">send an enquiry first</a> if you would prefer to ask a question. Initial consultations take place securely by Zoom. Brent replies to non-urgent messages within one working day.</p>
      <p>You can also email <a href="mailto:hi@pathfindertherapy.com">hi@pathfindertherapy.com</a> or call/WhatsApp <a href="tel:+351914775365">+351 914 775 365</a>.</p>
    </div>
  </div>
</section>
<section class="approachEssay" aria-labelledby="faq-who">
  <div class="approachEssayInner">
    <p class="sectionKicker">Who this is for</p>
    <h2 class="approachSectionTitle" id="faq-who">Who do you work with?</h2>
    <div class="approachBody">
      <p>Adults and couples navigating trauma, anxiety, attachment, relationship difficulties, life transitions, and complex experiences — including military veterans. Sessions are in English.</p>
      <p>Brent leads the Lisbon clinic and face-to-face work. Tim Felton and Sophie Gidley support online therapy through Pathfinder, with Sophie offering online couples therapy.</p>
      <p>You do not need a diagnosis to begin. Many people start with a feeling, a pattern, or a sense that something needs attention.</p>
    </div>
  </div>
</section>
<section class="approachEssay" aria-labelledby="faq-location">
  <div class="approachEssayInner">
    <p class="sectionKicker">Location</p>
    <h2 class="approachSectionTitle" id="faq-location">Can I see you in person or online?</h2>
    <div class="approachBody">
      <p>Yes. Brent offers sessions at the Pathfinder Therapy clinic in Lisbon (R. Rodrigues Sampaio 76) and secure online therapy across Portugal and internationally where appropriate. Tim and Sophie work online only through Pathfinder.</p>
    </div>
  </div>
</section>
<section class="approachEssay" aria-labelledby="faq-first">
  <div class="approachEssayInner">
    <p class="sectionKicker">First session</p>
    <h2 class="approachSectionTitle" id="faq-first">What happens in a first session?</h2>
    <div class="approachBody">
      <p>The first meeting is a chance to understand what brings you to therapy, ask questions, and sense whether the approach feels like a fit. There is no pressure to share your full history immediately.</p>
      <p><a href="/knowledge-library/what-happens-in-a-first-therapy-session/">Read more about first sessions</a>.</p>
    </div>
  </div>
</section>
<section class="approachEssay" aria-labelledby="faq-emdr">
  <div class="approachEssayInner">
    <p class="sectionKicker">EMDR &amp; trauma</p>
    <h2 class="approachSectionTitle" id="faq-emdr">Do you offer EMDR and trauma therapy?</h2>
    <div class="approachBody">
      <p>Yes. Brent is an EMDR Therapist and offers trauma-informed psychotherapy, EMDR where clinically appropriate, Transactional Analysis and relational work.</p>
      <p><a href="/knowledge-library/what-is-trauma-therapy/">What is trauma therapy?</a> · <a href="/knowledge-library/how-does-emdr-work/">How does EMDR work?</a></p>
    </div>
  </div>
</section>
<section class="approachEssay" aria-labelledby="faq-fees">
  <div class="approachEssayInner">
    <p class="sectionKicker">Fees</p>
    <h2 class="approachSectionTitle" id="faq-fees">How much do sessions cost?</h2>
    <div class="approachBody">
      <p>New-client psychotherapy and Portugal EMDR sessions are €95 for 50 minutes. Couples sessions are €170 for 90 minutes. Existing clients retain their agreed fees and durations. See the <a href="/fees/">fees page</a>.</p>
    </div>
  </div>
</section>
<section class="approachEssay" aria-labelledby="faq-confidential">
  <div class="approachEssayInner">
    <p class="sectionKicker">Confidentiality</p>
    <h2 class="approachSectionTitle" id="faq-confidential">Is therapy confidential?</h2>
    <div class="approachBody">
      <p>Yes. Sessions are confidential within ethical and legal limits. Brent is registered with EATA and a member of ITAA, holds professional indemnity insurance, and receives clinical supervision.</p>
    </div>
  </div>
</section>
<section class="approachEssay" aria-labelledby="faq-crisis">
  <div class="approachEssayInner">
    <p class="sectionKicker">Urgent support</p>
    <h2 class="approachSectionTitle" id="faq-crisis">Is this a crisis service?</h2>
    <div class="approachBody">
      <p>No. Pathfinder Therapy is for non-urgent enquiries only. If you are in crisis or immediate danger, contact local emergency services or see our <a href="/crisis-support/">crisis support page</a>.</p>
    </div>
  </div>
</section>
</article>`;

  const schema = `<script type="application/ld+json">
{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[
{"@type":"Question","name":"How do I arrange an initial consultation?","acceptedAnswer":{"@type":"Answer","text":"You can arrange an initial consultation at pathfindertherapy.com/book or send an enquiry at pathfindertherapy.com/start. Brent replies within one working day."}},
{"@type":"Question","name":"Can I see Brent in person or online?","acceptedAnswer":{"@type":"Answer","text":"Yes. Brent offers sessions at the Lisbon clinic and securely online across Portugal. Tim Felton and Sophie Gidley support online-only therapy through Pathfinder."}},
{"@type":"Question","name":"How much do sessions cost?","acceptedAnswer":{"@type":"Answer","text":"Individual sessions are from EUR 95 for 50 minutes."}},
{"@type":"Question","name":"Do you offer EMDR and trauma therapy?","acceptedAnswer":{"@type":"Answer","text":"Yes. Brent is an EMDR Therapist and offers trauma-informed psychotherapy and EMDR where clinically appropriate."}}
]}
</script>`;

  return buildInteriorPageWithBookingPanel(shellHtml, {
    title: "FAQ | Therapist Lisbon | Pathfinder Therapy",
    description:
      "Answers about booking, fees, online therapy, EMDR, trauma therapy, and first sessions with Pathfinder Therapy in Lisbon and online.",
    canonical: "https://www.pathfindertherapy.com/faq/",
    mainInner,
    schema
  });
}

function buildFeesPage(shellHtml) {
  const mainInner = `<article class="approachPage feesPage">
<section class="approachHero" aria-labelledby="fees-title">
  <div class="approachHeroCopy">
    <p class="sectionKicker">Fees</p>
    <h1 class="approachHeroTitle" id="fees-title">Session fees</h1>
    <p class="approachHeroText">Current fees for private psychotherapy in Lisbon and online. Existing clients retain their agreed fees and session durations.</p>
    <table class="pfFeeSummary"><caption>Fees at a glance</caption><thead><tr><th scope="col">Session</th><th scope="col">Length</th><th scope="col">Fee</th></tr></thead><tbody>
      <tr><th scope="row"><a href="#fees-individual">Individual therapy</a></th><td>50 min</td><td>€95</td></tr>
      <tr><th scope="row"><a href="#fees-emdr">EMDR · Lisbon / Portugal</a></th><td>50 min</td><td>€95</td></tr>
      <tr><th scope="row"><a href="#fees-couples">Couples therapy</a></th><td>90 min</td><td>€170</td></tr>
      <tr><th scope="row"><a href="/online-emdr-therapy-uk/">EMDR · UK, online only</a></th><td>60 min</td><td>£80</td></tr>
      <tr><th colspan="3" scope="colgroup">EMDR intensive therapy · Launching soon</th></tr>
      ${intensiveFeeRows()}
    </tbody></table>
    <p>A <a href="#fees-consultation">15-minute Discovery Call</a> is separate from a paid therapy session. There is no obligation to continue.</p>
  </div>
</section>
<section class="approachEssay" aria-labelledby="fees-individual">
  <div class="approachEssayInner">
    <h2 class="approachSectionTitle" id="fees-individual">Individual therapy</h2>
    <div class="approachBody">
      <p><strong>€95</strong> for a 50-minute session.</p>
      <p>Brent offers <a href="/therapy/individual/">individual therapy for adults</a> at our Lisbon clinic and <a href="/therapy/online/">online across Portugal</a>.</p>
    </div>
  </div>
</section>
<section class="approachEssay" aria-labelledby="fees-emdr">
  <div class="approachEssayInner">
    <h2 class="approachSectionTitle" id="fees-emdr">EMDR</h2>
    <div class="approachBody">
      <p><strong>€95</strong> for a 50-minute session.</p>
      <p>Brent offers <a href="/emdr-therapy-lisbon/">EMDR in Lisbon and online in Portugal</a> where clinically appropriate. Read about <a href="/therapy/emdr/">assessment and preparation for EMDR</a>.</p>
    </div>
  </div>
</section>
<section class="approachEssay" aria-labelledby="fees-intensives">
  <div class="approachEssayInner">
    <h2 class="approachSectionTitle" id="fees-intensives">EMDR intensives · Launching soon</h2>
    <div class="approachBody">
      <p>Allow at least seven calendar days for preparation, blocks of two or three treatment days, rest and follow-up. Each intensive day includes five clinical hours in Lisbon or four online. Breaks, the hour for lunch and rest days carry no charge.</p>
      <p>We confirm the total cost in writing, including any separate appointments, before you decide. <a href="${intensiveRoute}#fees">Compare day rates and example programme totals</a>, including a <a href="${intensiveRoute}#five-day">five-day intensive for a veteran</a>. For work or childcare arrangements, <a href="${intensiveRoute}#time-away">check the full time to reserve</a> including breaks and lunch.</p>
    </div>
  </div>
</section>
<section class="approachEssay" aria-labelledby="fees-couples">
  <div class="approachEssayInner">
    <h2 class="approachSectionTitle" id="fees-couples">Couples therapy</h2>
    <div class="approachBody">
      <p><strong>€170</strong> for a 90-minute session.</p>
      <p>Sophie Gidley offers <a href="/therapy/couples/">online couples therapy</a>. You can ask Brent separately about face-to-face work in Lisbon.</p>
    </div>
  </div>
</section>
<section class="approachEssay" aria-labelledby="fees-consultation">
  <div class="approachEssayInner">
    <h2 class="approachSectionTitle" id="fees-consultation">Discovery Call</h2>
    <div class="approachBody">
      <p>You can <a href="${BOOKING_PATH}">book a 15-minute Discovery Call</a> or <a href="${ENQUIRY_PATH}">send an enquiry first</a>. Ask Brent about fees, who you would see and current availability. A call does not guarantee a therapy place or start date.</p>
    </div>
  </div>
</section>
<section class="approachEssay" aria-labelledby="fees-payment">
  <div class="approachEssayInner">
    <h2 class="approachSectionTitle" id="fees-payment">Payment and cancellation</h2>
    <div class="approachBody">
      <p>Payment arrangements are agreed before sessions begin. Cancellation terms are shared at booking so expectations are clear for both parties.</p>
      <p>Pathfinder Therapy is a private practice. Sessions are not typically covered by public health insurance in Portugal.</p>
    </div>
  </div>
</section>
</article>`;

  const schema = `<style id="pathfinder-fee-summary">
.feesPage .approachHero{padding-block:32px}.feesPage .approachEssay{padding-block:32px}.feesPage .approachHeroText{margin-bottom:24px}.pfFeeSummary{width:100%;border-collapse:collapse;font-size:15px;line-height:1.5;margin:24px 0}.pfFeeSummary caption{text-align:left;font-size:18px;font-weight:600;margin-bottom:12px}.pfFeeSummary th,.pfFeeSummary td{padding:12px 8px;border-bottom:1px solid rgba(246,242,234,.2);text-align:left}.pfFeeSummary th:first-child{padding-left:0}.pfFeeSummary tbody th{font-weight:400}.pfFeeSummary td{white-space:nowrap}.pfFeeSummary a{text-underline-offset:4px}.feesPage [id^="fees-"]{scroll-margin-top:100px}@media(max-width:480px){.pfFeeSummary{font-size:14px}.pfFeeSummary th,.pfFeeSummary td{padding:12px 5px}}
</style><script type="application/ld+json">
{"@context":"https://schema.org","@type":"MedicalBusiness","name":"Pathfinder Therapy","url":"https://www.pathfindertherapy.com/fees/","priceRange":"EUR95","makesOffer":[
{"@type":"Offer","price":"95","priceCurrency":"EUR","description":"Individual psychotherapy session (50 minutes)"},
{"@type":"Offer","price":"95","priceCurrency":"EUR","description":"EMDR session (50 minutes)"},
{"@type":"Offer","price":"170","priceCurrency":"EUR","description":"Couples therapy session (90 minutes)"}
]}
</script>`;

  return buildInteriorPageWithBookingPanel(shellHtml, {
    title: "Fees | Therapist Lisbon | Pathfinder Therapy",
    description:
      "Compare fees for individual therapy, couples therapy, regular EMDR sessions and planned EMDR intensive therapy in Lisbon and online.",
    canonical: "https://www.pathfindertherapy.com/fees/",
    mainInner,
    schema,
    slimBookingPanel: true
  });
}

function patchSitemap(sitemapXml) {
  let next = sitemapXml.replace(/<url>[\s\S]*?<\/url>/g, entry => (entry.includes("/availability/") || entry.includes("/book/</loc>")) ? "" : entry);
  const additions = [
    { loc: "https://www.pathfindertherapy.com/knowledge-library/autonomy-attachment-and-the-search-for-security/", priority: "0.6" },
    { loc: "https://www.pathfindertherapy.com/about/", priority: "0.8" },
    { loc: "https://www.pathfindertherapy.com/faq/", priority: "0.75" },
    { loc: "https://www.pathfindertherapy.com/fees/", priority: "0.75" },
    { loc: "https://www.pathfindertherapy.com/crisis-support/", priority: "0.55" },
    { loc: "https://www.pathfindertherapy.com/therapy/individual/", priority: "0.9" },
    { loc: "https://www.pathfindertherapy.com/therapy/couples/", priority: "0.9" },
    { loc: "https://www.pathfindertherapy.com/therapy/emdr/", priority: "0.9" },
    { loc: intensiveUrl, priority: "0.9" },
    { loc: guideUrl, priority: "0.8" },
    { loc: "https://www.pathfindertherapy.com" + selfTestRoute, priority: "0.8" },
    { loc: "https://www.pathfindertherapy.com/therapy/online/", priority: "0.9" },
    { loc: "https://www.pathfindertherapy.com/psychotherapy-lisbon/", priority: "0.88" },
    { loc: "https://www.pathfindertherapy.com/trauma-therapy-lisbon/", priority: "0.88" },
    { loc: "https://www.pathfindertherapy.com/emdr-therapy-lisbon/", priority: "0.88" },
    { loc: "https://www.pathfindertherapy.com/english-speaking-therapist-lisbon/", priority: "0.88" }
  ];

  for (const entry of additions) {
    if (next.includes(entry.loc)) continue;
    next = next.replace(
      "</urlset>",
      `  <url>\n    <loc>${entry.loc}</loc>\n    <priority>${entry.priority}</priority>\n  </url>\n</urlset>`
    );
  }

  // Only claim dates for pages materially updated by this release; never use build time.
  // The 11 November 2026 release (575d93d, 1a472c9) materially changed
  // discovery-call invitations, availability and/or pricing on these core pages.
  const discoveryCallUpdates = new Set(["/", "/fees/", "/contact/", "/psychotherapy-lisbon/", "/trauma-therapy-lisbon/", "/emdr-therapy-lisbon/", "/english-speaking-therapist-lisbon/", "/therapy/emdr/", "/therapy/online/"]);
  // Contextual English-language links and a dedicated EMDR title/description were revised on 3 December.
  const seoMetadataUpdates = new Set(["/psychotherapy-lisbon/", "/emdr-therapy-lisbon/"]);
  // Substantive page, pricing and guidance changes, excluding shared navigation and style changes.
  const decemberReview = new Set([
    "/", "/about/", "/therapy/", "/approach/", "/fees/", "/english-speaking-therapist-lisbon/",
    "/therapy/individual/", "/therapy/online/", "/therapy/emdr/",
    "/knowledge-library/transactional-analysis-and-physis/", "/knowledge-library/what-is-trauma-therapy/",
    "/knowledge-library/can-therapy-help-anxiety/", "/knowledge-library/online-therapy/",
    "/knowledge-library/veterans-and-trauma/"
  ]);
  const updatedRoutes = new Set(["/", "/fees/", "/knowledge-library/", ...KNOWLEDGE_ARTICLE_META.map(article => `/knowledge-library/${article.slug}/`)]);
  const searchContentUpdates = new Set(["/", "/trauma-therapy-lisbon/", "/emdr-therapy-lisbon/", "/therapy/emdr/", "/therapy/online/"]);
  const organicDiscoveryUpdates = new Set(["/", "/journal/", "/psychotherapy-lisbon/", "/english-speaking-therapist-lisbon/", "/emdr-therapy-lisbon/", "/therapy/emdr/", "/knowledge-library/how-does-emdr-work/", "/knowledge-library/what-is-trauma-therapy/", "/knowledge-library/what-happens-in-a-first-therapy-session/", "/knowledge-library/online-therapy/"]);
  next = next.replace(/<url>[\s\S]*?<\/url>/g, entry => {
    const location = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (!location) return entry;
    const route = new URL(location).pathname;
    const releaseDate = route === selfTestRoute ? "2027-01-02"
      : [guideRoute, intensiveRoute, "/", "/knowledge-library/veterans-and-trauma/", "/knowledge-library/how-does-emdr-work/", "/knowledge-library/what-is-trauma-therapy/", "/knowledge-library/can-therapy-help-anxiety/", "/therapy/", "/fees/", "/therapy/emdr/", "/therapy/online/", "/emdr-therapy-lisbon/", UK_EMDR_ROUTE, "/journal/", "/knowledge-library/", "/trauma-therapy-lisbon/", "/english-speaking-therapist-lisbon/"].includes(route) ? "2027-01-01"
      : route === "/knowledge-library/autonomy-attachment-and-the-search-for-security/" ? "2026-02-14"
      : decemberReview.has(route) ? "2026-12-14"
      : seoMetadataUpdates.has(route) ? "2026-12-03"
      : discoveryCallUpdates.has(route) ? "2026-11-11"
      : organicDiscoveryUpdates.has(route) ? "2026-11-02"
      : searchContentUpdates.has(route) ? "2026-10-02"
      : updatedRoutes.has(route) ? "2026-09-20" : null;
    if (!releaseDate) return entry;
    const currentDate = entry.match(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/)?.[1];
    const lastmod = currentDate && currentDate > releaseDate ? currentDate : releaseDate;
    return /<lastmod>/.test(entry)
      ? entry.replace(/<lastmod>[^<]+<\/lastmod>/, `<lastmod>${lastmod}</lastmod>`)
      : entry.replace("</loc>", `</loc><lastmod>${lastmod}</lastmod>`);
  });
  return next;
}

function buildThankYouPage(contactHtml) {
  const parts = extractPageParts(contactHtml);
  const mainInner = `<section class="lpHero" style="max-width:42rem">
    <p class="lpKicker">Enquiry received</p>
    <h1 class="lpTitle">Thank you — Brent will be in touch soon.</h1>
    <p class="lpLead">Your enquiry was sent securely. Brent responds to non-urgent messages within one working day, usually sooner.</p>
    <ul class="lpSteps">
      <li><span class="lpStepNum" aria-hidden="true">✓</span><span>Your message has been received confidentially.</span></li>
      <li><span class="lpStepNum" aria-hidden="true">2</span><span>Brent will reply by email to arrange an initial conversation.</span></li>
      <li><span class="lpStepNum" aria-hidden="true">3</span><span>If you both agree it feels right, your first session can be booked in Lisbon or online.</span></li>
    </ul>
    <div class="lpHeroActions">
      <a class="lpSecondaryCta" href="/">Return to homepage</a>
      <a class="lpSecondaryCta" href="${BOOKING_PATH}">${BOOKING_LABEL}</a>
    </div>
    <p class="lpReassurance">If you are in crisis or immediate danger, contact local emergency services. This service is for non-urgent enquiries only.</p>
  </section>`;
  let html = wrapInShellV2({
    ...parts,
    route: "/thank-you/",
    mainInner,
    interior: false
  });
  html = patchHtml(html, {
    robots: "noindex, nofollow",
    title: "Thank You | Pathfinder Therapy",
    description: "Your enquiry has been received securely by Pathfinder Therapy.",
    canonical: "https://www.pathfindertherapy.com/thank-you/"
  });
  html = injectBeforeBodyClose(html, THANK_YOU_SCRIPT);
  return html;
}

async function downloadAsset(assetPath) {
  const url = `${PREVIEW_ORIGIN}${assetPath}`;
  const response = await fetch(url);
  if (!response.ok) {
    console.warn(`Skipping missing asset ${url}`);
    return;
  }

  const target = path.join(OUT_DIR, assetPath.replace(/^\//, ""));
  await mkdir(path.dirname(target), { recursive: true });
  const buffer = Buffer.from(await response.arrayBuffer());
  await writeFile(target, buffer);
}

async function main() {
  console.log(`Building production mirror from ${PREVIEW_ORIGIN}`);
  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
  const staticAssets = [
    ["public/_headers", "_headers"],
    ["public" + programmePdf, programmePdf.slice(1)],
    ["public" + worksheetPdf, worksheetPdf.slice(1)],
    ["public/assets/images/about-brent-pathfinder-logo.webp", "assets/images/about-brent-pathfinder-logo.webp"],
    ["public/assets/images/pathfinder-path-icon.png", "assets/images/pathfinder-path-icon.png"],
    ["public/assets/images/pathfinder-path-icon-hq.png", "assets/images/pathfinder-path-icon-hq.png"],
    ["public/assets/images/eata-logo.svg", "assets/images/eata-logo.svg"],
    ["public/assets/images/itaa-member-badge.svg", "assets/images/itaa-member-badge.svg"],
    ["public/images/team/brent-kelly.jpeg", "assets/images/team/brent-kelly.jpeg"],
    ["public/images/team/tim-felton.jpeg", "assets/images/team/tim-felton.jpeg"],
    ["public/images/team/sophie-gidley.webp", "assets/images/team/sophie-gidley.webp"],
    [
      "public/assets/images/locallista-lis-signature-default.svg",
      "assets/images/locallista-lis-signature-default.svg"
    ],
    [
      "public/assets/images/accreditations/ncps-recognised-counselling-service.png",
      "assets/images/accreditations/ncps-recognised-counselling-service.png"
    ]
  ];
  for (const [sourceRel, targetRel] of staticAssets) {
    const source = path.join(repoRoot, sourceRel);
    const target = path.join(OUT_DIR, targetRel);
    await mkdir(path.dirname(target), { recursive: true });
    await cp(source, target);
  }

  let sitemapXml;
  try {
    sitemapXml = await fetchText(LIVE_SITEMAP);
  } catch {
    console.warn(`Primary sitemap unavailable at ${LIVE_SITEMAP}, falling back to preview.`);
    sitemapXml = await fetchText(FALLBACK_SITEMAP);
  }
  const routes = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => {
    const url = new URL(match[1]);
    return url.pathname.endsWith("/") ? url.pathname : `${url.pathname}/`;
  });

  const builtRoutes = new Set([
    "/start/",
    "/thank-you/",
    "/book/",
    "/book-confirmed/",
    "/availability/",
    "/faq/",
    "/fees/",
    "/contact/",
    "/crisis-support/",
    "/about/",
    "/",
    ...getServicePageRoutes(),
    intensiveRoute,
    guideRoute,
    selfTestRoute,
    UK_EMDR_ROUTE,
    ALCOBACA_ROUTE,
    ...getLocalLandingRoutes(),
    ...getKnowledgeLibraryBuiltRoutes()
  ]);
  const assetPaths = new Set(["/robots.txt", "/rss.xml", "/sitemap.xml", "/favicon.ico", "/favicon.svg"]);
  let contactHtml = "";
  let homeHtml = "";

  for (const route of routes) {
    if (builtRoutes.has(route)) {
      if (route === "/") {
        const previewUrl = `${PREVIEW_ORIGIN}${route}`;
        try {
          homeHtml = await fetchText(previewUrl);
          for (const asset of extractAssetPaths(homeHtml)) assetPaths.add(asset);
        } catch (error) {
          console.warn(`Skipping unavailable route ${route}: ${error.message}`);
        }
      }
      console.log(`Skipping ${route} (built separately)`);
      continue;
    }

    const previewUrl = `${PREVIEW_ORIGIN}${route}`;
    let html;
    try {
      html = await fetchText(previewUrl);
    } catch (error) {
      console.warn(`Skipping unavailable route ${route}: ${error.message}`);
      continue;
    }
    if (route === "/contact/") {
      contactHtml = html;
    }
    for (const asset of extractAssetPaths(html)) assetPaths.add(asset);
    const metadata = route === "/therapy/" ? {
      title: "Therapy in Lisbon & Online | Pathfinder Therapy",
      description:
        "Explore individual therapy, EMDR and online couples therapy in English. Find our Lisbon clinic, compare fees and ask about availability.",
      canonical: "https://www.pathfindertherapy.com/therapy/"
    } : undefined;
    let patched = applyShellV2(patchHtml(html, metadata), route);
    patched = applySprint3Transforms(patched, route);
    patched = stripHydrationScripts(patched);
    await writeRoute(PREVIEW_ORIGIN, route, patched);
    const sprintNote =
      route === "/therapy/" || route === "/about/"
        ? " + booking panel"
        : route === "/approach/" || route === "/knowledge-library/"
          ? " + essay/booking panel"
          : route.startsWith("/knowledge-library/")
            ? " + article CTA"
            : ["/journal/", "/retreats/", "/research/"].includes(route)
              ? " + end CTA"
              : "";
    console.log(`Mirrored ${route} (shell v2${sprintNote})`);
  }

  if (!homeHtml) {
    homeHtml = await fetchText(`${PREVIEW_ORIGIN}/`);
  }

  let homePageV2 = stripHydrationScripts(
    patchHtml(buildHomePageV2(homeHtml), {
      title: "Pathfinder Therapy Lisbon | English-Speaking Therapy & EMDR",
      description:
        "Meet Brent Kelly for English-speaking psychotherapy and EMDR in Lisbon or online across Portugal. See fees, directions and how to arrange a 15-minute Discovery Call.",
      canonical: "https://www.pathfindertherapy.com/"
    })
  );
  homePageV2 = injectBeforeBodyClose(homePageV2, AD_LANDING_SCRIPT);
  for (const asset of extractAssetPaths(homePageV2)) assetPaths.add(asset);
  await writeRoute(PREVIEW_ORIGIN, "/", homePageV2);
  console.log("Added / (homepage sprint 2 rebuild)");

  if (!contactHtml) {
    contactHtml = await fetchText(`${PREVIEW_ORIGIN}/contact/`);
  }

  const contactPageV2 = stripHydrationScripts(injectLocationStyles(buildContactPageV2(contactHtml)));
  for (const asset of extractAssetPaths(contactPageV2)) assetPaths.add(asset);
  await writeRoute(PREVIEW_ORIGIN, "/contact/", contactPageV2);
  console.log("Added /contact/ (shell v2)");

  const startHtml = buildStartPage(contactHtml);
  const thankYouHtml = buildThankYouPage(contactHtml);
  const bookHtml = buildBookPage(contactHtml);
  const bookConfirmedHtml = buildBookConfirmedPage(contactHtml);
  for (const asset of extractAssetPaths(startHtml)) assetPaths.add(asset);
  for (const asset of extractAssetPaths(thankYouHtml)) assetPaths.add(asset);
  for (const asset of extractAssetPaths(bookHtml)) assetPaths.add(asset);
  for (const asset of extractAssetPaths(bookConfirmedHtml)) assetPaths.add(asset);
  await writeRoute(PREVIEW_ORIGIN, "/start/", startHtml);
  await writeRoute(PREVIEW_ORIGIN, "/thank-you/", thankYouHtml);
  await writeRoute(PREVIEW_ORIGIN, BOOK_PATH, bookHtml);
  await writeRoute(PREVIEW_ORIGIN, BOOK_CONFIRMED_PATH, bookConfirmedHtml);
  console.log("Added /start/, /thank-you/, /book/, and /book-confirmed/");
  console.log(`Native booking: ${DEFAULT_BOOKING_URL.replace(/^https?:\/\//, "")}`);
  logGoogleAdsBuildConfig();

  const shellHtml = await fetchText(`${PREVIEW_ORIGIN}/approach/`);
  const aboutHtml = stripHydrationScripts(buildAboutPage(shellHtml));
  const faqHtml = stripHydrationScripts(buildFaqPage(shellHtml));
  const feesHtml = stripHydrationScripts(buildFeesPage(shellHtml));
  for (const asset of extractAssetPaths(aboutHtml)) assetPaths.add(asset);
  for (const asset of extractAssetPaths(faqHtml)) assetPaths.add(asset);
  for (const asset of extractAssetPaths(feesHtml)) assetPaths.add(asset);
  await writeRoute(PREVIEW_ORIGIN, "/about/", aboutHtml);
  await writeRoute(PREVIEW_ORIGIN, "/faq/", faqHtml);
  await writeRoute(PREVIEW_ORIGIN, "/fees/", feesHtml);
  console.log("Added /about/, /faq/ and /fees/");

  for (const page of buildAllServicePages(shellHtml)) {
    let serviceHtml = stripHydrationScripts(
      patchHtml(page.html, {
        title: page.meta.title,
        description: page.meta.description,
        canonical: page.meta.canonical
      })
    );
    for (const asset of extractAssetPaths(serviceHtml)) assetPaths.add(asset);
    await writeRoute(PREVIEW_ORIGIN, page.route, serviceHtml);
    console.log(`Added ${page.route} (service page)`);
  }

  const intensiveHtml = stripHydrationScripts(buildIntensivePage(shellHtml, buildInteriorPageV2));
  await writeRoute(PREVIEW_ORIGIN, intensiveRoute, intensiveHtml);
  console.log(`Added ${intensiveRoute} (EMDR intensives)`);

  const guideHtml = stripHydrationScripts(buildPractitionerGuide(shellHtml, buildInteriorPageV2));
  await writeRoute(PREVIEW_ORIGIN, guideRoute, guideHtml);
  console.log(`Added ${guideRoute} (EMDR practitioner resource)`);

  const crisisHtml = stripHydrationScripts(buildCrisisPage(shellHtml, buildInteriorPageV2));
  await writeRoute(PREVIEW_ORIGIN, "/crisis-support/", crisisHtml);
  console.log("Added /crisis-support/");

  for (const page of LOCAL_LANDING_PAGES) {
    const landingHtml = stripHydrationScripts(
      injectLocationStyles(buildLocalLandingPage(shellHtml, page, buildInteriorPageWithBookingPanel))
    );
    await writeRoute(PREVIEW_ORIGIN, page.route, landingHtml);
    console.log(`Added ${page.route} (local landing)`);
  }

  const knowledgeArticles = await loadKnowledgeArticles();

  let libraryIndexHtml = buildKnowledgeLibraryIndexPage(shellHtml, knowledgeArticles, buildInteriorPageV2);
  libraryIndexHtml = applySprint3Transforms(libraryIndexHtml, "/knowledge-library/");
  libraryIndexHtml = stripHydrationScripts(libraryIndexHtml);
  for (const asset of extractAssetPaths(libraryIndexHtml)) assetPaths.add(asset);
  await writeRoute(PREVIEW_ORIGIN, "/knowledge-library/", libraryIndexHtml);
  console.log("Added /knowledge-library/ (knowledge library index)");

  for (const article of knowledgeArticles) {
    let articleHtml = buildKnowledgeArticlePage(shellHtml, article, buildInteriorPageV2);
    articleHtml = applySprint3Transforms(articleHtml, article.route);
    articleHtml = stripHydrationScripts(articleHtml);
    for (const asset of extractAssetPaths(articleHtml)) assetPaths.add(asset);
    await writeRoute(PREVIEW_ORIGIN, article.route, articleHtml);
    console.log(`Added ${article.route} (knowledge article)`);
  }

  const journalHtml = stripHydrationScripts(applySprint3Transforms(buildJournalPage(shellHtml, knowledgeArticles, buildInteriorPageV2), "/journal/"));
  await writeRoute(PREVIEW_ORIGIN, "/journal/", journalHtml);
  console.log("Added /journal/ with links to published articles");

  await writeFile(path.join(OUT_DIR, "llms.txt"), applyCredentialCopy(buildLlmsTxt()), "utf8");
  await writeFile(path.join(OUT_DIR, "ai-summary.json"), applyCredentialCopy(buildAiSummaryJson()), "utf8");
  console.log("Added llms.txt and ai-summary.json");

  const bundledAssetPaths = new Set(staticAssets.map(([, target]) => `/${target}`));
  for (const assetPath of assetPaths) {
    if (!bundledAssetPaths.has(assetPath)) await downloadAsset(assetPath);
  }

  // CSS can reference fonts that are absent from the HTML asset list.
  const stylesheetDependencies = new Set();
  for (const assetPath of assetPaths) {
    if (!assetPath.endsWith(".css")) continue;
    const css = await readFile(path.join(OUT_DIR, assetPath), "utf8");
    for (const match of css.matchAll(/url\(["']?([^)'"\s]+)["']?\)/g)) {
      const dependency = new URL(match[1], `${PREVIEW_ORIGIN}${assetPath}`);
      if (dependency.origin === new URL(PREVIEW_ORIGIN).origin) stylesheetDependencies.add(dependency.pathname);
    }
  }
  const dependencyPaths = [...stylesheetDependencies];
  for (let offset = 0; offset < dependencyPaths.length; offset += 8) {
    await Promise.all(dependencyPaths.slice(offset, offset + 8).map(downloadAsset));
  }

  const sitemapPath = path.join(OUT_DIR, "sitemap.xml");
  await writeFile(sitemapPath, patchSitemap(sitemapXml), "utf8");

  const redirectsSource = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "_redirects");
  try {
    await cp(redirectsSource, path.join(OUT_DIR, "_redirects"));
  } catch {
    // Optional redirects file.
  }

  await cp(path.join(repoRoot, "public", "robots.txt"), path.join(OUT_DIR, "robots.txt"));
  await applyLisbonRedesign(OUT_DIR);
  await applyAlcobacaPractice(OUT_DIR);
  await applyUkEmdrLanding(OUT_DIR);
  // Use the same verified enquiry form as booking so every new request reaches Alpha.
  async function connectAlphaEnquiries(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) { await connectAlphaEnquiries(file); continue; }
      if (!entry.name.endsWith('.html')) continue;
      const original = await readFile(file, 'utf8');
      let next = original.replace(/<form\b[^>]*class="[^"]*contactForm[^"]*"[\s\S]*?<\/form>/g,
        `<div class="pfEnquiryOptions"><p class="pfEnquiryAvailability"><strong>Book a Discovery Call or ask about therapy.</strong></p><p>You can ask about availability and possible next steps. If you are seeking a face-to-face session, you can use the separate waiting-list route below. An enquiry does not confirm a therapy place or start date.</p><div class="pfEnquiryActions"><a class="pfEnquiryButton" href="https://booking.pathfindertherapy.com/book">Book a 15-minute Discovery Call</a><a class="pfEnquiryButton pfEnquiryButtonSecondary" href="https://booking.pathfindertherapy.com/book/enquiry">Enquire about availability and next steps</a><a class="pfEnquiryButton pfEnquiryButtonSecondary" href="https://booking.pathfindertherapy.com/book/enquiry?waiting=1">Join the face-to-face waiting list</a></div><p class="pfEnquiryNote">For the face-to-face waiting list, complete the secure form and confirm your email address. Your intake form and therapy agreement will follow automatically. The form explains the paperwork required to join. Completing paperwork does not confirm a therapy place, start date or acceptance into therapy; we will contact you about availability and next steps.</p></div>`);
      if(next!==original) next=next.replace('</head>',`<style id="pf-enquiry-options-style">
#consultation-form.pfContactFormSection{background:#e9e4d8!important;color:#263c35!important;padding:48px 24px!important}
#consultation-form .pfContactFormInner{max-width:760px;margin:0 auto}
#consultation-form .pfSectionTitle{color:#203b33!important;margin:0 0 12px!important}
#consultation-form .pfSectionLead{color:#40534b!important;line-height:1.65}
#consultation-form .pfKicker{color:#765321!important}
.pfEnquiryOptions{display:grid;gap:16px;margin-top:24px;padding:24px;border:1px solid #c6cfc6;border-radius:16px;background:#faf9f4;color:#263c35!important}
.pfEnquiryOptions p{color:#263c35!important;margin:0!important;line-height:1.65!important;font-size:16px}
.pfEnquiryActions{display:flex;flex-wrap:wrap;gap:12px;margin:4px 0}
.pfEnquiryOptions a.pfEnquiryButton{display:inline-flex;align-items:center;justify-content:center;padding:13px 18px;border:1px solid #183c31;border-radius:8px;background:#183c31;color:#fff!important;font-size:15px;font-weight:600;line-height:1.4;text-align:center;text-decoration:none!important;min-height:48px}
.pfEnquiryOptions a.pfEnquiryButtonSecondary{background:#faf9f4;color:#183c31!important}
.pfEnquiryOptions a.pfEnquiryButton:hover{background:#2d5145;color:#fff!important}
.pfEnquiryOptions a.pfEnquiryButton:focus-visible{outline:3px solid #a36b22;outline-offset:4px}
.pfEnquiryOptions p.pfEnquiryNote{font-size:14px;color:#40534b!important}
#enquiry .lpFormIntro{color:#40534b!important}
@media(max-width:600px){#consultation-form.pfContactFormSection{padding:32px 20px!important}.pfEnquiryOptions{padding:20px}.pfEnquiryActions{flex-direction:column}.pfEnquiryButton{width:100%;box-sizing:border-box}}
</style></head>`);
      if(next!==original) await writeFile(file,next,'utf8');
    }
  }
  await connectAlphaEnquiries(OUT_DIR);
  // Run after every page generator, including metadata.
  for (const file of [...await walkHtmlFiles(OUT_DIR), path.join(OUT_DIR, "llms.txt"), path.join(OUT_DIR, "ai-summary.json")]) {
    await writeFile(file, applyDiscoveryCallCopy(await readFile(file, "utf8")).replaceAll("€75", "€95").replaceAll("€120", "€170").replaceAll("EUR75", "EUR95").replaceAll("EUR 75", "EUR 95").replaceAll('"price":"75","priceCurrency":"EUR"', '"price":"95","priceCurrency":"EUR"'), "utf8");
  }
  await applyLisbonBrand(OUT_DIR);
  await applyLisbonRefinement(OUT_DIR);
  await applyLisbonImagery(OUT_DIR);
  await optimiseStaticSite(OUT_DIR);
  // Install the click guard before the first tag script on referring pages.
  for (const file of await walkHtmlFiles(OUT_DIR)) {
    const html = await readFile(file, "utf8");
    const guarded = protectSelfTestLinks(html);
    if (guarded !== html) await writeFile(file, guarded, "utf8");
  }
  // Copy the independent page last, outside the site shell, tracking, booking,
  // branding and asset rewrites. Only the build provenance meta is added.
  await cp(path.join(repoRoot, "public", selfTestRoute), path.join(OUT_DIR, selfTestRoute), { recursive: true });
  await embedBuildProvenance();
  // Cloudflare Pages uses this file for unmatched paths instead of serving the homepage.
  await cp(path.join(repoRoot, "public", "404.html"), path.join(OUT_DIR, "404.html"));

  console.log(`Production build written to ${OUT_DIR}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
