#!/usr/bin/env node
import process from "node:process";

const sha = process.env.PATHFINDER_BUILD_SHA || "";
const baseUrl = process.env.PATHFINDER_VERIFY_BASE_URL || "https://www.pathfindertherapy.com";
const nativeBookingUrl = "https://booking.pathfindertherapy.com/book";
const routes = ["/", "/emdr-intensives/", "/emdr-intensives/practitioner-guide/", "/start/", "/book/", "/fees/", "/about/", "/approach/", "/therapy/", "/contact/", "/faq/"];

const LEGACY_LABELS = [
  "Book Zoom call",
  "Book an initial Zoom call",
  "Book initial Zoom call",
  "Book a consultation",
  "Make an enquiry",
  "Send a brief enquiry",
  "Begin with a conversation",
  "Choose the route that suits you"
];

if (!sha) {
  console.error("PATHFINDER_BUILD_SHA is required");
  process.exit(1);
}

const contentChecks = [
  {
    route: "/emdr-intensives/practitioner-guide/",
    test: (html) => html.includes('href="/downloads/five-day-veteran-emdr-intensive-programme.pdf" download') && html.includes('id="planning-prompts"')
  },
  {
    route: "/emdr-intensives/",
    test: (html) => ["Launching soon", "seven calendar days", "€760", "€646", "£480", "€1,330", "€1,102", "£800", "feeder memories", 'id="five-day"', 'id="timetable"', 'Day 5 · Wednesday', 'Day 1 · Thursday', 'Saturday and Sunday · Two rest days', '/downloads/five-day-veteran-emdr-intensive-programme.pdf', '12:15–13:15', '14:45–16:00', '14:30–15:30', "€3,040", "€2,470", "£1,760"].every(text => html.includes(text)) &&
      html.includes('href="https://booking.pathfindertherapy.com/book/enquiry"')
  },
  {
    route: "/",
    test: (html) =>
      html.replaceAll("&amp;", "&").includes("<title>Pathfinder Therapy Lisbon | English-Speaking Therapy & EMDR</title>") &&
      html.replace(/<br\s*\/?>/gi, " ").includes("English-speaking psychotherapy in") && html.includes("Lisbon.") &&
      !html.includes("Choose the route that suits you") &&
      html.includes("nature around you.") &&
      html.includes(`href="${nativeBookingUrl}"`) &&
      html.includes('href="/start/#enquiry"')
  },
  {
    route: "/start/",
    test: (html) =>
      html.includes("lpStartPathways") &&
      html.includes("15-minute Discovery Call") &&
      html.includes('id="enquiry"')
  },
  {
    route: "/book/",
    test: (html) =>
      html.includes("15-minute Discovery Call · Secure Zoom") &&
      html.includes(nativeBookingUrl) &&
      html.includes("lpNativeBookingPanel") &&
      !html.includes("assets.calendly.com") &&
      !html.includes("calendly-inline-widget")
  },
  {
    route: "/therapy/",
    test: (html) =>
      html.replaceAll("&amp;", "&").includes("<title>Therapy in Lisbon & Online | Pathfinder Therapy</title>") &&
      html.includes('class="pfTherapyChoices"') && html.includes("Santo António") &&
      html.includes("Take the next step") &&
      html.includes("Choose a consultation time") &&
      !html.includes("Begin with a conversation") &&
      !html.includes('<aside class="lpBookingPanel"')
  },
  {
    route: "/fees/",
    test: (html) => html.includes("€95") && html.includes("€170") && !html.includes("may differ")
  },
  {
    route: "/about/",
    test: (html) =>
      html.replaceAll("&amp;", "&").includes("<title>Brent Kelly & Team | Pathfinder Therapy Lisbon</title>") &&
      html.includes("Meet Brent Kelly and the Pathfinder Therapy team") &&
      html.includes("Tim Felton") && html.includes("Sophie Gidley") &&
      !html.includes('<aside class="lpBookingPanel"')
  },
  {
    route: "/approach/",
    test: (html) => html.includes("for a reason.") && !html.includes("reason.Therapy")
  }
];

async function fetchHtml(route) {
  const response = await fetch(`${baseUrl}${route}`, {
    headers: { "Cache-Control": "no-cache", Pragma: "no-cache" }
  });
  if (!response.ok) {
    throw new Error(`${baseUrl}${route} returned ${response.status}`);
  }
  return response.text();
}

function auditLegacyLabels(html, route) {
  const hits = LEGACY_LABELS.filter((label) => html.includes(label));
  if (hits.length) {
    throw new Error(`Legacy labels on ${baseUrl}${route}: ${hits.join(", ")}`);
  }
}

async function verifyOnce() {
  for (const route of routes) {
    const html = await fetchHtml(route);
    const marker = `x-pathfinder-build-sha" content="${sha}"`;
    if (!html.includes(marker)) {
      throw new Error(`Missing build SHA marker on ${baseUrl}${route}`);
    }
    auditLegacyLabels(html, route);
    if (/at capacity|calls? (?:are |is )?paused|not accepting new discovery/i.test(html)) throw new Error(`Booking pause still visible on ${route}`);
  }

  for (const check of contentChecks) {
    const html = await fetchHtml(check.route);
    if (!check.test(html)) {
      throw new Error(`Content check failed on ${baseUrl}${check.route}`);
    }
  }
}

async function main() {
  for (let attempt = 1; attempt <= 8; attempt += 1) {
    try {
      console.log(`Verification attempt ${attempt}...`);
      await verifyOnce();
      console.log(`Production HTML verification passed for commit ${sha}`);
      return;
    } catch (error) {
      console.warn(error.message);
      if (attempt === 8) throw error;
      await new Promise((resolve) => setTimeout(resolve, 15000));
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
