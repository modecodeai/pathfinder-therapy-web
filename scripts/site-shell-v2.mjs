import {
  BOOKING_LABEL,
  BOOKING_PATH,
  CLIENT_LOGIN_LABEL,
  CLIENT_LOGIN_URL,
  ENQUIRY_LABEL,
  ENQUIRY_PATH
} from "./site-ux-layer.mjs";
import { guideRoute } from "./site-emdr-practitioner.mjs";
import { intensiveRoute, enquiry } from "./site-emdr-intensives.mjs";
import { applyContentFixes, applyContentFixesToPage, stripLegacyMarkup } from "./site-content-fixes.mjs";
import {
  DESIGN_TOKENS_CSS,
  FLOATING_CTA_SCRIPT,
  FONT_LINKS,
  buildFloatingCta
} from "./site-design-tokens.mjs";
import { buildContactVisualBody } from "./site-contact-visual.mjs";
import {
  LEGAL_ENTITY_CSS,
  TRADING_NAME_STATEMENT,
  buildNcpsAccreditationBlock,
  buildTradingNameBlock,
  injectLegalPageDisclosure
} from "./site-legal-entity.mjs";

export { BOOKING_LABEL, BOOKING_PATH, ENQUIRY_LABEL, ENQUIRY_PATH };

export const NAV_ITEMS = [
  { href: "/therapy/", label: "Therapy" },
  { href: "/about/", label: "About" },
  { href: "/approach/", label: "Approach" },
  { href: "/fees/", label: "Fees" },
  { href: "/contact/", label: "Contact" }
];

export const RESOURCES_LINKS = [
  { href: "/knowledge-library/", label: "Knowledge Library" },
  { href: "/ptsd-self-test/", label: "PTSD self-test" },
  { href: "/journal/", label: "Journal" },
  { href: "/research/", label: "Research" },
  { href: "/faq/", label: "FAQ" },
  { href: "/retreats/", label: "Retreats" }
];

export const SHELL_V2_CSS = `${FONT_LINKS}
${DESIGN_TOKENS_CSS}
${LEGAL_ENTITY_CSS}
<style id="pathfinder-shell-v2">
.lpShell { min-height: 100vh; background: var(--pf-forest-deep); color: var(--pf-linen); font-family: var(--pf-font-sans); font-size: 16px; overflow-x: clip; }
.lpHeader { position: sticky; top: 0; z-index: 40; background: rgba(8,16,15,.94); border-bottom: 1px solid rgba(246,242,234,.08); backdrop-filter: blur(10px); }
.lpHeaderInner { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px clamp(16px, 3vw, 32px); max-width: 1280px; margin: 0 auto; }
.lpBrand { display: inline-flex; align-items: center; gap: 10px; color: var(--pf-bronze); font-family: var(--pf-font-serif); letter-spacing: .08em; font-size: 13px; text-decoration: none; white-space: nowrap; }
.lpBrandMark { display: block; width: 44px; height: 44px; flex: 0 0 44px; border-radius: 50%; }
.lpBrandText { display: flex; flex-direction: column; gap: 3px; line-height: 1.1; }
.lpBrandText small { font-family: var(--pf-font-sans); font-size: 9px; letter-spacing: .17em; }
.pfFooterBrandMark { display: block; width: 72px; height: 72px; margin-bottom: 16px; border-radius: 50%; }
.lpTopNav { display: none; gap: 2px; align-items: center; }
.lpTopNav a { padding: 8px 12px; border-radius: 999px; font-size: 13px; font-weight: 500; color: rgba(246,242,234,.78); text-decoration: none; min-height: 44px; display: inline-flex; align-items: center; }
.lpTopNav a:hover { color: #d9b777; background: rgba(200,154,88,.08); }
.lpTopNav a[aria-current="page"] { color: #d9b777; background: rgba(200,154,88,.12); }
.lpMoreNav { position: relative; }
.lpMoreBtn { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 8px 12px; border: none; border-radius: 999px; background: transparent; color: rgba(246,242,234,.78); font-size: 13px; font-weight: 500; cursor: pointer; font-family: inherit; }
.lpMoreBtn:hover, .lpMoreNav.isOpen .lpMoreBtn { color: #d9b777; background: rgba(200,154,88,.08); }
.lpMoreMenu { display: none; position: absolute; top: calc(100% + 6px); right: 0; min-width: 200px; padding: 8px; border: 1px solid rgba(246,242,234,.1); border-radius: 12px; background: rgba(8,16,15,.98); box-shadow: 0 16px 48px rgba(0,0,0,.35); z-index: 60; }
.lpMoreNav.isOpen .lpMoreMenu { display: grid; gap: 2px; }
.lpMoreMenu a { display: flex; align-items: center; min-height: 44px; padding: 0 12px; border-radius: 8px; color: rgba(246,242,234,.86); text-decoration: none; font-size: 14px; white-space: nowrap; }
.lpMoreMenu a:hover { color: #d9b777; background: rgba(200,154,88,.1); }
.lpMoreMenu a[aria-current="page"] { color: #d9b777; background: rgba(200,154,88,.12); }
.lpHeaderActions { display: flex; align-items: center; gap: 8px; margin-left: auto; flex-shrink: 0; }
.lpHeaderPhone { display: none; color: rgba(246,242,234,.52); padding: 8px 10px; font-size: 12px; text-decoration: none; white-space: nowrap; }
.lpHeaderPhone:hover { color: rgba(246,242,234,.72); }
.lpHeaderLogin { display: none; align-items: center; min-height: 44px; padding: 0 10px; color: rgba(246,242,234,.7); font-size: 13px; font-weight: 500; text-decoration: none; white-space: nowrap; background: transparent; border: 0; }
.lpHeaderLogin:hover { color: #d9b777; text-decoration: underline; text-underline-offset: 3px; }
.lpHeaderCta { display: none; align-items: center; min-height: 44px; padding: 0 16px; border-radius: 999px; background: rgba(200,154,88,.18); border: 1px solid rgba(200,154,88,.75); color: #d9b777; font-size: 13px; font-weight: 600; text-decoration: none; white-space: nowrap; }
.lpHeaderCta:hover { background: rgba(200,154,88,.28); }
.lpMenuBtn { display: grid; place-items: center; width: 44px; height: 44px; border: 1px solid rgba(246,242,234,.14); border-radius: 999px; background: transparent; color: #d9b777; cursor: pointer; }
.lpMobileNav { display: none; flex-direction: column; gap: 4px; padding: 12px clamp(16px, 3vw, 32px) 20px; border-top: 1px solid rgba(246,242,234,.08); background: rgba(8,16,15,.98); max-height: calc(100vh - 72px); overflow-y: auto; }
.lpMobileNav.isOpen { display: flex; }
.lpMobileNav a { min-height: 44px; display: flex; align-items: center; padding: 0 12px; border-radius: 10px; color: rgba(246,242,234,.86); text-decoration: none; font-size: 16px; }
.lpMobileNav a[aria-current="page"] { color: #d9b777; background: rgba(200,154,88,.1); }
.lpMobileNavLogin { min-height: 44px; font-weight: 500; }
.lpMobileNavCta { margin-top: 8px; padding-top: 12px; border-top: 1px solid rgba(246,242,234,.08); }
.lpMobileNavCta a { justify-content: center; min-height: 48px; background: rgba(200,154,88,.18); border: 1px solid rgba(200,154,88,.75); color: #d9b777; font-weight: 600; }
.lpMobileNavMore { margin-top: 8px; padding-top: 12px; border-top: 1px solid rgba(246,242,234,.08); }
.lpMobileNavMore p { margin: 0 0 8px 12px; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: rgba(246,242,234,.48); }
body.lpMenuOpen { overflow: hidden; }
.lpMobileNav.isOpen { max-height: calc(100dvh - 76px); overflow-y: auto; overscroll-behavior: contain; }
.lpMain { padding: clamp(20px, 4vw, 40px) clamp(16px, 3vw, 40px) 80px; max-width: 1280px; margin: 0 auto; }
.lpMainInterior { max-width: none; padding: 0; }
.lpInteriorBody { width: 100%; }
.lpSiteFooter { margin-top: 48px; padding: 24px clamp(16px, 3vw, 40px) calc(24px + env(safe-area-inset-bottom)); border-top: 1px solid rgba(246,242,234,.08); background: rgba(8,16,15,.6); }
.lpSiteFooterInner { max-width: 1280px; margin: 0 auto; display: grid; gap: 20px; }
.lpSiteFooterTop { display: flex; flex-wrap: wrap; gap: 16px 24px; align-items: center; justify-content: space-between; }
.lpSiteFooterNav, .lpSiteFooterExplore { display: flex; flex-wrap: wrap; gap: 8px 16px; }
.lpSiteFooterNav a, .lpSiteFooterExplore a { font-size: 13px; color: rgba(246,242,234,.62); text-decoration: none; }
.lpSiteFooterNav a:hover, .lpSiteFooterExplore a:hover { color: #d9b777; }
.lpSiteFooterMeta { font-size: 12px; line-height: 1.7; color: rgba(246,242,234,.42); }
.lpStickyCta { position: fixed; left: 0; right: 0; bottom: 0; z-index: 50; display: block; padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); background: rgba(8,16,15,.94); border-top: 1px solid rgba(246,242,234,.1); backdrop-filter: blur(10px); }
.lpStickyCta a { display: flex; align-items: center; justify-content: center; min-height: 48px; border-radius: 999px; background: rgba(200,154,88,.18); border: 1px solid rgba(200,154,88,.75); color: #d9b777; font-weight: 600; text-decoration: none; font-size: 14px; }
.lpGrid { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(320px, .95fr); gap: clamp(24px, 4vw, 40px); align-items: start; }
.lpHero { display: grid; gap: 18px; }
.lpTitle { margin: 0; font-family: var(--pf-font-serif); font-size: clamp(2rem, 4.8vw, 3.2rem); line-height: 1.05; font-weight: 600; color: #f6f2ea; text-wrap: balance; }
.lpLead { margin: 0; font-family: var(--pf-font-sans); font-size: clamp(1.05rem, 2.2vw, 1.22rem); line-height: 1.65; color: rgba(246,242,234,.84); max-width: 38rem; }
.lpKicker { margin: 0; color: #d9b777; font-family: var(--pf-font-sans); font-size: 12px; letter-spacing: .18em; text-transform: uppercase; }
.lpPrimaryCta, .lpSecondaryCta { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 20px; border-radius: 999px; font-family: var(--pf-font-sans); font-size: 14px; font-weight: 600; text-decoration: none; letter-spacing: .04em; }
.lpPrimaryCta { background: rgba(200,154,88,.18); border: 1px solid rgba(200,154,88,.75); color: #d9b777; }
.lpSecondaryCta { border: 1px solid rgba(246,242,234,.18); color: rgba(246,242,234,.88); }
.lpTherapist { display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: 14px; align-items: center; padding: 16px; border: 1px solid rgba(246,242,234,.1); border-radius: 16px; background: rgba(8,16,15,.45); }
.lpTherapist img { width: 72px; height: 72px; border-radius: 50%; object-fit: cover; }
.lpTherapistName { margin: 0 0 4px; font-weight: 600; }
.lpTherapistRole { margin: 0; font-size: 14px; color: rgba(246,242,234,.72); line-height: 1.5; }
.lpTrustList { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
.lpTrustList li { padding: 8px 12px; border-radius: 999px; border: 1px solid rgba(200,154,88,.28); background: rgba(200,154,88,.08); font-size: 12px; letter-spacing: .04em; color: rgba(246,242,234,.84); }
.lpSteps { display: grid; gap: 12px; margin: 0; padding: 0; list-style: none; }
.lpSteps > li { display: grid; grid-template-columns: 28px minmax(0, 1fr); gap: 12px; align-items: start; font-size: 15px; line-height: 1.55; color: rgba(246,242,234,.78); list-style: none; padding-left: 0; margin-left: 0; }
.lpSteps > li::marker { content: none; }
.lpStepNum { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; border: 1px solid rgba(200,154,88,.45); color: #d9b777; font-size: 12px; font-weight: 700; }
.lpFormPanel { position: sticky; top: 88px; border: 1px solid rgba(246,242,234,.12); border-radius: 18px; padding: clamp(18px, 3vw, 24px); background: rgba(8,16,15,.72); box-shadow: 0 24px 80px rgba(0,0,0,.28); }
.lpFormIntro { margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: rgba(246,242,234,.76); }
.lpFormPanel .contactForm { margin-top: 0; max-width: none; }
.lpFormPanel .contactSubmit { width: 100%; min-height: 52px; font-size: 14px; }
.lpReassurance { margin: 14px 0 0; font-size: 13px; line-height: 1.6; color: rgba(246,242,234,.62); }
.siteShell, .siteSidebar, .siteRail, .mobileSidebar, .mobileSidebarPanel, .collapsibleRail { display: none !important; }
.lpShell .siteMain, .lpShell main.siteMain, .lpInteriorBody .siteMain { margin: 0 !important; margin-left: 0 !important; margin-right: 0 !important; height: auto !important; min-height: 0 !important; overflow: visible !important; width: 100% !important; }
.lpInteriorBody .interiorMain { background: transparent; }
a:focus-visible, button:focus-visible, summary:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible { outline: 2px solid #d9b777; outline-offset: 2px; }
@media (min-width: 901px) {
  .lpTopNav { display: flex; }
  .lpHeaderPhone, .lpHeaderLogin, .lpHeaderCta { display: inline-flex; align-items: center; }
  .lpMenuBtn { display: none; }
  .lpMobileNav { display: none !important; }
  .lpStickyCta { display: none; }
  body.lpBody { padding-bottom: 0; }
}
@media (min-width: 901px) and (max-width: 1200px) {
  .lpHeaderPhone { display: none !important; }
  .lpTopNav a, .lpMoreBtn { padding: 8px 8px; font-size: 12px; }
  .lpHeaderCta { font-size: 12px; padding: 0 12px; }
}
@media (max-width: 900px) {
  .lpGrid { grid-template-columns: 1fr; }
  .lpFormPanel { position: static; order: 2; }
  .lpHero { order: 1; }
  .lpHeaderPhone { display: none; }
  body.lpBody { padding-bottom: 84px; }
  .lpHeaderCta { display: none; }
  .lpHeroActions { flex-direction: column; align-items: stretch; }
  .lpHeroActions .lpPrimaryCta { width: 100%; }
}
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  * { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
}
.pfProfessionalReferrals { padding: clamp(32px, 5vw, 48px) var(--pf-space-inline); background: #f6f3eb; color: #263c35; scroll-margin-top: 100px; }
.pfProfessionalReferralsInner { max-width: 760px; margin: 0 auto; display: grid; gap: 16px; }
.pfProfessionalReferrals h2 { margin: 0; color: #183b33; font-size: clamp(1.6rem, 3vw, 2rem); line-height: 1.2; }
.pfProfessionalReferrals p { margin: 0; color: #40534b; line-height: 1.7; }
.pfProfessionalReferrals .pfKicker { color: #765321; }
.pfProfessionalReferrals a { color: #183b33; text-decoration: underline; text-underline-offset: 3px; }
.pfProfessionalReferrals a:focus-visible { outline: 3px solid #a36b22; outline-offset: 4px; }
.pfProfessionalReferrals .pfReferralEmail { display: inline-flex; align-items: center; min-height: 48px; justify-self: start; font-weight: 600; }
</style>`;

export const SHELL_V2_SCRIPT = `<script id="pathfinder-shell-v2">
document.addEventListener("DOMContentLoaded", function () {
  var menuBtn = document.querySelector(".lpMenuBtn");
  var mobileNav = document.querySelector(".lpMobileNav");
  var focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function setMenuOpen(open) {
    if (!menuBtn || !mobileNav) return;
    mobileNav.classList.toggle("isOpen", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("lpMenuOpen", open);
    if (open) {
      var first = mobileNav.querySelector(focusableSelector);
      if (first) first.focus({ preventScroll: true });
    } else {
      menuBtn.focus();
    }
  }

  function trapFocus(event) {
    if (!mobileNav || !mobileNav.classList.contains("isOpen")) return;
    var focusable = Array.prototype.slice.call(mobileNav.querySelectorAll(focusableSelector));
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.key === "Escape") {
      event.preventDefault();
      setMenuOpen(false);
      return;
    }
    if (event.key !== "Tab") return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  if (menuBtn && mobileNav) {
    menuBtn.addEventListener("click", function () {
      setMenuOpen(!mobileNav.classList.contains("isOpen"));
    });
    mobileNav.querySelectorAll("a[href]").forEach(function (link) {
      link.addEventListener("click", function () {
        setMenuOpen(false);
      });
    });
    document.addEventListener("keydown", trapFocus);
    document.addEventListener("click", function (event) {
      if (!mobileNav.classList.contains("isOpen")) return;
      if (event.target.closest(".lpHeader")) return;
      setMenuOpen(false);
    });
  }

  document.querySelectorAll("[data-resources-nav]").forEach(function (wrap) {
    var btn = wrap.querySelector(".lpMoreBtn");
    var menu = wrap.querySelector(".lpMoreMenu");
    if (!btn || !menu) return;
    var links = Array.prototype.slice.call(menu.querySelectorAll("a[href]"));

    function setOpen(open) {
      document.querySelectorAll("[data-resources-nav].isOpen").forEach(function (other) {
        if (other !== wrap) {
          other.classList.remove("isOpen");
          var otherBtn = other.querySelector(".lpMoreBtn");
          if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
        }
      });
      wrap.classList.toggle("isOpen", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    }

    btn.addEventListener("click", function (event) {
      event.stopPropagation();
      var open = !wrap.classList.contains("isOpen");
      setOpen(open);
      if (open && links[0]) links[0].focus();
    });
    btn.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setOpen(true);
        if (links[0]) links[0].focus();
      }
    });
    menu.addEventListener("keydown", function (event) {
      var idx = links.indexOf(document.activeElement);
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        btn.focus();
      } else if (event.key === "ArrowDown" && links.length) {
        event.preventDefault();
        links[(idx + 1 + links.length) % links.length].focus();
      } else if (event.key === "ArrowUp" && links.length) {
        event.preventDefault();
        links[(idx - 1 + links.length) % links.length].focus();
      }
    });
    menu.addEventListener("focusin", function () {
      setOpen(true);
    });
    document.addEventListener("click", function (event) {
      if (!wrap.classList.contains("isOpen")) return;
      if (event.target.closest("[data-resources-nav]")) return;
      setOpen(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && wrap.classList.contains("isOpen")) {
        setOpen(false);
        btn.focus();
      }
    });
  });

  document.querySelectorAll("[data-scroll-target]").forEach(function (button) {
    button.addEventListener("click", function (event) {
      var target = document.querySelector(button.getAttribute("data-scroll-target"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    });
  });
});
</script>`;

function unwrapInteriorBody(content) {
  const match = content.match(/^<div class="lpInteriorBody">\s*([\s\S]*)\s*<\/div>\s*$/);
  return match ? match[1].trim() : content;
}

export function extractPageParts(html) {
  const headEnd = html.indexOf("</head>") + 7;
  const head = html.slice(0, headEnd);
  const mainMatch = html.match(/<main[^>]*\bid="main-content"[^>]*>([\s\S]*?)<\/main>/);
  const mainInner = unwrapInteriorBody(mainMatch ? mainMatch[1].trim() : "");
  const tailMatch = html.match(/<script id="pathfinder-google-tag-loader"[\s\S]*$/);
  const tail = tailMatch ? tailMatch[0].replace("</body></html>", "") : "";

  const bodyStart = html.indexOf("<body");
  const mainTagMatch = html.match(/<main[^>]*\bid="main-content"[^>]*>/);
  const mainStart = mainTagMatch ? html.indexOf(mainTagMatch[0]) : -1;
  const bodySchemas = [];
  if (bodyStart >= 0 && mainStart > bodyStart) {
    const bodyOpenEnd = html.indexOf(">", bodyStart) + 1;
    const between = html.slice(bodyOpenEnd, mainStart);
    for (const script of between.match(/<script[\s\S]*?<\/script>/g) ?? []) {
      bodySchemas.push(script);
    }
  }

  return { head, mainInner, tail, bodySchemas };
}

function navLink(item, route) {
  const isCurrent =
    route === item.href || (item.href === "/therapy/" && route.startsWith("/therapy/"));
  const current = isCurrent ? ' aria-current="page"' : "";
  return `<a href="${item.href}"${current}>${item.label}</a>`;
}

function isResourcesRouteActive(route) {
  return RESOURCES_LINKS.some((item) => item.href === route);
}

function buildResourcesDropdown(route) {
  const links = RESOURCES_LINKS.map((item) => navLink(item, route)).join("");
  const active = isResourcesRouteActive(route) ? ' aria-current="page"' : "";
  return `<div class="lpMoreNav" data-resources-nav>
    <button class="lpMoreBtn" type="button" aria-expanded="false" aria-controls="lpResourcesMenu"${active}>Resources <span aria-hidden="true">▾</span></button>
    <div class="lpMoreMenu" id="lpResourcesMenu">${links}</div>
  </div>`;
}

function primaryInvitation(route) {
  return route.startsWith(intensiveRoute)
    ? { url: enquiry, label: "Ask a question" }
    : { url: BOOKING_PATH, label: BOOKING_LABEL };
}

export function buildHeader(route) {
  const invitation = primaryInvitation(route);
  const contactItem = NAV_ITEMS.find((item) => item.href === "/contact/");
  const mainItems = NAV_ITEMS.filter((item) => item.href !== "/contact/");
  const primary =
    mainItems.map((item) => navLink(item, route)).join("") +
    buildResourcesDropdown(route) +
    (contactItem ? navLink(contactItem, route) : "");
  const resourcesMobile = RESOURCES_LINKS.map((item) => navLink(item, route)).join("");

  return `<header class="lpHeader">
  <div class="lpHeaderInner">
    <a class="lpBrand" href="/" aria-label="Pathfinder Therapy home"><img class="lpBrandMark" src="/assets/images/pathfinder-path-icon.png" width="44" height="44" alt=""><span class="lpBrandText">PATHFINDER<small>THERAPY</small></span></a>
    <nav class="lpTopNav" aria-label="Main navigation">${primary}</nav>
    <div class="lpHeaderActions">
      <a class="lpHeaderPhone" href="tel:+351914775365" aria-label="Call Pathfinder Therapy">+351 914 775 365</a>
      <a class="lpHeaderLogin" href="${CLIENT_LOGIN_URL}">${CLIENT_LOGIN_LABEL}</a>
      <a class="lpHeaderCta" href="${invitation.url}">${invitation.label}</a>
      <button class="lpMenuBtn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="lpMobileNav">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M5 7h14M5 12h14M5 17h14" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"/></svg>
      </button>
    </div>
  </div>
  <nav class="lpMobileNav" id="lpMobileNav" aria-label="Mobile navigation">
    ${mainItems.map((item) => navLink(item, route)).join("")}
    <div class="lpMobileNavMore">
      <p>Resources</p>
      ${resourcesMobile}
    </div>
    ${contactItem ? navLink(contactItem, route) : ""}
    <a class="lpMobileNavPhone" href="tel:+351914775365">Call +351 914 775 365</a>
    <a class="lpMobileNavLogin" href="${CLIENT_LOGIN_URL}">${CLIENT_LOGIN_LABEL}</a>
    <div class="lpMobileNavCta">
      <a href="${invitation.url}">${invitation.label}</a>
    </div>
  </nav>
</header>`;
}

export function buildSiteFooter(route) {
  const invitation = primaryInvitation(route);
  const quickLinks = [
    { href: "/therapy/", label: "Therapy" },
    { href: "/therapy/individual/", label: "Individual therapy" },
    { href: "/therapy/couples/", label: "Couples therapy" },
    { href: "/emdr-therapy-lisbon/", label: "EMDR in Lisbon" },
    { href: intensiveRoute, label: "EMDR intensives · Launching soon" },
    { href: guideRoute, label: "EMDR practitioner guide" },
    { href: "/english-speaking-therapist-lisbon/", label: "English-speaking therapy" },
    { href: "/online-emdr-therapy-uk/", label: "Online EMDR · UK" },
    { href: "/therapy/online/", label: "Online therapy" },
    { href: "/nature-based-therapy-alcobaca/", label: "Alcobaça nature practice" },
    { href: "/about/", label: "About the team" },
    { href: "/approach/", label: "Approach" },
    { href: "/fees/", label: "Fees" },
    { href: "/contact/#professional-referrals", label: "Professional referrals" },
    ...RESOURCES_LINKS,
    { href: "/privacy/", label: "Privacy" },
    { href: "/terms/", label: "Terms" },
    { href: "/arbitration-centre/", label: "Consumer dispute resolution" },
    { href: "/crisis-support/", label: "Crisis support" },
    { href: CLIENT_LOGIN_URL, label: CLIENT_LOGIN_LABEL }
  ];
  const quickNav = quickLinks.map((item) => `<a href="${item.href}">${item.label}</a>`).join("");

  return `<footer class="pfFooter">
  <div class="pfFooterInner">
    <div class="pfFooterGrid">
      <div class="pfFooterBrand">
        <img class="pfFooterBrandMark" src="/assets/images/pathfinder-path-icon.png" width="72" height="72" loading="lazy" alt="">
        <div class="pfFooterLogo">Pathfinder<small>Therapy</small></div>
        <p>Trauma-informed psychotherapy with Brent Kelly in Lisbon and at our nature-based practice in Alcobaça, with online therapy support through Pathfinder where appropriate.</p>
        ${buildTradingNameBlock()}
        <p style="margin-top:12px"><a href="https://www.instagram.com/pathfinder.therapy/" rel="noopener noreferrer" target="_blank">Instagram<span class="visually-hidden"> (opens in a new tab)</span></a></p>
      </div>
      <div class="pfFooterCol pfFooterStandards">
        <h2>Standards and Recognition</h2>
        ${buildNcpsAccreditationBlock()}
        <p class="pfFooterColNavNote"><a href="/privacy/#hipaa-compliance">HIPAA compliant</a></p>
        <p class="pfFooterColNavNote">Also: EATA registered practice · ITAA membership · clinical supervision · professional indemnity insurance</p>
        <p class="pfFooterColNavNote"><a href="https://www.emdria.org/" style="color:inherit;text-decoration:underline;text-underline-offset:3px">Brent Kelly — Member of EMDRIA</a></p>
      </div>
      <div class="pfFooterCol">
        <h2>Quick Links</h2>
        <nav aria-label="Footer quick links">${quickNav}</nav>
      </div>
      <div class="pfFooterCol pfFooterContact">
        <h2>Contact</h2>
        <p><a href="tel:+351914775365">+351 914 775 365</a></p>
        <p><a href="mailto:hi@pathfindertherapy.com">hi@pathfindertherapy.com</a></p>
        <p>R. Rodrigues Sampaio 76 1º Andar<br>1150-281 Lisboa, Portugal</p>
        <p><a href="https://www.google.com/maps/dir//Pathfinder+Therapy,+R.+Rodrigues+Sampaio+76+1st+floor,+1150-281+Lisboa" target="_blank" rel="noopener noreferrer">Get directions →<span class="visually-hidden"> (opens in a new tab)</span></a></p>
        <p><a href="/nature-based-therapy-alcobaca/">Alcobaça nature-based practice</a><br>Around 10 minutes from the centre<br>Sessions by arrangement</p>
      </div>
    </div>
    <div class="pfFooterBottom">
      <p>© ${new Date().getFullYear()} Pathfinder Therapy · ${TRADING_NAME_STATEMENT} · Brent Kelly, Lisboa · <a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a> · <a href="/crisis-support/">Crisis support</a> · <a href="#" data-cookie-manage>Manage cookies</a> · Non-urgent enquiries only</p>
      <a class="pfFooterCta" href="${invitation.url}" aria-label="${invitation.label}${route.startsWith(intensiveRoute) ? "" : " — opens booking page"}">${invitation.label}</a>
    </div>
  </div>
</footer>`;
}

export function buildStickyBar(href = BOOKING_PATH, label = BOOKING_LABEL) {
  return `<div class="lpStickyCta" role="region" aria-label="Book consultation">
  <a href="${href}"${href.startsWith("#") ? ` data-scroll-target="${href}"` : ""}>${label}</a>
</div>`;
}

export function wrapInShellV2({ head, route, mainInner, tail, bodySchemas = [], interior = true }) {
  const mainClass = interior ? "lpMain lpMainInterior" : "lpMain";
  const schemas = bodySchemas.join("\n");
  const showFloat =
    route !== "/start/" &&
    route !== "/thank-you/" &&
    route !== "/book/" &&
    route !== "/book-confirmed/";
  const floatMarkup = showFloat && !route.startsWith(intensiveRoute) ? buildFloatingCta(BOOKING_PATH, BOOKING_LABEL) : "";
  const floatScript = showFloat && !route.startsWith(intensiveRoute) ? FLOATING_CTA_SCRIPT : "";
  const stickyMarkup = showFloat ? "" : buildStickyBar();

  return `${head.replace(/<\/head>\s*$/i, "")}${SHELL_V2_CSS}
</head><body class="lpShell lpBody">
<a class="skipLink" href="#main-content">Skip to main content</a>
${schemas}
${buildHeader(route)}
<main class="${mainClass}" id="main-content" tabindex="-1">
<div class="lpInteriorBody">
${mainInner}
</div>
</main>
${buildSiteFooter(route)}
${stickyMarkup}
${floatMarkup}
${tail}
${SHELL_V2_SCRIPT}
${floatScript}
</body></html>`;
}

export function applyShellV2(html, route) {
  if (route === "/start/" || route === "/thank-you/" || route === "/book/" || route === "/book-confirmed/") {
    return html;
  }

  const parts = extractPageParts(html);
  let mainInner = stripLegacyMarkup(applyContentFixes(parts.mainInner, route));
  mainInner = injectLegalPageDisclosure(mainInner, route);
  let next = wrapInShellV2({ ...parts, mainInner: mainInner, route });
  next = next.replaceAll("Book a consultation", BOOKING_LABEL);
  next = next.replaceAll("Book initial Zoom call", BOOKING_LABEL);
  next = next.replaceAll("Book Zoom call", BOOKING_LABEL);
  next = next.replaceAll("Book an initial Zoom call", BOOKING_LABEL);
  next = next.replaceAll("Send a brief enquiry", ENQUIRY_LABEL);
  next = next.replaceAll("Make an enquiry", ENQUIRY_LABEL);
  next = next.replaceAll('href="/contact/#contact-form"', `href="${ENQUIRY_PATH}"`);
  return applyContentFixesToPage(next, route);
}

export function buildContactPageBody(formHtml) {
  const professionalReferrals = `<section class="pfProfessionalReferrals" id="professional-referrals" aria-labelledby="professional-referrals-title">
  <div class="pfProfessionalReferralsInner">
    <p class="pfKicker">For therapists, clinics and other professionals</p>
    <h2 id="professional-referrals-title">Professional referrals and collaboration</h2>
    <p>You can contact Pathfinder about a potential referral or collaborative work in Lisbon, Alcobaça or online. Please enquire about suitability, availability and possible next steps before proposing a start date to a client.</p>
    <p>For an initial enquiry, tell us about your organisation, the type of support you are exploring and the location or format. Please do not include client names, identifying details or clinical records.</p>
    <p>Before any client information is shared, we will agree the purpose of the referral, the client’s consent and a suitable secure method. An enquiry does not confirm acceptance into therapy or a start date.</p>
    <a class="pfReferralEmail" href="mailto:hi@pathfindertherapy.com?subject=Professional%20referral%20enquiry">Email a professional enquiry</a>
    <p>For your own therapy enquiry, use the availability options below. Both routes are for non-urgent contact.</p>
  </div>
</section>`;
  const body = buildContactVisualBody(formHtml)
    .replace("You can arrange an initial consultation directly or send an enquiry first — whichever feels easier. Both routes are confidential and non-urgent.", "You can enquire about availability and next steps, or discuss suitability in an initial consultation. An enquiry or consultation does not guarantee a therapy place or start date. Both routes are confidential and non-urgent.")
    .replace(`>${ENQUIRY_LABEL}</a>`, ">Enquire about availability and next steps</a>")
    .replace('  <section class="pfContactFormSection" id="consultation-form"', `${professionalReferrals}\n  <section class="pfContactFormSection" id="consultation-form"`);
  return injectLegalPageDisclosure(body, "/contact/");
}
