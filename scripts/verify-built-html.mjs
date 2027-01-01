#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const OUT_DIR = process.env.PATHFINDER_OUT_DIR || path.join(process.cwd(), "out");
const NATIVE_BOOKING_URL = "https://booking.pathfindertherapy.com/book";

const ROUTES = [
  "/",
  "/therapy/",
  "/therapy/individual/",
  "/therapy/couples/",
  "/therapy/emdr/",
  "/emdr-intensives/",
  "/emdr-intensives/practitioner-guide/",
  "/therapy/online/",
  "/start/",
  "/book/",
  "/fees/",
  "/about/",
  "/approach/",
  "/faq/",
  "/contact/"
];

const LEGACY_LABELS = [
  "Book Zoom call",
  "Book an initial Zoom call",
  "Book initial Zoom call",
  "Book a consultation",
  "Make an enquiry",
  "Send a brief enquiry",
  "Begin with a conversation",
  "Choose the route that suits you",
  "Ready to begin?"
];

function routeToFile(route) {
  if (route === "/") return "index.html";
  return `${route.replace(/^\//, "").replace(/\/$/, "")}/index.html`;
}

function readRouteHtml(route) {
  const file = path.join(OUT_DIR, routeToFile(route));
  if (!fs.existsSync(file)) {
    throw new Error(`Missing built file for ${route}: ${file}`);
  }
  return fs.readFileSync(file, "utf8");
}

function collectHtmlFiles(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectHtmlFiles(full, files);
    else if (entry.name.endsWith(".html")) files.push(full);
  }
  return files;
}

const LEGACY_MARKERS = [
  "More ▾",
  "Every path is different.But",
  "Make an enquiry",
  "Book a session",
  "Send a brief secure enquiry"
];

const AUDIT_ROUTES = [
  "/about/",
  "/approach/",
  "/fees/",
  "/faq/",
  "/contact/",
  "/therapy/",
  "/psychotherapy-lisbon/",
  "/trauma-therapy-lisbon/",
  "/emdr-therapy-lisbon/",
  "/english-speaking-therapist-lisbon/",
  "/knowledge-library/",
  "/journal/",
  "/retreats/"
];

function auditLegacyMarkers() {
  const files = collectHtmlFiles(OUT_DIR);
  const issues = [];

  for (const file of files) {
    const rel = path.relative(OUT_DIR, file);
    const html = fs.readFileSync(file, "utf8");

    for (const marker of LEGACY_MARKERS) {
      if (html.includes(marker)) {
        issues.push(`${rel}: legacy marker "${marker}"`);
      }
    }

    if (/<p class="sectionKicker">Begin<\/p>/.test(html)) {
      issues.push(`${rel}: legacy Begin section kicker`);
    }

    if (/<ol class="lpSteps"/.test(html)) {
      issues.push(`${rel}: ol.lpSteps combines ordered-list numbering with manual step numbers`);
    }

    // The compact nature feature hides its optional line break, so the
    // source must keep whitespace independently of the line-break element.
    if (/Therapy, with(?:<br\s*\/?>)?nature around you\./i.test(html)) {
      issues.push(`${rel}: nature feature heading has a missing space`);
    }

    if (/enquiry first \./.test(html)) {
      issues.push(`${rel}: enquiry note has space before full stop`);
    }

    const duplicateKicker = html.match(
      /<p class="sectionKicker">([^<]+)<\/p>[\s\S]{0,800}?<h2 class="aboutSectionTitle"[^>]*>\1<\/h2>/i
    );
    if (duplicateKicker) {
      issues.push(`${rel}: duplicated eyebrow and H2 "${duplicateKicker[1]}"`);
    }
  }

  return issues;
}

function auditPriorityRoutes() {
  const issues = [];

  for (const route of AUDIT_ROUTES) {
    const file = path.join(OUT_DIR, routeToFile(route));
    if (!fs.existsSync(file)) {
      issues.push(`Missing audit route: ${route}`);
      continue;
    }

    const html = fs.readFileSync(file, "utf8");
    const rel = routeToFile(route);

    if (["/about/", "/approach/", "/therapy/"].includes(route)) {
      const endCtaCount = (html.match(/class="lpEndCta"/g) ?? []).length;
      if (endCtaCount !== 1) {
        issues.push(`${rel}: expected 1 closing CTA, found ${endCtaCount}`);
      }
    }

    if (route === "/about/") {
      const hero = html.match(/<section class="pfAboutHero"[\s\S]*?<\/section>/)?.[0] ?? "";
      if (!hero.includes("Meet Brent Kelly and the Pathfinder Therapy team") ||
          !hero.includes("Tim Felton") || !hero.includes("Sophie Gidley")) {
        issues.push(`${rel}: about team hero not updated`);
      }
      for (const href of ["/therapy/individual/", "/emdr-therapy-lisbon/", "/online-emdr-therapy-uk/", "/therapy/couples/"]) {
        if (!hero.includes(`href="${href}"`)) issues.push(`${rel}: missing team link to ${href}`);
      }
      if (html.includes('class="lpBookingPanel"')) {
        issues.push(`${rel}: about page still has booking sidebar`);
      }
    }

    if (route === "/approach/") {
      if (html.includes('class="approachFinalCta"')) {
        issues.push(`${rel}: approach page still has legacy final CTA section`);
      }
      if (html.includes('class="lpBookingPanel"')) {
        issues.push(`${rel}: approach page still has booking sidebar`);
      }
    }

    if (route === "/therapy/") {
      const intro = html.split('id="therapy-immersive"')[0];
      const choices = intro.match(/<nav class="pfTherapyChoices"[\s\S]*?<\/nav>/)?.[0] ?? "";
      for (const service of ["individual", "emdr", "online", "couples"]) {
        if (!choices.includes(`href="/therapy/${service}/"`)) {
          issues.push(`${rel}: missing ${service} link before pilot`);
        }
      }
      if (!html.includes("Santo António") || !html.includes("Avenida da Liberdade") || html.includes("Picoas")) {
        issues.push(`${rel}: incorrect Lisbon clinic directions`);
      }
      if (!html.includes("Choose a consultation time")) {
        issues.push(`${rel}: therapy page missing booking-first process copy`);
      }
      if (!html.includes('<ul class="lpSteps"')) {
        issues.push(`${rel}: therapy process steps should use ul.lpSteps`);
      }
    }

    if (route.startsWith("/knowledge-library/") && route !== "/knowledge-library/") {
      if (html.includes('class="lpEndCta"')) {
        issues.push(`${rel}: knowledge article should not include lpEndCta when booking panel is present`);
      }
      if (!html.includes('class="lpBookingPanel"')) {
        issues.push(`${rel}: knowledge article missing booking panel`);
      }
      if (html.includes('class="approachFinalCta"')) {
        issues.push(`${rel}: knowledge article still has legacy approachFinalCta`);
      }
    }
  }

  return issues;
}

function auditCtas() {
  const files = collectHtmlFiles(OUT_DIR);
  const issues = [];

  for (const file of files) {
    const rel = path.relative(OUT_DIR, file);
    const html = fs.readFileSync(file, "utf8");
    const onStart = rel === "start/index.html";

    for (const label of LEGACY_LABELS) {
      if (html.includes(label)) {
        issues.push(`${rel}: legacy label "${label}"`);
      }
    }

    const primaryPattern =
      /<a\b(?=[^>]*\bclass="[^"]*\blpPrimaryCta\b)(?=[^>]*\bhref="([^"]+)")[^>]*>\s*Arrange an initial consultation|<a\b(?=[^>]*\bhref="([^"]+)")(?=[^>]*\bclass="[^"]*\blpPrimaryCta\b)[^>]*>\s*Arrange an initial consultation/gi;
    for (const match of html.matchAll(primaryPattern)) {
      const href = match[1] || match[2];
      const expectedBookingUrl = rel === "therapy/couples/index.html"
        ? `${NATIVE_BOOKING_URL}?intent=couples`
        : NATIVE_BOOKING_URL;
      if (href !== expectedBookingUrl) {
        issues.push(`${rel}: primary CTA href "${href}"`);
      }
    }

    const secondaryPattern =
      /<a\b(?=[^>]*\bclass="[^"]*\blpSecondaryCta\b)(?=[^>]*\bhref="([^"]+)")[^>]*>\s*Send an enquiry|<a\b(?=[^>]*\bhref="([^"]+)")(?=[^>]*\bclass="[^"]*\blpSecondaryCta\b)[^>]*>\s*Send an enquiry/gi;
    for (const match of html.matchAll(secondaryPattern)) {
      const href = match[1] || match[2];
      if (onStart) {
        if (href !== "#enquiry" && href !== "/start/#enquiry") {
          issues.push(`${rel}: secondary CTA href "${href}"`);
        }
      } else if (href !== "/start/#enquiry") {
        issues.push(`${rel}: secondary CTA href "${href}"`);
      }
    }

    if (rel !== "therapy/index.html" && html.includes('class="lpTertiaryLink"')) {
      issues.push(`${rel}: tertiary link block outside therapy page`);
    }
    if (rel === "therapy/index.html") {
      const whatsappAsButton = /<a\b[^>]*class="[^"]*\blp(?:Primary|Secondary)Cta\b[^"]*"[^>]*href="https:\/\/wa\.me/gi.test(html);
      if (whatsappAsButton) {
        issues.push(`${rel}: WhatsApp styled as primary/secondary button`);
      }
    }
  }

  return issues;
}

function auditMembershipBadges() {
  const issues = [];
  const homepage = readRouteHtml("/");
  if (!homepage.includes("itaa-member-badge.svg")) {
    issues.push("Homepage missing ITAA member badge image");
  }
  if (!homepage.includes("lpItaaBadge")) {
    issues.push("Homepage missing ITAA badge markup");
  }
  if (!homepage.includes("ITAA member")) {
    issues.push("Homepage missing ITAA membership copy");
  }
  if (!homepage.includes("registered with EATA and a member of ITAA")) {
    issues.push("Homepage missing combined EATA/ITAA membership note");
  }

  const about = readRouteHtml("/about/");
  if (!about.includes("ITAA member")) {
    issues.push("/about/ missing ITAA membership copy");
  }

  return issues;
}

function auditClientLogin() {
  const LOGIN = "https://my.pathfindertherapy.org.uk/my/login";
  const issues = [];
  const files = collectHtmlFiles(OUT_DIR);

  for (const file of files) {
    const rel = path.relative(OUT_DIR, file);
    const html = fs.readFileSync(file, "utf8");
    const hasShell = html.includes('class="lpHeader"');
    if (!hasShell) continue;

    const loginHrefs = [...html.matchAll(/href="([^"]*my\.pathfindertherapy[^"]*)"/g)].map((m) => m[1]);
    if (!loginHrefs.length) {
      issues.push(`${rel}: shell page missing Client Login href`);
      continue;
    }
    for (const href of loginHrefs) {
      if (href !== LOGIN) issues.push(`${rel}: Client Login href "${href}"`);
      if (href.includes("?") || href.includes("token") || href.includes("alpha.pathfindertherapy.com")) {
        issues.push(`${rel}: Client Login URL must be the exact My Pathfinder login with no tokens`);
      }
    }
    if (/class="[^"]*lpHeaderCta[^"]*"[^>]*>\s*Client Login/.test(html)) {
      issues.push(`${rel}: Client Login must not use the booking CTA style`);
    }
    if (!html.includes("class=\"lpHeaderLogin\"")) {
      issues.push(`${rel}: missing desktop Client Login link`);
    }
    if (!html.includes("class=\"lpMobileNavLogin\"")) {
      issues.push(`${rel}: missing mobile Client Login link`);
    }
    if (/<form[^>]*action="https:\/\/my\.pathfindertherapy/.test(html)) {
      issues.push(`${rel}: must not collect My Pathfinder credentials`);
    }
    if (/type="password"/.test(html) && html.includes(LOGIN)) {
      issues.push(`${rel}: must not embed a password field with the login destination`);
    }
  }

  return issues;
}

function main() {
  const errors = [];
  const searchTitles = {
    "/": "Pathfinder Therapy Lisbon | English-Speaking Therapy & EMDR",
    "/about/": "Brent Kelly & Team | Pathfinder Therapy Lisbon",
    "/therapy/": "Therapy in Lisbon & Online | Pathfinder Therapy"
  };

  for (const route of ROUTES) {
    const html = readRouteHtml(route);
    if (searchTitles[route]) {
      const title = searchTitles[route];
      const head = html.split("</head>")[0].replaceAll("&amp;", "&");
      const description = head.match(/<meta name="description" content="([^"]+)"/)?.[1];
      if (!head.includes(`<title>${title}</title>`) ||
          !head.includes(`property="og:title" content="${title}"`) ||
          !head.includes(`name="twitter:title" content="${title}"`)) {
        errors.push(`${route} search and social titles should match the approved title`);
      }
      if (!description || !head.includes(`property="og:description" content="${description}"`) ||
          !head.includes(`name="twitter:description" content="${description}"`)) {
        errors.push(`${route} missing or mismatched search and social descriptions`);
      }
    }
    if (/at capacity|calls? (?:are |is )?paused|not accepting new discovery/i.test(html)) errors.push(`${route} still advertises a booking pause`);
    if (/€75|€120|EUR ?75|first session free|30-minute Discovery Call|free[^<.]{0,30}(?:call|consultation)/i.test(html)) errors.push(`${route} contains superseded fee or discovery copy`);

    if (route === "/") {
      const order = [
        'id="home-title"', 'id="home-about"', 'id="home-who"',
        'id="home-services"', 'id="home-approach"', 'id="home-next"',
        'id="home-lisbon"', 'id="home-reassurance"', "Independent feedback",
        'id="home-immersive"', 'id="home-final-cta"'
      ];
      if (!html.includes("Immersive EMDR Therapy")) {
        errors.push("Homepage missing Immersive EMDR Therapy announcement");
      }
      if (!html.includes("Pilot service launching soon")) {
        errors.push("Homepage missing immersive pilot badge");
      }
      let last = -1;
      for (const marker of order) {
        const idx = html.indexOf(marker);
        if (idx === -1) errors.push(`Homepage missing marker: ${marker}`);
        else if (idx < last) errors.push(`Homepage section order wrong near: ${marker}`);
        last = idx;
      }
      if (html.includes('id="home-faq"')) errors.push("Homepage FAQ section still present");
    }
    if (route === "/book/") {
      if (!html.includes("15-minute Discovery Call · Secure Zoom")) {
        errors.push("/book/ missing 15-minute Discovery Call details");
      }
      if (!html.includes(NATIVE_BOOKING_URL)) {
        errors.push("/book/ missing secure booking route");
      }
      if (!html.includes("lpNativeBookingPanel") || !html.includes(`href="${NATIVE_BOOKING_URL}"`)) {
        errors.push("/book/ missing active Discovery Call booking panel");
      }
      if (html.includes("assets.calendly.com") || html.includes("calendly-inline-widget")) {
        errors.push("/book/ still loads Calendly");
      }
    }
    if (route === "/therapy/") {
      if (!html.includes("Take the next step")) errors.push("/therapy/ missing final CTA");
      if (!html.includes("Choose a consultation time")) errors.push("/therapy/ missing booking-first process");
      if (!html.includes('id="therapy-immersive"')) errors.push("/therapy/ missing Immersive EMDR section");
      if (html.includes('<aside class="lpBookingPanel"')) errors.push("/therapy/ still has sidebar booking panel");
      if (html.includes("Begin with a conversation")) errors.push("/therapy/ has duplicate CTA");
    }
    if (route === "/start/") {
      if (!html.includes("lpStartPathways")) errors.push("/start/ missing pathway cards");
      if (!html.includes('id="enquiry"')) errors.push("/start/ missing enquiry panel");
      if (!html.includes("pathfinder-start-enquiry")) errors.push("/start/ missing enquiry script");
    }
    if (route.startsWith("/therapy/") && route !== "/therapy/") {
      if (!html.includes("This may help with")) errors.push(`${route} missing help panel`);
      if (route === "/therapy/individual/") {
        if (!html.includes("regular, confidential space")) {
          errors.push(`${route} missing approved individual therapy wording`);
        }
        if (html.includes("confidential hour")) {
          errors.push(`${route} uses outdated session length wording`);
        }
      }
      if (html.includes("Book a session") || html.includes("Book now")) {
        errors.push(`${route} has disallowed booking label`);
      }
      if (!html.includes("Explore more")) errors.push(`${route} missing related services section`);
      if (!html.includes("pfServiceHero")) errors.push(`${route} missing image-led hero`);
      if (!html.includes("pfPanelCta")) errors.push(`${route} missing subdued panel CTA`);
    }
    if (route === "/contact/") {
      if (!html.includes("pfContactDetails")) errors.push("/contact/ missing refined contact hierarchy");
      if (!html.includes("Already a Client?")) errors.push("/contact/ missing Client Login contextual copy");
      if (!html.includes("https://my.pathfindertherapy.org.uk/my/login")) {
        errors.push("/contact/ missing My Pathfinder login URL");
      }
    }
    if (route === "/") {
      if (html.includes("lpFeedbackQuote")) errors.push("Homepage still uses unverified quoted feedback");
    }
  }

  const intensive = readRouteHtml("/emdr-intensives/");
  const guideRoute = "/emdr-intensives/practitioner-guide/";
  const pdfRoute = "/downloads/five-day-veteran-emdr-intensive-programme.pdf";
  const guide = readRouteHtml(guideRoute);
  for (const html of [intensive, guide]) {
    if (!html.includes('href="' + pdfRoute + '" download') || !html.includes('"encodingFormat":"application/pdf"')) {
      errors.push("Missing direct, documented veteran PDF download");
    }
  }
  if (!fs.readFileSync(path.join(OUT_DIR,pdfRoute)).equals(fs.readFileSync(path.join('public',pdfRoute)))) errors.push("Wrong veteran PDF");
  if (!guide.includes('id="planning-prompts"') || !guide.includes('"@type":"LearningResource"') || !intensive.includes('href="' + guideRoute + '"')) errors.push("Missing practitioner guide");
  if (/Day [1-5] · (?:Saturday|Sunday)/.test(intensive)) errors.push("Unexpected weekend appointment");
  for (const text of ["EMDR intensive therapy", "Launching soon", "seven calendar days", "Day 1 ·", "Day 2 ·",
                       'id="five-day"', 'href="#five-day"', "Day 3 ·", "Day 4 ·", "Day 5 ·", "Two rest days",
                       'id="timetable"', 'href="#timetable"', 'Day 1 · Thursday', 'Day 2 · Friday', 'Day 3 · Monday', 'Day 4 · Tuesday', 'Day 5 · Wednesday',
                       '09:30–16:00', '10:00–15:30', 'Morning break · 15 minutes', 'Lunch · 1 hour', 'Afternoon break · 15 minutes',
                       "€2,850", "€3,040", "€2,280", "€2,470", "£1,600", "£1,760",
                       "feeder memories", "Three consecutive days", "One to two weeks later",
                       "€1,330", "€1,102", "£800", "€1,900", "€1,558", "£1,120",
                       "€570", "€456", "£320", "€760", "€646", "£480", 'id="weekly"', 'id="fees"',
                       'href="https://booking.pathfindertherapy.com/book/enquiry"']) {
    if (!intensive.includes(text)) errors.push("Missing intensive programme detail " + text);
  }
  for (const time of ['09:30–10:45', '10:45–11:00', '11:00–12:15', '13:15–14:30', '14:30–14:45', '14:45–16:00',
                       '10:00–11:00', '11:00–11:15', '11:15–12:15', '13:15–14:15', '14:15–14:30', '14:30–15:30', '12:15–13:15']) {
    const expected = time === '12:15–13:15' ? 10 : 5;
    if (intensive.split(time).length - 1 !== expected) errors.push("Missing or repeated timetable slot " + time);
  }
  if (intensive.includes('href="' + NATIVE_BOOKING_URL + '"') || intensive.includes('"@type":"Offer"')) {
    errors.push("Pre-launch intensive should accept enquiries only");
  }
  for (const source of ["/", "/therapy/", "/therapy/emdr/", "/emdr-therapy-lisbon/", "/fees/",
      "/trauma-therapy-lisbon/", "/online-emdr-therapy-uk/", "/knowledge-library/how-does-emdr-work/",
      "/knowledge-library/what-is-trauma-therapy/", "/knowledge-library/can-therapy-help-anxiety/",
      "/knowledge-library/veterans-and-trauma/"]) {
    const main = readRouteHtml(source).match(/<main\b[\s\S]*?<\/main>/)?.[0] || "";
    if (!main.includes('href="/emdr-intensives/') || !/launching soon/i.test(main)) {
      errors.push(source + " needs an in-page link and launch notice");
    }
  }
  errors.push(...auditCtas());
  errors.push(...auditLegacyMarkers());
  errors.push(...auditPriorityRoutes());
  errors.push(...auditMembershipBadges());
  errors.push(...auditClientLogin());

  if (errors.length) {
    console.error("Built HTML verification failed:");
    for (const error of errors) console.error(`- ${error}`);
    process.exit(1);
  }

  console.log(`Built HTML verification passed (${ROUTES.length} routes, CTA audit across site)`);
}

main();
