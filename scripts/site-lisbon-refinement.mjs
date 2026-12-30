import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';

// A compact editorial rhythm across the Lisbon public-facing site, applied after
// its shared Studio theme. All existing content, IDs, services and links remain.
const CSS = `
:root {--pf-content-width:1180px;--pf-article-width:760px;--pf-rhythm:clamp(28px,4.2vw,56px);--pf-gutter:clamp(20px,3.8vw,40px);--pf-heading-l:clamp(32px,3.8vw,50px);--pf-heading-m:clamp(25px,2.7vw,34px);--pf-heading-s:clamp(20px,2vw,25px)}
/* Disable the inherited whole-page fade so colours and content appear at full contrast immediately. */
.lpInteriorBody :is(.approachPage,.journalPage,.aboutPage,.pfAboutPage,.pfServicePage,.pfContactPage){animation:none!important;opacity:1!important;transform:none!important}
/* Eliminate remaining inherited serif link/card typography on every public-facing page. */
main :is(h1,h2,h3,h4,h5,p,li,dt,dd,th,td,a,button,summary,label,input,textarea,select,span,strong,em,small,blockquote,figcaption){font-family:var(--pf-font-sans,Inter,system-ui,sans-serif)!important}
.lpInteriorBody .breadcrumbs a,.lpInteriorBody :is(.approachPage,.journalPage) .sectionKicker{color:var(--studio-accent)!important}
.lpInteriorBody .approachPage :is(.approachBody,.approachHeroText) a:not(.lpPrimaryCta,.pfPanelCta){color:var(--studio-accent)!important}
.lpInteriorBody :is(.relatedPage,.knowledgeCategory){font-family:var(--pf-font-sans)!important;color:var(--studio-white)}
.lpInteriorBody .knowledgeCategory span{font-family:var(--pf-font-sans)!important;color:var(--studio-white)}
/* Normalize legacy editorial furniture, introduced by the earlier Next layout. */
.lpInteriorBody,.lpInteriorBody :is(.approachBody,.approachHeroText,.approachQuestions,.approachPullQuote,.approachSubheading,.journalBody,.journalHeroText,.journalEssayExcerpt,.knowledgeArticleItem,.relatedPage,.sectionKicker,.approachPrincipleNumber),.naturePage,.ukEmdr,.lisbonLanding{font-family:var(--pf-font-sans)!important}
.lpInteriorBody :is(h1,h2,h3,h4,blockquote),.lisbonLanding :is(h1,h2,h3,h4),.ukEmdr :is(h1,h2,h3,h4),.naturePage :is(h1,h2,h3,h4){font-family:var(--pf-font-sans)!important;letter-spacing:-.04em}
.lpInteriorBody :is(.approachHeroTitle,.journalHeroTitle,.pfSectionTitle,.pfTitle,.pfServiceHeroTitle,.lpTitle){font-size:var(--pf-heading-l)!important;line-height:1.13!important;font-weight:600!important;letter-spacing:-.045em!important;max-width:22ch;overflow-wrap:break-word}
.lpInteriorBody :is(.approachSectionTitle,.journalSectionTitle,.pfSectionTitle:not(h1)),.lisbonLanding :is(.lpSectionTitle,.pfSectionTitle){font-size:var(--pf-heading-m)!important;line-height:1.2!important;font-weight:600!important;letter-spacing:-.035em!important;max-width:none!important}
.lpInteriorBody :is(.approachPrinciple h3,.pfTherapistCopy h3,.aboutSectionTitle,.pfTeamIntro h2,.pfServiceCopy h2){font-size:var(--pf-heading-s)!important;font-weight:600!important;line-height:1.25!important;letter-spacing:-.035em!important}
.lpInteriorBody :is(.approachHeroText,.journalHeroText){font-size:clamp(16px,1.3vw,19px)!important;line-height:1.63!important;margin:12px 0 0!important;max-width:64ch!important}
.lpInteriorBody :is(.approachHeroText p,.journalHeroText p){font-size:inherit!important;line-height:inherit!important;margin:0 0 10px!important}
.lpInteriorBody .approachHeroText span{font-size:inherit!important;line-height:inherit!important;margin-top:8px!important}
.lpInteriorBody :is(.sectionKicker,.pfKicker,.lpKicker,.approachPrincipleNumber){font-family:var(--pf-font-sans)!important;font-size:11px!important;letter-spacing:.13em!important;font-weight:650!important;line-height:1.4;margin:0 0 10px!important}
.lpInteriorBody :is(.approachHero,.journalHero,.approachEssay,.approachLifeForce,.approachPrinciplesSection,.journalTopics,.journalLatest,.journalPhilosophy,.relatedPages){min-height:0!important}
.lpInteriorBody .approachHero{max-width:var(--pf-content-width);margin:0 auto!important;padding:var(--pf-rhythm) var(--pf-gutter)!important;display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,.88fr);align-items:center;gap:clamp(24px,4vw,48px)!important}
.lpInteriorBody .approachHero:not(:has(.approachHeroImage)){grid-template-columns:minmax(0,1fr);justify-items:start}
.lpInteriorBody .approachHeroCopy{max-width:100%!important;width:100%;gap:8px!important;min-width:0}
.lpInteriorBody .approachHeroImage{display:block;position:relative;width:100%!important;max-width:100%!important;min-height:0!important;height:auto!important;aspect-ratio:3/2!important;margin:0!important;border-radius:16px;overflow:hidden;border:1px solid #315071;box-shadow:0 14px 36px #01081733}
.lpInteriorBody .approachHeroImage img,.lpInteriorBody .approachPhoto img{object-fit:cover!important;object-position:center!important;display:block;width:100%!important;height:100%!important}
.lpInteriorBody :is(.approachEssay,.approachLifeForce){max-width:var(--pf-content-width);margin:0 auto!important;padding:var(--pf-rhythm) var(--pf-gutter)!important;border-bottom:1px solid #263f59;min-height:0!important}
.lpInteriorBody :is(.approachEssayInner,.approachLifeForceInner){max-width:var(--pf-article-width)!important;width:100%;margin-inline:auto!important}
.lpInteriorBody .approachBody{max-width:var(--pf-article-width)!important;margin:14px 0 0!important;font-size:16px!important;line-height:1.7!important;color:var(--studio-copy)}
.lpInteriorBody .approachBody p,.lpInteriorBody .journalBody p{font-size:16px!important;line-height:1.68!important;margin:0 0 10px!important;color:inherit}
.lpInteriorBody .approachBody p:last-child,.lpInteriorBody .journalBody p:last-child{margin-bottom:0!important}
.lpInteriorBody .approachBody a,.lpInteriorBody .journalBody a{color:inherit;text-decoration:underline;text-underline-offset:3px}
.lpInteriorBody .approachBody :is(.approachPullQuote,.approachQuestions),.lpInteriorBody .approachSubheading{font-family:var(--pf-font-sans)!important;font-size:clamp(19px,2vw,24px)!important;line-height:1.35!important;font-weight:550!important;letter-spacing:-.025em!important;color:var(--studio-accent)!important;margin:16px 0!important;max-width:45ch!important}
.lpInteriorBody .approachBody .approachPullQuote span,.lpInteriorBody .approachBody .approachQuestions span{font:inherit!important;color:inherit!important;margin:0!important;display:inline!important}
.lpInteriorBody :is(.approachQuestions,.approachPullQuote){border-left:2px solid #68d8ff;padding:0 0 0 13px!important}
.lpInteriorBody .approachPhoto{position:relative;width:min(100%,620px)!important;max-width:100%!important;height:auto!important;min-height:0!important;aspect-ratio:3/2!important;margin:20px auto!important;border:1px solid #315071;border-radius:16px;overflow:hidden}
/* The philosophy page pairs its existing image with its corresponding chapter. */
.pfApproachEditorial .approachHero{padding-block:clamp(36px,5vw,68px)!important;gap:clamp(24px,4vw,56px)!important}
.pfApproachEditorial .approachHeroTitle{font-size:clamp(42px,5vw,67px)!important;max-width:15ch}
.pfEditorialPair{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);align-items:center;gap:clamp(26px,4vw,58px);max-width:var(--pf-content-width);margin:0 auto;padding:var(--pf-rhythm) var(--pf-gutter);border-top:1px solid #263f59}
.pfEditorialPair:nth-of-type(even) .approachPhoto{grid-column:1;grid-row:1}.pfEditorialPair:nth-of-type(even) :is(.approachEssay,.approachLifeForce){grid-column:2;grid-row:1}
.lpInteriorBody .pfEditorialPair :is(.approachEssay,.approachLifeForce){padding:0!important;border:0!important;margin:0!important;width:100%;max-width:none!important}
.lpInteriorBody .pfEditorialPair :is(.approachEssayInner,.approachLifeForceInner,.approachBody){max-width:none!important}
.lpInteriorBody .pfEditorialPair .approachBody p{margin-bottom:8px!important;line-height:1.58!important}
.lpInteriorBody .pfEditorialPair .approachBody p:last-child{margin-bottom:0!important}
.lpInteriorBody .pfEditorialPair .approachPhoto{width:100%!important;max-width:none!important;aspect-ratio:3/2!important;margin:0!important;box-shadow:0 14px 36px #01081730}
.pfEditorialPair .sectionKicker{color:var(--studio-accent)!important}
.lpInteriorBody .approachPrinciplesSection{max-width:var(--pf-content-width);padding:var(--pf-rhythm) var(--pf-gutter)!important;margin:0 auto!important;border-top:1px solid #263f59}
.lpInteriorBody .approachPrinciples{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px!important;margin:24px 0 0!important;padding:0!important;list-style:none}
.lpInteriorBody .approachPrinciple{display:flex!important;flex-direction:column;justify-content:flex-start;align-items:flex-start;gap:9px!important;min-height:0!important;padding:24px!important;margin:0!important;border:1px solid #315071!important;border-radius:14px;background:linear-gradient(135deg,#102338,#081729);box-shadow:none!important}
.lpInteriorBody .approachPrinciple h3{margin:0!important;color:var(--studio-white)!important;max-width:none!important}
.lpInteriorBody .approachPrinciple p{margin:0!important;font-size:15px!important;line-height:1.6!important;color:var(--studio-copy)!important}
.lpInteriorBody .approachPrincipleNumber{margin:0!important;color:var(--studio-accent)!important;position:static!important}
/* Keep information pages readable rather than tall, narrow, or theatrical. */
.lpInteriorBody .lpPageContent :is(.approachHero,.journalHero){padding:0 0 22px!important;gap:12px!important}
.lpInteriorBody .lpPageContent :is(.approachEssay,.approachLifeForce,.journalTopics,.journalLatest,.journalPhilosophy,.relatedPages){padding:clamp(22px,3vw,34px) 0!important}
.lpInteriorBody .lpPageContent :is(.approachEssay,.approachLifeForce) :is(.approachEssayInner,.approachLifeForceInner){margin-inline:0!important}
.lpInteriorBody .lpPageContent :is(.approachHeroTitle,.journalHeroTitle){font-size:clamp(31px,3.4vw,44px)!important;max-width:none!important}
.lpInteriorBody .lpArticleContent :is(.approachSectionTitle,.journalSectionTitle){font-size:clamp(23px,2.3vw,30px)!important;line-height:1.22!important}
.lpInteriorBody .lpPageContent .approachHeroText{font-size:clamp(16px,1.5vw,19px)!important}
.lpInteriorBody .lpPageContent .approachBody{margin-top:10px!important;max-width:70ch!important}
.lpInteriorBody .lpPageContent .approachBody p{font-size:16px!important;line-height:1.67!important;margin-bottom:12px!important}
.pfFaqLayout :is(.approachEssay,.approachLifeForce){padding:22px 24px!important;border:1px solid #315071!important;border-radius:14px;background:linear-gradient(135deg,#102338,#081729);margin:0 0 14px!important}
.pfFaqLayout .approachEssay .approachSectionTitle{font-size:clamp(22px,2.3vw,29px)!important;line-height:1.24!important}
.pfFaqLayout .approachEssay .sectionKicker{color:var(--studio-accent)!important}
.pfFaqLayout .approachBody{margin-top:8px!important}
.lpInteriorBody .lpPageContent .feesPage .approachHero{padding-bottom:26px!important}
.lpInteriorBody .pfFeeSummary{margin:20px 0!important;font-size:15px!important;line-height:1.4}
.lpInteriorBody .pfFeeSummary :is(th,td){padding:10px 6px!important}
.lpInteriorBody .feesPage .approachEssay{padding:24px 0!important}
.lpInteriorBody .feesPage .approachEssay .approachSectionTitle{font-size:clamp(23px,2.5vw,32px)!important}
.lpInteriorBody :is(.faqItem,.relatedPage,.knowledgeCategory,.lpGeoCard){padding:16px 18px!important;min-height:0!important;border-radius:12px}
.lpInteriorBody .faqItem{margin-bottom:10px!important;line-height:1.6}
.lpInteriorBody .faqItem :is(h3,summary){font-family:var(--pf-font-sans)!important;font-size:18px!important;font-weight:600;line-height:1.35!important}
.lpInteriorBody .pfTherapyChoices{margin:16px 0!important;gap:9px;grid-template-columns:repeat(2,minmax(0,1fr))}
.lpInteriorBody .pfTherapyChoices a{border:1px solid #315071;border-radius:10px;background:#102338;padding:11px 12px!important;min-height:45px;color:var(--studio-accent)!important;font-size:14px!important;line-height:1.35;gap:8px}
.lpInteriorBody .pfTherapyChoices a:hover{border-color:var(--studio-accent);background:#193952}
.lpInteriorBody .lpEndCta{padding:clamp(28px,4vw,48px) var(--pf-gutter)!important;margin-top:24px!important;min-height:0!important}
.lpInteriorBody .lpEndCtaInner{max-width:var(--pf-content-width);margin-inline:auto}
.lpInteriorBody .lpEndCtaInner .lpSectionTitle{margin:0 0 7px!important;font-size:var(--pf-heading-m)!important;max-width:none!important}
.lpInteriorBody .lpEndCtaInner .lpSectionLead{margin:0 0 16px!important;font-size:16px!important;line-height:1.6!important}
.lpInteriorBody .lpBookingPanel{padding:20px!important;gap:10px!important;min-height:0!important;max-width:100%}
.lpInteriorBody .lpBookingPanelTitle{font-family:var(--pf-font-sans)!important;font-size:22px!important;font-weight:600!important;line-height:1.25!important}
.lpInteriorBody .lpBookingPanelText,.lpInteriorBody .lpReassurance{font-size:14px!important;line-height:1.55!important;margin:0 0 12px!important}
/* Articles use a compact, stable reading column; don’t enlarge the previous prose layout. */
.lpInteriorBody .lpArticleContent :is(.approachHero,.journalHero){padding:0 0 24px!important;gap:12px!important}
.lpInteriorBody .lpArticleContent :is(.approachEssay,.approachLifeForce,.relatedPages){padding:24px 0!important}
.lpInteriorBody .lpArticleContent :is(.approachHeroTitle,.journalHeroTitle){font-size:clamp(32px,3vw,42px)!important;line-height:1.15!important;max-width:none!important}
.lpInteriorBody .lpArticleContent :is(.approachEssayInner,.approachLifeForceInner){margin-inline:0!important;max-width:70ch!important}
.lpInteriorBody .lpArticleContent .approachBody{margin-top:9px!important;max-width:70ch!important}
.lpInteriorBody .lpArticleContent .approachBody p{font-size:16px!important;line-height:1.65!important;margin-bottom:10px!important}
.lpInteriorBody .lpArticleContent :is(.approachSectionTitle,.journalSectionTitle){font-size:clamp(22px,2.1vw,28px)!important}
/* Service and practitioner cards: smaller media, equal proportions and consistent padding. */
.pfServicePage .pfServiceHero{min-height:clamp(320px,32vw,420px)!important;height:auto!important;aspect-ratio:auto!important;max-height:none!important;padding:0!important;align-items:end;border-radius:16px 16px 0 0;overflow:hidden}
.pfServicePage .pfServiceHeroContent{padding:clamp(24px,4vw,48px)!important;max-width:1180px;width:100%;margin-inline:auto;gap:12px!important}
.pfServicePage .pfServiceHeroTitle{font-size:clamp(34px,4vw,54px)!important}
.pfServicePage .pfServiceHeroLead{font-size:clamp(16px,1.5vw,19px)!important;line-height:1.55!important}
.pfServicePage :is(.pfServiceDark,.pfExploreMore,.pfServiceMain){padding-block:clamp(30px,4vw,48px)!important;min-height:0!important}
.pfServicePage .pfServicePanel{padding:22px!important}.pfServicePage .pfServiceMainInner{gap:clamp(20px,3vw,36px)!important}
.pfServicePage .pfExploreGrid{gap:16px!important}.pfServicePage .pfExploreCard{border-radius:14px;min-height:0!important;aspect-ratio:16/9!important;height:auto!important;overflow:hidden}.pfServicePage .pfExploreCard img{object-fit:cover!important;object-position:center!important}
.pfServicePage .pfExploreCardTitle{font-size:clamp(19px,2.1vw,25px)!important;font-weight:600!important;font-family:var(--pf-font-sans)!important}
.pfServicePage .pfServiceSteps{gap:14px!important}.pfServicePage .pfServiceSteps li{padding:14px!important;min-height:0!important}
.pfAboutPage :is(.pfAboutHero,.pfTeamSection,.pfAboutBoundary){padding-block:clamp(32px,4.1vw,56px)!important}
.pfAboutPage .pfTeamIntro{margin-bottom:22px!important}.pfAboutPage .pfTeamGrid{gap:18px!important}
.pfAboutPage .pfTherapistCard img{height:clamp(220px,24vw,300px)!important;aspect-ratio:4/3!important;object-fit:cover!important;object-position:center 22%!important}
.pfAboutPage .pfTherapistCopy{padding:20px!important;gap:7px!important}.pfAboutPage .pfTherapistCopy h3{font-size:25px!important;margin:0!important}.pfAboutPage .pfTherapistCopy p{font-size:15px!important;line-height:1.57!important;margin:0 0 7px!important}
.pfAboutPage .pfTherapistTags{gap:5px!important;margin:6px 0 0!important}.pfAboutPage .pfTherapistTags li{font-family:var(--pf-font-sans)!important;font-size:12px!important;line-height:1.4!important}
.pfAboutPage .pfTherapistAvailability,.pfAboutPage .pfTherapistRole{font-family:var(--pf-font-sans)!important;font-size:12px!important;line-height:1.4!important}
/* Contact: a purposeful map card with readable fallback and optional existing embed. */
.pfContactHero,.pfProfessionalReferrals,.pfContactFormSection,.pfContactLegal{padding-block:clamp(30px,4vw,48px)!important}
.pfContactGrid{gap:22px!important;padding-block:32px!important;align-items:start}
.pfContactGrid .pfContactDetails{display:grid;gap:12px!important}.pfContactGrid .pfContactDetails p,.pfContactGrid .pfContactList li{font-size:15px!important;line-height:1.55!important}
.pfMapCard{display:grid;align-content:start;gap:14px;background:linear-gradient(135deg,#102338,#081729);color:var(--studio-white);padding:24px;min-height:0!important;border-color:#315071;position:relative;overflow:hidden}
.pfMapCard .pfMapIntro{display:grid;grid-template-columns:54px minmax(0,1fr);align-items:center;gap:15px}.pfMapCard .pfMapIcon{width:54px;height:54px;border-radius:50%;border:1px solid #527491;background:#152e47;display:grid;place-items:center;color:var(--studio-accent)}
.pfMapCard h2{color:var(--studio-white);font:600 23px/1.2 var(--pf-font-sans)!important;margin:0;letter-spacing:-.035em}.pfMapCard p{color:var(--studio-copy);font:400 15px/1.55 var(--pf-font-sans);margin:4px 0 0}.pfMapCard .pfMapDirections{justify-self:start;display:inline-flex;align-items:center;padding:11px 16px;min-height:44px;background:var(--studio-primary);color:var(--studio-ink);border-radius:10px;text-decoration:none;font:650 14px/1.4 var(--pf-font-sans)}.pfMapCard .pfMapDirections:hover{filter:brightness(1.09)}.pfMapCard details{border-top:1px solid #315071;padding-top:10px}.pfMapCard summary{cursor:pointer;color:var(--studio-accent);font-size:14px;font-weight:550;min-height:32px}.pfMapCard details[open] iframe{height:250px!important;min-height:250px!important;border-radius:10px;margin-top:10px;background:#edf5fa}
.pfContactLegal .pfKicker{color:#255577!important}.pfContactFormSection .pfEnquiryOptions{padding:20px!important;margin-top:16px!important;gap:12px!important}.pfContactFormSection .pfEnquiryActions{gap:10px!important}.pfContactFormSection .pfEnquiryNote{font-size:14px!important}
/* Local landing pages: use a shorter photographic hero, smaller headings and compact practical cards. */
.lisbonLanding .lisbonHero{min-height:0!important;padding-block:clamp(38px,5vw,64px)!important;gap:clamp(26px,4vw,48px)!important;align-items:center}
.lisbonLanding .lisbonHero h1{font-size:clamp(38px,4vw,57px)!important;line-height:1.08!important;max-width:18ch!important;margin-bottom:16px!important}
.lisbonLanding .lisbonHero .lisbonLead{font-size:clamp(17px,1.5vw,20px)!important;line-height:1.53!important;margin-bottom:13px!important}
.lisbonLanding .lisbonHero .lisbonIntro{font-size:15px!important;line-height:1.6!important;margin-bottom:16px!important}.lisbonLanding .lisbonPortrait{min-height:0!important;aspect-ratio:1.2!important;align-self:center;max-height:420px;max-width:none}
.lisbonLanding .lisbonPortrait img{object-position:0% top;transform:scale(1.3);transform-origin:0% 0%}
.lisbonLanding .lisbonLandingContent{padding-top:22px!important}.lisbonLanding .lpLocalSection{padding:24px 0!important}.lisbonLanding .lpLocalSection .lpSectionTitle{margin:8px 0 14px!important}.lisbonLanding .lpLocalBody,.lisbonLanding .lpLocalBody > p,.lisbonLanding .lpLocalBody li{font-size:16px!important;line-height:1.64!important}.lisbonLanding .lpLocalBody p{margin:0 0 10px!important}
.lisbonLanding .lpFeedbackTheme{padding:13px 15px!important;min-height:0!important;border-radius:12px}.lisbonLanding .lpFeedbackThemes{gap:10px!important}.lisbonLanding .lpFeedbackLead,.lisbonLanding .lpFeedbackDisclaimer{font-size:14px!important;line-height:1.55!important}
.lisbonLanding .lisbonLandingNote,.lisbonLanding .lisbonEnd{padding-block:clamp(28px,4vw,48px)!important}.lisbonLanding .lisbonLandingNote h2,.lisbonLanding .lisbonEnd h2{font-size:var(--pf-heading-m)!important}
/* Resource and journal card density; maintain generous line-height for longer articles. */
.lpInteriorBody :is(.knowledgeCategoryGrid,.relatedPagesGrid){gap:12px!important}
.lpInteriorBody .knowledgeCategory{display:grid;gap:4px!important}.lpInteriorBody .knowledgeCategory span{font-size:16px!important;font-weight:600!important;line-height:1.3!important}.lpInteriorBody .knowledgeCategory small{font-size:12px!important;line-height:1.4!important}
.lpInteriorBody .knowledgeArticleList{margin:12px 0 0!important;padding:0!important;gap:8px!important}.lpInteriorBody .knowledgeArticleItem{margin:0!important;padding:12px 0!important;min-height:0!important}.lpInteriorBody .knowledgeArticleItem :is(h3,a){font-size:16px!important;font-weight:550!important;line-height:1.45!important}.lpInteriorBody .knowledgeArticleItem p{font-size:14px!important;line-height:1.55!important;margin-block:5px!important}
.lpInteriorBody .journalLatest .sectionKicker,.lpInteriorBody .journalTopics .sectionKicker,.lpInteriorBody .journalPhilosophy .sectionKicker{color:var(--studio-accent)!important}
.lpInteriorBody .journalLatest h3{font-family:var(--pf-font-sans)!important;font-size:19px!important;margin:18px 0 8px!important;font-weight:600!important}
.lpInteriorBody .journalHeroTitle,.lpInteriorBody .journalSectionTitle{line-height:1.23!important}.lpInteriorBody .journalBody{margin-top:12px!important;line-height:1.65!important}
/* Nature and UK EMDR sub-sites, still the same scope and terms; links on dark panels remain bright. */
.naturePage :is(.natureSection,.natureBand,.natureEnd),.pfNatureFeature{padding-block:clamp(30px,4.5vw,48px)!important}.naturePage .natureHero{padding-block:clamp(32px,4.5vw,54px)!important}.naturePage .natureHero h1{font-size:clamp(38px,4.3vw,60px)!important;line-height:1.08!important}.naturePage h2,.pfNatureFeature h2{font-size:var(--pf-heading-m)!important;line-height:1.2!important}.naturePage .natureLead{font-size:19px!important;line-height:1.5!important}.naturePage .natureIntro,.naturePage p,.pfNatureFeature p{font-size:15px!important;line-height:1.62!important}.naturePage .naturePhoto,.pfNatureFeature .naturePhoto{margin:0!important}.naturePage .naturePhoto img,.pfNatureFeature .naturePhoto img{max-height:360px!important;object-fit:cover!important;aspect-ratio:4/3!important;border-radius:12px}
.ukEmdr .ukHero .ukWrap{padding-block:clamp(32px,5vw,58px)!important;gap:22px!important}.ukEmdr .ukHero h1{font-size:clamp(38px,4.1vw,58px)!important;line-height:1.09!important}.ukEmdr .ukLead{font-size:clamp(17px,1.5vw,20px)!important;line-height:1.55!important}.ukEmdr .ukHero .ukEyebrow,.ukEmdr .ukHero .ukTextLink,.ukEmdr .ukContact .ukEyebrow{color:var(--studio-accent)!important}.ukEmdr .ukSection .ukEyebrow{color:#255577!important}.ukEmdr .ukHero .ukFee{padding:20px!important;border-radius:14px}.ukEmdr .ukSection{padding-block:clamp(28px,4vw,44px)!important}.ukEmdr .ukSection h2,.ukEmdr .ukContact h2{font-size:var(--pf-heading-m)!important;line-height:1.23!important}.ukEmdr .ukStep,.ukEmdr .ukPerson{padding:18px!important;border-radius:12px}.ukEmdr .ukPerson img{object-fit:cover!important;object-position:center 20%!important}.ukEmdr .ukSteps,.ukEmdr .ukPractitioners{gap:12px!important}.ukEmdr .ukSection p,.ukEmdr .ukSection li{font-size:16px!important;line-height:1.6!important}.ukEmdr .ukStep p,.ukEmdr .ukPerson p{font-size:15px!important;line-height:1.55!important}.ukEmdr .ukFaq summary{font-family:var(--pf-font-sans)!important;font-size:16px!important;line-height:1.35!important}
.lpBookPage .lpBookIntro{gap:9px!important}.lpBookPage .lpNativeBookingPanel{min-height:0!important;padding:24px!important;background:linear-gradient(135deg,#102338,#081729);border-color:#315071;border-radius:14px}.lpBookPage .lpNativeBookingPanel a{background:var(--studio-primary);color:var(--studio-ink);border-radius:12px;border-color:transparent}.lpBookPage .lpBookPrivacy{max-width:70ch;line-height:1.6!important}
/* A mobile footer should not consume another whole page of vertical scrolling. */
.pfFooterBrand>p,.pfFooterColNavNote,.pfFooterContact p{line-height:1.5!important}.pfFooterBottom{line-height:1.6!important}
@media (max-width:1000px){.pfEditorialPair{grid-template-columns:minmax(0,1fr) minmax(0,.85fr);gap:24px}.lpInteriorBody .approachPrinciples{grid-template-columns:repeat(2,minmax(0,1fr))}.pfAboutPage .pfTherapistCard img{height:250px!important}}
@media (max-width:760px){
 :root{--pf-rhythm:28px;--pf-gutter:20px;--pf-heading-l:clamp(29px,7.2vw,38px);--pf-heading-m:clamp(23px,6.1vw,29px);--pf-heading-s:21px}
 .lpInteriorBody .approachHero{grid-template-columns:1fr!important;gap:20px!important;padding:28px 20px!important}.lpInteriorBody .approachHeroImage{aspect-ratio:16/10!important;max-width:100%!important}.lpInteriorBody .approachHeroCopy{gap:8px!important}.lpInteriorBody .approachHeroTitle{max-width:100%!important}.pfApproachEditorial .approachHeroTitle{font-size:clamp(35px,8.2vw,45px)!important}.lpInteriorBody .approachHeroText{margin-top:8px!important;line-height:1.6!important}
 .pfEditorialPair{grid-template-columns:1fr!important;gap:18px;padding:26px 20px!important}.pfEditorialPair:nth-of-type(even) :is(.approachEssay,.approachLifeForce,.approachPhoto){grid-column:auto;grid-row:auto}.pfEditorialPair .approachPhoto{aspect-ratio:16/10!important;border-radius:12px}.lpInteriorBody .pfEditorialPair .approachBody p{margin-bottom:8px!important;font-size:15px!important;line-height:1.62!important}.lpInteriorBody .approachBody :is(.approachPullQuote,.approachQuestions),.lpInteriorBody .approachSubheading{font-size:20px!important;line-height:1.35!important;margin:14px 0!important}
 .lpInteriorBody .approachPrinciples{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px!important;margin-top:18px!important}.lpInteriorBody .approachPrinciple{padding:15px!important;gap:6px!important;min-height:0!important}.lpInteriorBody .approachPrinciple h3{font-size:18px!important;line-height:1.23!important;overflow-wrap:anywhere}.lpInteriorBody .approachPrinciple p{font-size:13px!important;line-height:1.5!important}
 .lpInteriorBody :is(.approachEssay,.approachLifeForce){padding:25px 20px!important}.lpInteriorBody .lpPageContent :is(.approachHero,.journalHero){padding:0 0 20px!important}.lpInteriorBody .lpPageContent :is(.approachEssay,.approachLifeForce,.journalTopics,.journalLatest,.journalPhilosophy,.relatedPages){padding:22px 0!important}.lpInteriorBody .pfFaqLayout .approachEssay{padding:18px!important;margin-bottom:12px!important}.lpInteriorBody .approachBody{margin-top:10px!important;line-height:1.65!important}.lpInteriorBody .approachBody p,.lpInteriorBody .lpPageContent .approachBody p{font-size:15px!important;line-height:1.65!important;margin-bottom:10px!important}
 .lpInteriorBody .lpArticleContent :is(.approachHero,.journalHero){padding:0 0 18px!important}.lpInteriorBody .lpArticleContent :is(.approachEssay,.approachLifeForce,.relatedPages){padding:20px 0!important}.lpInteriorBody .lpArticleContent .approachHeroTitle{font-size:30px!important}.lpInteriorBody .lpArticleContent .approachSectionTitle{font-size:23px!important}.lpInteriorBody .lpArticleContent .approachBody p{font-size:15px!important;line-height:1.65!important}
 .lpInteriorBody .pfTherapyChoices{grid-template-columns:1fr;gap:6px}.lpInteriorBody .pfTherapyChoices a{min-height:42px;padding:10px!important}
 .pfServicePage .pfServiceHero{aspect-ratio:auto;min-height:260px!important;max-height:none;display:flex;align-items:flex-end}.pfServicePage .pfServiceHeroContent{padding:22px!important}.pfServicePage .pfServiceHeroTitle{font-size:32px!important}.pfServicePage .pfServiceHeroLead{font-size:16px!important;line-height:1.5!important}.pfServicePage :is(.pfServiceDark,.pfExploreMore,.pfServiceMain){padding-block:30px!important}.pfServicePage .pfExploreGrid{gap:12px!important}.pfServicePage .pfExploreCard{aspect-ratio:16/8.5!important}.pfServicePage .pfExploreCardTitle{font-size:20px!important}.pfServicePage .pfServicePanel{padding:18px!important}
 .pfAboutPage :is(.pfAboutHero,.pfTeamSection,.pfAboutBoundary){padding-block:28px!important}.pfAboutPage .pfTeamGrid{gap:14px!important}.pfAboutPage .pfTherapistCard img{height:clamp(190px,66vw,250px)!important;object-position:center 18%!important}.pfAboutPage .pfTherapistCopy{padding:18px!important}.pfAboutPage .pfTherapistCopy h3{font-size:23px!important}
 .pfContactHero,.pfProfessionalReferrals,.pfContactFormSection,.pfContactLegal{padding-block:28px!important}.pfContactGrid{padding-block:24px!important;gap:16px!important}.pfMapCard{padding:18px!important;gap:12px}.pfContactFormSection .pfEnquiryOptions{padding:16px!important}.pfContactFormSection .pfEnquiryActions{gap:8px!important}
 .lisbonLanding .lisbonHero{padding:30px 20px 24px!important;gap:19px!important}.lisbonLanding .lisbonHero h1{font-size:clamp(32px,8vw,43px)!important;margin-bottom:12px!important}.lisbonLanding .lisbonHero .lisbonLead{font-size:17px!important;line-height:1.55!important}.lisbonLanding .lisbonHero .lisbonIntro{font-size:15px!important;margin-bottom:12px!important}.lisbonLanding .lisbonPortrait{aspect-ratio:1.08!important;max-height:320px!important;min-height:0!important}.lisbonLanding .lisbonLandingContent{padding-top:16px!important}.lisbonLanding .lpLocalSection{padding:22px 0!important}.lisbonLanding .lpLocalBody,.lisbonLanding .lpLocalBody > p,.lisbonLanding .lpLocalBody li{font-size:15px!important;line-height:1.6!important}.lisbonLanding .lisbonFacts a{min-height:34px!important}.lisbonLanding .lisbonLandingNote,.lisbonLanding .lisbonEnd{padding-block:28px!important}
 .naturePage :is(.natureSection,.natureBand,.natureEnd,.natureQuestions),.pfNatureFeature{padding-block:28px!important}.naturePage .natureHero{padding-block:30px!important}.naturePage .natureHero h1{font-size:40px!important}.naturePage p,.pfNatureFeature p{line-height:1.6!important}.naturePage .naturePhoto img,.pfNatureFeature .naturePhoto img{max-height:250px!important;aspect-ratio:4/3!important}.ukEmdr .ukHero .ukWrap{padding-block:30px!important;gap:18px!important}.ukEmdr .ukHero h1{font-size:35px!important}.ukEmdr .ukSection{padding-block:28px!important}.ukEmdr .ukHero .ukFee{padding:17px!important}.ukEmdr .ukStep,.ukEmdr .ukPerson{padding:14px!important}.ukEmdr .ukSection p,.ukEmdr .ukSection li{font-size:15px!important;line-height:1.62!important}.lpBookPage .lpNativeBookingPanel{padding:20px!important}
 .pfFooter{padding:34px 20px 24px!important}.pfFooterGrid{gap:24px!important}.pfFooterBrandMark{width:52px;height:52px;margin-bottom:9px}.pfFooterCol nav{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:4px 13px!important}.pfFooterCol nav a{min-height:34px;line-height:1.35;align-items:center;padding-block:4px;font-size:13px}.pfFooterCol h2{margin-bottom:8px!important}.pfFooterBrand>p{margin-top:9px!important}.pfFooterBottom{padding-top:17px!important}
}
@media (max-width:360px){.lpInteriorBody .approachPrinciples{grid-template-columns:1fr}.pfEditorialPair{padding-inline:16px!important}.pfMapCard{padding:16px!important}.pfMapCard .pfMapIntro{grid-template-columns:44px minmax(0,1fr)}.pfMapCard .pfMapIcon{width:44px;height:44px}}
`;
async function all(dir){return (await Promise.all((await readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?all(path.join(dir,e.name)):path.join(dir,e.name)))).flat()}
export async function applyLisbonRefinement(root){
 await writeFile(path.join(root,'assets/lisbon-refinement.css'),CSS);
 for(const file of (await all(root)).filter(f=>f.endsWith('.html'))){
  let html=await readFile(file,'utf8');const rel=path.relative(root,file);
  if(rel==='approach/index.html'){
   html=html.replace('<article class="approachPage">','<article class="approachPage pfApproachEditorial">');
   let pairs=0;html=html.replace(/(<section\b[^>]*class="(?:approachEssay|approachLifeForce)"[^>]*>[\s\S]*?<\/section>)\s*(<figure\b[^>]*class="approachPhoto[^>]*>[\s\S]*?<\/figure>)/g,(_,section,figure)=>{pairs++;return `<div class="pfEditorialPair">${section}${figure}</div>`});
   if(pairs!==5)throw new Error(`Approach refinement expected five paired editorial chapters, found ${pairs}`);
  }
  if(rel==='faq/index.html')html=html.replace('<article class="approachPage">','<article class="approachPage pfFaqLayout">');
  if(rel==='contact/index.html'||rel==='therapy/index.html'){
   // Preserve the actual embed and original directions endpoint, but make the direct link usable even when the map cannot load.
   const directions=html.match(/<a\b[^>]*href="([^"]*google\.com\/maps\/dir[^"]*)"[^>]*>Get directions(?: on Google Maps →)?<\/a>/i)?.[1];
   if(!directions)throw new Error('Contact map directions link missing');
   let count=0;html=html.replace(/<div class="(pfContactMap|lpLocationMap)"([^>]*)>\s*(<iframe\b[\s\S]*?<\/iframe>)\s*<\/div>/,(_,className,attrs,iframe)=>{count++;return `<div class="${className} pfMapCard"${attrs}><div class="pfMapIntro"><div class="pfMapIcon" aria-hidden="true"><svg width="25" height="25" viewBox="0 0 24 24" fill="none"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.5" stroke="currentColor" stroke-width="1.7"/></svg></div><div><h2>Find the Lisbon clinic</h2><p>R. Rodrigues Sampaio 76, 1º Andar<br>1150-281 Lisboa</p></div></div><a class="pfMapDirections" href="${directions}" target="_blank" rel="noopener noreferrer">Open map and directions <span aria-hidden="true">&nbsp;↗</span></a><details class="pfMapDisclosure"><summary>Show embedded map</summary>${iframe}</details></div>`});
   if(count!==1)throw new Error('Contact map refinement expected one existing embedded map');
  }
  html=html.replace('<div class="pfFooterLogo">Pathfinder<small>Therapy</small></div>','<div class="pfFooterLogo">Pathfinder<small>Therapy · Lisbon</small></div>');
  html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="/assets/lisbon-refinement.css"></head>');
  await writeFile(file,html);
 }
}
