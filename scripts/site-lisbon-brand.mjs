import { readFile, writeFile, readdir, cp } from 'node:fs/promises';
import path from 'node:path';

// The current CIC/Studio visual identity, applied only to the Lisbon output.
// Keep the site's existing content, route structures, forms, privacy and schema.
const mark = '/assets/images/pathfinder-studio-mark.svg';
const palette = {
  '0a0f0d':'040c18','0f1816':'081729','141f1c':'102338','08100f':'030c1a','111a18':'081729',
  'f6f2ea':'f4f9fa','f4efe6':'edf5fa','ebe4d8':'dfeaf3','f6f3eb':'edf5fa','f7f4ed':'edf5fa',
  '3d3a36':'152e47','5c574f':'405b70','c89a58':'68d8ff','d9b777':'a1e8ff','d4a373':'79baff',
  '1a1814':'152e47','183b33':'081729','263c35':'152e47','40534b':'405b70','765321':'255577',
  'a36b22':'256c98','173f38':'081729','59625b':'405b70','183c31':'0d2841','dcded3':'b9cddd',
  '28584e':'205476','d8dccc':'cfdeed','faf9f4':'f4f9fa','e8eddf':'dfeaf3','5d6d5c':'405b70',
  '916638':'256c98','c5cec1':'a9bdd1','fff9ef':'f4f9fa','d7b779':'8bdcff','e9e4d8':'e3edf6',
  '203b33':'0d2841','c6cfc6':'a9bdd1','2d5145':'205476','e9ece2':'dfeaf3','64846b':'397899',
  'eeeee5':'e8f1f8','e3e9da':'dfeaf3','906437':'256c98','596a56':'405b70','73512d':'255577',
  '27342d':'152e47','12241e':'081729','d8b779':'a1e8ff','e6e7df':'e3edf6','13251e':'102338',
  'e5cda0':'a9ddff','10201b':'081729','bba36d':'68d8ff','e0c48e':'a1e8ff','d3dace':'cfdeed',
  'd6d8ca':'cfdeed','435344':'405b70','d8dbcf':'cfdeed','fffdf7':'f4f9fa','79643c':'255577',
  '8b754a':'256c98','64705f':'405b70','b79959':'397899','edf0e5':'e3edf6','162a22':'0d2841',
  'e6cb91':'a1e8ff','ced6c9':'b9cddd','af8842':'256c98','78968c':'79baff','354b42':'405b70',
  'd1d9ca':'cfdeed','e5ecdf':'e3edf6','f0e7dc':'e3edf6','80927e':'7396b1','f6f4ed':'f4f9fa',
  'c8d6bd':'a9bdd1','d3ded5':'cfdeed','708269':'397899','cdd5c3':'b9cddd','91a28b':'7396b1'
};
const rgb = Object.fromEntries(Object.entries(palette).map(([a,b])=>[a.match(/../g).map(x=>parseInt(x,16)).join(','),b.match(/../g).map(x=>parseInt(x,16)).join(',')]));
function recolor(css) {
  // Replace the former olive and brass tokens, retaining alpha and semantic colours.
  return css.replace(/#([\da-fA-F]{6})([\da-fA-F]{2})?\b/g,(m,c,alpha='')=>palette[c.toLowerCase()] ? '#'+palette[c.toLowerCase()]+alpha : m)
    .replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?=\s*[,\)])/g,(m,...a)=>{const val=rgb[a.slice(0,3).join(',')];return val ? m.slice(0,m.indexOf('(')+1)+val : m})
    .replace(/"Cormorant Garamond"|"DM Sans"|"DM Sans Variable"|'Cormorant Garamond'|'DM Sans'/g,'Inter');
}
const BRAND_CSS = `
/* Pathfinder Lisbon — Studio identity, Portugal practice content */
:root {
  --studio-bg:#040c18;--studio-deep:#030a15;--studio-panel:#081729;--studio-raised:#102338;
  --studio-white:#f4f9fa;--studio-muted:#a9bdd1;--studio-copy:#cfdeed;--studio-accent:#68d8ff;
  --studio-ink:#031c30;--studio-line:#263f59;--studio-ice:#edf5fa;
  --studio-primary:linear-gradient(110deg,#83e4ff,#47bef4);
  --studio-stripe:linear-gradient(90deg,#03035f 8%,#142fbc 29%,#c90000 42%,#c90000 48%,#00bbee 64%,#00bbee11 97%);
  --pf-font-serif:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
  --pf-font-sans:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
  --pf-forest-deep:var(--studio-bg);--pf-forest:var(--studio-panel);--pf-forest-elevated:var(--studio-raised);
  --pf-parchment:var(--studio-ice);--pf-parchment-muted:#dfeaf3;--pf-stone:#152e47;--pf-stone-muted:#405b70;
  --pf-linen:var(--studio-white);--pf-linen-muted:#cfdeed;--pf-bronze:#397899;--pf-bronze-soft:var(--studio-accent);--pf-gold:#79baff;
  --pf-border-dark:#263f59;--pf-border-light:#b9cddd;--pf-radius-sm:10px;--pf-radius-md:14px;--pf-radius-lg:18px;
  --pf-header-offset:82px;
}
html{scroll-padding-top:92px;background:var(--studio-bg)}
body,.lpShell{background:var(--studio-bg);font-family:var(--pf-font-sans);-webkit-font-smoothing:antialiased}
::selection{background:#a1e8ff;color:var(--studio-ink)}
.lpHeader{background:linear-gradient(90deg,#030c1af7,#071428f7);border:0;box-shadow:0 12px 40px #01081730;backdrop-filter:blur(20px);position:sticky;z-index:60}
.lpHeader::after,.pfFooter::before{content:"";position:absolute;bottom:-1px;height:2px;left:0;right:0;background:var(--studio-stripe);pointer-events:none}
.lpHeaderInner{max-width:1360px;padding-block:16px;gap:14px;min-height:82px}
.lpBrand{font-family:var(--pf-font-sans);font-size:20px;letter-spacing:-.045em;font-weight:650;color:var(--studio-white);gap:10px}
.lpBrandMark{width:44px;height:44px;flex-basis:44px;border-radius:50%}
.lpBrandText{gap:4px;line-height:1.04}.lpBrandText small{font-size:10px;color:var(--studio-accent);font-weight:550;letter-spacing:.13em}
.lpTopNav a,.lpMoreBtn,.lpHeaderLogin,.lpHeaderPhone{font-family:var(--pf-font-sans);font-size:14px;font-weight:550;letter-spacing:-.015em;color:#d5e2ef;border-radius:8px}
.lpTopNav a:hover,.lpTopNav a[aria-current="page"],.lpMoreBtn:hover,.lpMoreNav.isOpen .lpMoreBtn{color:var(--studio-accent);background:#152e47}
.lpTopNav a[aria-current="page"]{box-shadow:inset 0 -2px var(--studio-accent)}
.lpHeaderLogin{color:var(--studio-accent);font-size:13px;font-weight:550}.lpHeaderLogin:hover{color:#a1e8ff}
.lpMoreMenu,.lpMobileNav{background:linear-gradient(130deg,#102338,#081729);border-color:#315071;border-radius:12px;color:var(--studio-white)}
.lpMoreMenu a,.lpMobileNav a,.lpMobileNavMore p{color:#d5e2ef}.lpMoreMenu a:hover,.lpMobileNav a:hover,.lpMobileNav a[aria-current="page"]{background:#193952;color:var(--studio-accent)}
.lpMenuBtn{border-color:#527491;color:var(--studio-white);background:#102338;border-radius:10px}.lpMenuBtn span{background-color:currentColor}
.lpHeaderCta,.lpPrimaryCta,.pfPanelCta,.pfFooterCta,.lpStickyCta a,.pfFloatCta,.lisbonButton,.natureButton,.ukButton,.lpMobileNavCta a,.pfEnquiryOptions a.pfEnquiryButton:not(.pfEnquiryButtonSecondary){background:var(--studio-primary)!important;color:var(--studio-ink)!important;border-color:transparent!important;border-radius:12px!important;font-weight:650;box-shadow:0 3px 25px #20cfff16;text-decoration:none}
.lpHeaderCta:hover,.lpPrimaryCta:hover,.pfPanelCta:hover,.pfFooterCta:hover,.lpStickyCta a:hover,.lisbonButton:hover,.natureButton:hover,.ukButton:hover{filter:brightness(1.09)}
.lpSecondaryCta,.pfEnquiryOptions a.pfEnquiryButtonSecondary{border-radius:12px!important;border-color:#527491!important;text-decoration:none}
.lpSecondaryCta:hover,.pfEnquiryOptions a.pfEnquiryButtonSecondary:hover{border-color:#2585b3!important}
.lpHeaderCta{padding-inline:15px;min-height:46px;font-size:13px;white-space:nowrap}
:where(a,button,summary,input,select,textarea):focus-visible{outline:3px solid #2585b3!important;outline-offset:4px}
.lpHeader :focus-visible,.pfFooter :focus-visible,.lisbonSite :focus-visible{outline-color:var(--studio-accent)!important}
/* The home and Lisbon landing pages retain their human-centred content, using the CIC landscape and new shared palette. */
.lisbonSite{--ls-ink:var(--studio-white);--ls-muted:var(--studio-copy);--ls-line:#315071;--ls-paper:var(--studio-bg);--ls-gold:var(--studio-accent);background:radial-gradient(ellipse at 87% 7%,#07345d35,transparent 58%),var(--studio-bg);color:var(--studio-white)}
.lisbonSite p{line-height:1.68}.lisbonSite h1,.lisbonSite h2,.lisbonSite h3{font-family:var(--pf-font-sans);font-weight:550;letter-spacing:-.055em;color:var(--studio-white)}
.lisbonWrap{max-width:1360px;padding-inline:clamp(24px,4.5vw,60px)}
.lisbonHero{max-width:none;min-height:clamp(580px,47vw,745px);padding:clamp(60px,7vw,100px) max(5%,calc((100vw - 1240px)/2));gap:clamp(28px,5vw,72px);position:relative;isolation:isolate;border-bottom:1px solid #263f59;background:#061326}
.lisbonHero::before{content:"";position:absolute;inset:0;z-index:-2;background:url('/assets/images/pathfinder-brand-terrain.jpg') center 43%/cover no-repeat;filter:grayscale(.24) sepia(.35) hue-rotate(162deg) saturate(1.45) contrast(1.06);opacity:.67}
.lisbonHero::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#030b1bf7 0%,#041123e8 27%,#051124c7 47%,#04112055 78%,#04112090),linear-gradient(0deg,#040c18f0,transparent 48%),linear-gradient(#8fd4ff0d 1px,transparent 1px),linear-gradient(90deg,#8fd4ff0d 1px,transparent 1px);background-size:auto,auto,64px 64px,64px 64px}
.lisbonHeroCopy{max-width:680px}.lisbonHero h1{font-size:clamp(48px,5.25vw,82px);line-height:1.02;max-width:14ch;letter-spacing:-.062em;margin-bottom:24px}
.lisbonHero h1 em{color:var(--studio-accent);font-style:normal;font-weight:550}
.lisbonHero h1 em,.lisbonSite .lisbonEyebrow{color:var(--studio-accent)}
.lisbonEyebrow{font-size:11px;letter-spacing:.145em;line-height:1.55;font-weight:650;color:var(--studio-accent)!important;margin:0 0 18px!important}
.lisbonHero .lisbonEyebrow::before{content:"";display:inline-block;width:7px;height:7px;margin:0 9px 2px 0;border-radius:50%;background:var(--studio-accent);box-shadow:0 0 15px #00b3ff96}
.lisbonLead{font-size:clamp(19px,2vw,24px);letter-spacing:-.025em;color:var(--studio-white);line-height:1.43!important}
.lisbonIntro{font-size:16px;color:var(--studio-copy);max-width:37rem;line-height:1.7}
.lisbonSmall{color:var(--studio-muted);font-size:12px}.lisbonTextLink,.lisbonExplore a{color:var(--studio-accent);font-weight:550}.lisbonTextLink:hover{text-decoration-thickness:2px}
.lisbonButton{padding:14px 20px;min-height:52px;font-size:15px;gap:14px}.lisbonActions{gap:14px 20px}
.lisbonPortrait{min-height:440px;max-width:530px;border-radius:20px;border:1px solid #6f98bd80;box-shadow:0 20px 70px #0007;align-self:stretch;background:var(--studio-raised);margin:0;isolation:isolate}
.lisbonPortrait img{object-position:0% center}.lisbonPortrait::after{content:"";position:absolute;inset:50% 0 0;background:linear-gradient(transparent,#030a15e0);pointer-events:none}
.lisbonPortrait figcaption{z-index:1;left:17px;right:17px;bottom:17px;background:#081729ed;border:1px solid #527491;border-radius:13px;padding:17px 19px;backdrop-filter:blur(12px);color:var(--studio-white)}
.lisbonPortrait figcaption>span{font-size:10px;color:var(--studio-accent);font-weight:600;letter-spacing:.1em}.lisbonPortrait strong{font:600 24px/1.26 var(--pf-font-sans);letter-spacing:-.04em}.lisbonPortrait a{font-size:13px;color:var(--studio-copy);min-height:34px}
.lisbonFacts{border:1px solid #263f59;background:#081729;border-radius:16px;padding:20px 24px;margin-top:24px;align-items:center}.lisbonFacts>div:first-child{padding-left:0}.lisbonFacts>div{border-right-color:#263f59}.lisbonFacts span{font-size:10px;color:var(--studio-accent)}.lisbonFacts strong{font-weight:550;font-size:17px;color:var(--studio-white)}.lisbonFacts a{color:var(--studio-copy);font-size:13px;text-decoration:underline;text-underline-offset:3px;min-height:34px}
.lisbonSection{padding-block:clamp(58px,7vw,94px)}.lisbonSite h2{font-size:clamp(33px,4.1vw,53px);line-height:1.08;letter-spacing:-.05em}.lisbonSectionHeading>p{font-size:16px;max-width:31rem;color:var(--studio-copy)}
.lisbonServiceGrid{gap:18px}.lisbonService,.lisbonService:nth-child(2),.lisbonService:nth-child(3){position:relative;border:1px solid #315071;overflow:hidden;border-radius:18px;background:linear-gradient(135deg,#102338,#081729);color:var(--studio-white);padding:32px;min-height:285px;box-shadow:0 14px 42px #01081733}
.lisbonService::before{content:"";position:absolute;left:0;top:0;width:100%;height:2px;background:linear-gradient(90deg,#68d8ff,#79baff33,transparent);pointer-events:none}.lisbonService:nth-child(2)::before{background:linear-gradient(90deg,#79baff,#79baff33,transparent)}.lisbonService:nth-child(3)::before{background:linear-gradient(90deg,#77e4d8,#77e4d833,transparent)}
.lisbonService:hover{border-color:var(--studio-accent);background:linear-gradient(135deg,#173550,#081729)}
.lisbonIndex{color:var(--studio-accent);font-size:11px;letter-spacing:.12em}.lisbonService h3{font-size:clamp(25px,2.4vw,36px);line-height:1.14;margin:30px 0 14px;letter-spacing:-.045em}.lisbonService p{color:var(--studio-copy);font-size:15px}.lisbonServiceLink{color:var(--studio-accent);font-size:14px}
.lisbonApproach,.lisbonVisit{border-block:1px solid #263f59;background:radial-gradient(ellipse at 10% 30%,#0d2841,#081729);padding-block:clamp(50px,7vw,90px)}
.lisbonApproach p:not(.lisbonLead):not(.lisbonEyebrow),.lisbonVisit p{color:var(--studio-copy);font-size:16px}.lisbonApproach .lisbonTextLink{color:var(--studio-accent)}
.lisbonCredentials{border-color:#315071;color:var(--studio-muted)!important}.lpEataNote{color:inherit}.lisbonApproach .lpEataNote{color:var(--studio-copy)!important}
.lisbonSteps li{border-color:#527491}.lisbonSteps li>span{color:var(--studio-accent);font-size:13px;font-weight:650}.lisbonSteps h3{font-size:28px;letter-spacing:-.04em}.lisbonSteps p{font-size:15px;color:var(--studio-copy)}
.lisbonAddress{background:linear-gradient(130deg,#102338,#081729);border:1px solid #527491;border-radius:16px}.lisbonAddress h3{font-size:27px;color:var(--studio-white)}.lisbonAddressContact a{color:var(--studio-copy);font-size:14px;text-decoration:underline;text-underline-offset:3px}
.lisbonFaq summary,.lisbonPilot summary{font-size:16px;line-height:1.4;color:var(--studio-white)}.lisbonFaq p,.lisbonPilot p{font-size:15px;color:var(--studio-copy)}.lisbonFaq details[open] summary{color:var(--studio-accent)}
.lisbonEnd{padding-block:clamp(56px,8vw,95px);background:radial-gradient(ellipse at 60% 100%,#123c65,transparent 80%),#081729;border-top:1px solid #315071}.lisbonEnd p{color:var(--studio-copy);font-size:16px}.lisbonEnd .lisbonSmall{font-size:12px;color:var(--studio-muted)}
.lisbonLanding .lisbonHero h1{font-size:clamp(42px,4.6vw,65px);max-width:16ch}.lisbonLanding .lpLocalSection,.lisbonLanding .pfSection{color:var(--studio-white)}.lisbonLanding .lpLocalBody,.lisbonLanding .lpLocalBody p,.lisbonLanding .lpLocalBody li{color:var(--studio-copy)}.lisbonLanding .lpKicker,.lisbonLanding .pfKicker,.lisbonLanding .lpLocalBody a{color:var(--studio-accent)}.lisbonLanding .lpFeedbackTheme{background:var(--studio-panel);border-color:#315071;color:var(--studio-white)}.lisbonLanding .lpSecondaryCta{color:var(--studio-white)}
/* The consent banner remains an equal-choice control with compact mobile spacing. */
.cookie-banner{background:#030c1af7;border-color:#315071;border-radius:16px}.cookie-banner h2{font-family:var(--pf-font-sans)!important;font-size:17px;font-weight:650;letter-spacing:-.025em;color:var(--studio-white)}.cookie-banner p{color:var(--studio-copy)}.cookie-banner a{color:var(--studio-accent)}.cookie-btn{border-radius:11px;font-family:var(--pf-font-sans);letter-spacing:0;font-size:13px;font-weight:600;min-height:44px}.cookie-btn--primary,.cookie-btn--ghost{border:1px solid #527491;background:#102338;color:var(--studio-white)}.cookie-btn--primary:hover,.cookie-btn--ghost:hover{border-color:var(--studio-accent);background:#193952}
.approachHero .sectionKicker,.journalHero .sectionKicker{color:var(--studio-accent)!important}.approachHero :is(h1,.approachHeroText),.journalHero :is(h1,.journalHeroText){color:var(--studio-white)}.lpBookingPanel .lpHeroActions{gap:10px}
/* Interior pages keep the familiar reading structure, now with Studio typography, navy sections and pale blue reading surfaces. */
.lpInteriorBody :is(h1,h2,h3),.naturePage :is(h1,h2,h3),.pfNatureFeature :is(h1,h2,h3),.ukEmdr :is(h1,h2,h3){font-family:var(--pf-font-sans);font-weight:550;letter-spacing:-.045em}
.lpInteriorBody :is(.pfTitle,.pfServiceHeroTitle,.approachHeroTitle,.journalHeroTitle,.lpTitle){letter-spacing:-.055em;line-height:1.08}
.lpInteriorBody :is(.pfKicker,.lpKicker,.sectionKicker,.pfServiceLabel){letter-spacing:.13em;font-weight:650}
.lpInteriorBody :is(.pfTherapistCard,.pfServicePanel,.lpBookingPanel,.lpNativeBookingPanel,.relatedPage,.approachPrinciple,.lpGeoCard,.pfContactDetails,.pfContactMap,.pfReferralEmail,.pfEnquiryOptions,.knowledgeCategory){border-radius:16px}
.lpInteriorBody :is(.pfServiceDark,.pfServiceFinal,.pfContactHero,.pfAboutHero,.pfAboutBoundary,.lpEndCta){border-color:#263f59}
.naturePage,.pfNatureFeature{color:#152e47;background:var(--studio-ice)}.naturePage .natureEyebrow,.pfNatureFeature .natureEyebrow,.naturePage .natureLink,.pfNatureFeature .natureLink{color:#255577}.naturePage .naturePhoto,.pfNatureFeature .naturePhoto{border-radius:16px}.naturePage .natureButton,.pfNatureFeature .natureButton{color:var(--studio-ink)!important}.naturePage .natureBand,.naturePage .natureEnd{background:#dfeaf3;color:#152e47}
.ukEmdr .ukButton{color:var(--studio-ink)!important}.ukEmdr .ukTextLink{color:#255577}
#consultation-form.pfContactFormSection{background:#e3edf6!important;color:#152e47!important}.pfEnquiryOptions{background:#f4f9fa;color:#152e47!important;border-color:#a9bdd1}.pfEnquiryOptions :is(p,.pfEnquiryNote){color:#152e47!important}.pfEnquiryOptions a.pfEnquiryButtonSecondary{background:#edf5fa!important;color:#0d2841!important}
.pfFooter{position:relative;background:var(--studio-deep);border-top:0;color:var(--studio-copy);padding-block:clamp(45px,6vw,74px) 25px}.pfFooter::before{top:0;bottom:auto;opacity:.76}.pfFooterInner{max-width:1240px}.pfFooterBrandMark{width:62px;height:62px;margin-bottom:14px}.pfFooterLogo{font:600 26px/1.1 var(--pf-font-sans);letter-spacing:-.04em;color:var(--studio-white)}.pfFooterLogo small,.pfFooterCol h2{color:var(--studio-accent);font:650 11px/1.4 var(--pf-font-sans);letter-spacing:.12em;text-transform:uppercase}.pfFooterBrand>p,.pfFooterColNavNote,.pfFooterCol a,.pfFooterContact p{color:var(--studio-copy)}.pfFooterCol a:hover,.pfFooterBottom a:hover{color:var(--studio-accent)}.pfFooterBottom{color:var(--studio-muted);border-color:#263f59}.pfFooterBottom a{color:var(--studio-copy)}.pfFooterStandards .pfFooterColNavNote,.pfFooterStandards .pfFooterColNavNote a{color:var(--studio-copy)!important}.pfFooterStandards a[href="https://www.emdria.org/"]{color:var(--studio-accent)!important}.pfFooterBrand .pfTradingName,.pfFooterBrand .pfLegalEntity{color:var(--studio-copy)}
@media (min-width:1100px){.pfFooterGrid{grid-template-columns:minmax(0,1.05fr) minmax(0,1.05fr) minmax(0,1.5fr) minmax(0,1fr);gap:28px}.pfFooterCol nav{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 16px}.pfFooterCol nav a{min-height:32px;line-height:1.35;align-items:flex-start;padding-block:4px;font-size:13px}}
@media (min-width:1100px){.lpHeaderInner{gap:16px}.lpTopNav{gap:2px}.lpTopNav a,.lpMoreBtn{padding-inline:9px}}
@media (max-width:900px){.lpHeaderLogin{display:inline-flex!important;min-height:44px;color:var(--studio-accent)}.lpHeaderActions{gap:6px}}
@media (max-width:1000px){.lisbonHero{gap:32px;padding-inline:5%}.lisbonHero h1{font-size:clamp(42px,5.8vw,65px)}.lisbonPortrait{min-height:390px}.lisbonService{padding:25px}}
@media (max-width:760px){.lpHeaderInner{padding:12px 18px;min-height:70px}.lpBrand{font-size:18px;gap:9px}.lpBrandMark{width:39px;height:39px;flex-basis:39px}.lpBrandText small{font-size:9px}.lpHeaderLogin{font-size:12px;padding:0 5px}.lpMenuBtn{min-width:44px;min-height:44px}.lisbonWrap{padding-inline:22px}.lisbonHero{padding:48px 22px 33px;min-height:0;gap:25px;background:#061326}.lisbonHero::after{background:linear-gradient(90deg,#030b1bf0,#041123b8),linear-gradient(0deg,#040c18f0,transparent 60%)}.lisbonHero h1{font-size:clamp(42px,10.4vw,59px);max-width:16ch;line-height:1.04;margin-bottom:19px}.lisbonHero .lisbonLead{font-size:20px}.lisbonHero .lisbonIntro{font-size:15px}.lisbonHero .lisbonButton{width:100%;max-width:none}.lisbonHero .lisbonActions{gap:7px}.lisbonPortrait{min-height:290px;aspect-ratio:1.14;border-radius:16px;max-width:none;width:100%}.lisbonPortrait figcaption{left:10px;right:10px;bottom:10px;padding:12px 15px}.lisbonPortrait strong{font-size:21px}.lisbonFacts{padding:5px 16px;margin-top:20px}.lisbonFacts>div,.lisbonFacts>div:first-child{padding:14px 0;gap:5px}.lisbonFacts strong{font-size:14px}.lisbonFacts a{font-size:12px;min-height:30px}.lisbonSite h2{font-size:clamp(31px,8.5vw,44px)}.lisbonService{min-height:0;padding:24px}.lisbonService h3{font-size:29px;line-height:1.14;margin:19px 0 12px}.lisbonService p{margin-bottom:20px}.lisbonSplit{gap:25px}.lisbonSteps{gap:25px}.lisbonSteps h3{font-size:24px}.lisbonAddress{padding:23px}.lisbonAddress h3{font-size:25px}.lisbonEnd .lisbonActions{align-items:stretch}.lisbonEnd .lisbonTextLink{justify-content:center}.lisbonLanding .lisbonHero h1{font-size:clamp(38px,9vw,54px)}.pfFooter{padding-inline:22px}}
@media (max-width:760px){.cookie-banner{left:10px;right:10px;bottom:10px;padding:14px 14px calc(14px + env(safe-area-inset-bottom))}.cookie-banner__content{gap:12px}.cookie-banner h2{font-size:16px;margin-bottom:5px}.cookie-banner p{font-size:12.5px;line-height:1.55}.cookie-banner__links{margin-top:5px!important}.cookie-banner__actions{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.cookie-btn{padding:10px 6px;font-size:12px;width:100%;min-height:44px}.lisbonPortrait{min-height:350px;aspect-ratio:.96}.lisbonPortrait img{object-position:0% center}}
@media (max-width:360px){.lpHeaderInner{padding-inline:12px;gap:6px}.lpBrand{font-size:17px}.lpBrandMark{width:34px;height:34px;flex-basis:34px}.lpHeaderLogin{font-size:11px;min-height:44px}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;transition:none!important}}
`;

async function allFiles(dir) {
  return (await Promise.all((await readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?allFiles(path.join(dir,e.name)):path.join(dir,e.name)))).flat();
}
export async function applyLisbonBrand(root) {
  const repo = path.dirname(root);
  await cp(path.join(repo,'public/assets/images/pathfinder-studio-mark.svg'),path.join(root,mark.slice(1)));
  // Verified exact same image bytes as the current CIC terrain hero; no CIC source files altered.
  await cp(path.join(repo,'cic-site/assets/hero-mountain-path.jpg'),path.join(root,'assets/images/pathfinder-brand-terrain.jpg'));
  for(const name of ['lisbon-design.css','alcobaca-design.css']) {
    const file=path.join(root,'assets',name);await writeFile(file,recolor(await readFile(file,'utf8')));
  }
  await writeFile(path.join(root,'assets/lisbon-brand.css'),BRAND_CSS);
  for(const file of (await allFiles(root)).filter(f=>f.endsWith('.html'))){
    let html=await readFile(file,'utf8');
    // Restrict colour transformations to styles; don't touch copy, JS, metadata or schema values.
    html=html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,(_,open,css,close)=>open+recolor(css)+close);
    html=html.replace(/(<(?:img)\b[^>]*class="(?:lpBrandMark|pfFooterBrandMark)"[^>]*src=")[^"]+("[^>]*>)/g,`$1${mark}$2`);
    html=html.replace(/<link\b[^>]*href="https:\/\/fonts\.googleapis\.com\/css2\?family=Cormorant[^>]*>/g,'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;450;500;550;600;650;700;750&display=swap">');
    html=html.replace(/<link\b[^>]*rel="(?:shortcut )?icon"[^>]*>/gi,'');
    html=html.replace(/<\/head>/i,`<link rel="icon" type="image/svg+xml" href="${mark}"><link rel="stylesheet" href="/assets/lisbon-brand.css"></head>`);
    html=html.replace(/name="x-pathfinder-design" content="[^"]+"/,'name="x-pathfinder-design" content="lisbon-studio-2026-12-30"');
    // Shared wordmark deliberately excludes CIC and charity identity.
    html=html.replace('<span class="lpBrandText">PATHFINDER<small>THERAPY</small></span>','<span class="lpBrandText">Pathfinder<small>THERAPY · LISBON</small></span>');
    // Update the actual logo references in schema, without altering identifiers or other properties.
    html=html.replace(/("logo"\s*:\s*")https:\/\/www\.pathfindertherapy\.com\/assets\/images\/pathfinder-path-icon-hq\.png(")/g,`$1https://www.pathfindertherapy.com${mark}$2`);
    await writeFile(file,html);
  }
}
