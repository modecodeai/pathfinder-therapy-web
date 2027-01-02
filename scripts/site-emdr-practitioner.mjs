const origin = 'https://www.pathfindertherapy.com';
export const guideRoute = '/emdr-intensives/practitioner-guide/';
export const guideUrl = origin + guideRoute;
export const programmePdf = '/downloads/five-day-veteran-emdr-intensive-programme.pdf';
export const worksheetPdf = '/downloads/veteran-emdr-intensive-practitioner-worksheet.pdf';
const pdfButton = (path, label) => `<a class="pfProgrammeDownload" href="${path}" download type="application/pdf"><svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>${label} (PDF)</a>`;
export const download = pdfButton(programmePdf, 'Download the five-day example');
const worksheetDownload = pdfButton(worksheetPdf, 'Download the practitioner worksheet');
const programmeName = 'Five-day veteran EMDR intensive programme example';
const provider = { '@type': 'Organization', name: 'Pathfinder Therapy', url: origin + '/' };
const intensivePerspective = 'https://www.emdria.org/blog/looking-beyond-session-length-understanding-emdr-intensives/';
const veteranComparison = 'https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2018.01458/full';
const psytrec = 'https://www.psytrec.nl/clienten/onze-aanpak';
const veteranCohort = 'https://pubmed.ncbi.nlm.nih.gov/40536014/';
const phaseModel = 'https://www.ticti.org/treatment/phase-model-therapy/';
const intensiveModel = 'https://www.ticti.org/intensive-trauma-therapy/';
const intensivePractice = 'https://www.ticti.org/intensive-trauma-therapy/what-expect/';
const flash = 'https://www.ticti.org/treatment/flash-technique-therapy/';
const flashResearch = 'https://www.frontiersin.org/journals/psychiatry/articles/10.3389/fpsyt.2023.1273704/full';
const emdria = 'https://www.emdria.org/blog/the-eight-phases-of-emdr-therapy/';
export const nice = 'https://www.nice.org.uk/guidance/ng116/chapter/Recommendations';
export const emdrUk = 'https://emdrassociation.org.uk/discover-emdr/the-basics/';
export const programmeResource = {
  '@type': 'DigitalDocument', '@id': origin + programmePdf + '#programme', name: programmeName,
  url: origin + programmePdf, inLanguage: 'en-GB', isAccessibleForFree: true, publisher: provider,
  description: 'A fictional veteran case illustrating how to adapt the duration after assessment. Includes five example treatment days in two blocks, daily timetables for Lisbon and online, Flash within the day, optional stabilisation appointments, preparation, follow-up and example fees.',
  encoding: { '@type': 'MediaObject', encodingFormat: 'application/pdf', contentUrl: origin + programmePdf }
};
export const worksheetResource = {
  '@type': 'DigitalDocument', '@id': origin + worksheetPdf + '#worksheet', name: 'Veteran EMDR intensive practitioner worksheet',
  url: origin + worksheetPdf, inLanguage: 'en-GB', isAccessibleForFree: true, publisher: provider,
  audience: { '@type': 'Audience', audienceType: 'Trained EMDR practitioners' },
  description: 'One reusable, fillable or printable A4 page for goals, linked targets and feeder memories, five example weekday plans, Flash, stabilisation, weekend support, Monday review and follow-up. No prices or sign-up.',
  encoding: { '@type': 'MediaObject', encodingFormat: 'application/pdf', contentUrl: origin + worksheetPdf }
};

export const downloadStyles = `
.pfDownloadRow{display:flex;align-items:center;flex-wrap:wrap;gap:12px 21px;margin:20px 0}
.pfDownloadRow a.pfProgrammeDownload{display:inline-flex;align-items:center;justify-content:center;gap:10px;padding:13px 18px;background:var(--studio-primary);color:var(--studio-ink);font-size:15px;line-height:1.4;font-weight:600;text-decoration:none;border-radius:9px;text-align:center;min-height:48px}
.pfDownloadRow a.pfProgrammeDownload:hover{background:var(--studio-white);color:var(--studio-ink)}
.pfDownloadRow svg{flex:none}
.pfDownloadRow small{color:var(--studio-muted);font-size:14px}
.pfDay .dayNote a{display:inline-block;margin:8px 0}
@media(max-width:530px){.pfDownloadRow a.pfProgrammeDownload{width:100%}}
`;

const guideStyle = `<style id="pf-emdr-guide">
.pfGuide{background:var(--studio-bg);color:var(--studio-copy);font:400 16px/1.64 var(--pf-font-sans)}
.pfGuide *{box-sizing:border-box}
.pfGuide :is(h1,h2,h3,p,ol,ul,dl,dd){margin:0;padding:0}
.pfGuide :is(h1,h2,h3){font-weight:600;color:var(--studio-white);letter-spacing:-.04em;text-wrap:balance;line-height:1.12}
.pfGuide h1{max-width:18ch;font-size:clamp(35px,4.4vw,60px)}
.pfGuide h2{font-size:clamp(27px,3vw,40px);max-width:24ch;margin-bottom:20px}
.pfGuide h3,.pfGuide .pgWeek h2{font-size:21px;letter-spacing:-.02em;margin-bottom:10px}
.pfGuide p{font-size:16px;line-height:1.65;color:inherit;max-width:68ch}
.pfGuide p+p{margin-top:12px}
.pfGuide a{color:var(--studio-accent);text-decoration:underline;text-underline-offset:4px}
.pfGuide a:hover{color:var(--studio-white)}
.pfGuide a:focus-visible{outline:3px solid var(--studio-accent);outline-offset:4px}
.pfGuide .pgWrap{max-width:1160px;padding:clamp(34px,5vw,67px) var(--pf-gutter,24px);margin:auto}
.pfGuide .pgTint{background:var(--studio-panel);border-block:1px solid var(--studio-line)}
.pfGuide .pgGrid{display:grid;grid-template-columns:1.12fr 1fr;gap:clamp(34px,6vw,84px);align-items:start}
.pfGuide .pgLabel{color:var(--studio-accent);font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;margin:0 0 13px}
.pfGuide .pgLead{font-size:clamp(17px,1.4vw,19px);margin-top:20px;max-width:48ch}
.pfGuide .pgWeek{background:var(--studio-panel);border-top:3px solid var(--studio-accent);padding:clamp(17px,2.5vw,31px)}
.pfGuide .pgWeek dl{margin-bottom:15px}
.pfGuide .pgWeek dl div{display:grid;grid-template-columns:6em 1fr;gap:14px;padding:13px 0;border-bottom:1px solid var(--studio-line)}
.pfGuide dt{font-weight:600;color:var(--studio-white)}
.pfGuide .pgWeek p:last-child{font-size:14px}
.pfGuide .pgSteps{list-style:none;display:grid;gap:18px}
.pfGuide .pgSteps li{display:block;padding-bottom:18px;border-bottom:1px solid var(--studio-line)}
.pfGuide .pgSteps li:last-child{padding-bottom:0;border:0}
.pfGuide .pgSteps h3{font-size:18px}
.pfGuide .pgSource p{font-size:15px}
.pfGuide :is(#planning-prompts,#hybrid,#block-review){scroll-margin-top:110px}
.pfGuide .pgList{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:50px;list-style:none;margin-top:25px}
.pfGuide .pgList li{display:block;border-top:1px solid #36516b;padding:18px 0;break-inside:avoid}
.pfGuide .pgList strong{color:var(--studio-white);display:block;margin-bottom:5px;font-weight:600}
@media(max-width:850px){.pfGuide .pgGrid,.pfGuide .pgList{grid-template-columns:1fr}.pfGuide .pgWeek dl div{grid-template-columns:5.5em 1fr;gap:8px}}
@media print{.pfGuide,.pfGuide *{background:white!important;color:black!important}.pfGuide .pgGrid{display:block}.pfGuide .pgWrap{padding:12pt 0}.pfGuide .pgList{display:block}.pfGuide #planning-prompts{break-before:page}.pfGuide .pgList li{padding-block:8pt}.pfGuide .pgList li::after{content:"";display:block;height:25pt;border-bottom:1px dotted #667}.pfGuide .pgWeek{margin-block:8pt}.pfGuide .pgSteps li{break-inside:avoid}}
${downloadStyles}
</style>`;

export function buildPractitionerGuide(shell, buildInterior) {
  const title = 'EMDR Intensive Planning Guide for Practitioners | Pathfinder';
  const description = 'Plan an EMDR intensive for a veteran. Adapt the number of days after assessment using a five-day example and a fillable practitioner worksheet.';
  const name = 'Planning an EMDR intensive for a veteran';
  const data = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'LearningResource', '@id': guideUrl + '#guide', url: guideUrl, name, description,
      inLanguage: 'en-GB', isAccessibleForFree: true, publisher: provider,
      audience: { '@type': 'Audience', audienceType: 'EMDR-trained practitioners' },
      learningResourceType: 'Practitioner planning guide', datePublished: '2027-01-01',
      teaches: 'Agreeing the number of treatment days at assessment, reviewing each block, planning a weekend break and checking an everyday goal.',
      hasPart: [programmeResource, worksheetResource].map(resource => ({ '@id': resource['@id'] })), citation: [emdria, nice, emdrUk, intensivePerspective, veteranComparison, psytrec, veteranCohort, phaseModel, intensiveModel, intensivePractice, flash, flashResearch] },
    programmeResource, worksheetResource,
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: origin + '/' },
      { '@type': 'ListItem', position: 2, name: 'EMDR intensive therapy', item: origin + '/emdr-intensives/' },
      { '@type': 'ListItem', position: 3, name: 'Practitioner guide', item: guideUrl }
    ] }
  ] };
  const mainInner = `<article class="pfGuide">
    <header class="pgWrap pgGrid">
      <div>
        <p class="pgLabel">Pathfinder Therapy · Practitioner guide</p>
        <h1>${name}</h1>
        <p class="pgLead">A veteran wants to enjoy breakfast with their daughter again. At assessment, agree what would help and how much time to plan together. Your client may need fewer or more than five treatment days. Use this five-day example as a starting point.</p>
        <div class="pfDownloadRow">${download}<small>3 pages · Timetable and example fees · No sign-up</small></div>
        <p><a href="#planning-prompts">Get the worksheet and planning questions</a> &nbsp;·&nbsp; <a href="/emdr-intensives/#timetable">Read the timetable online</a> &nbsp;·&nbsp; <a href="#hybrid">Flash and stabilisation</a> &nbsp;·&nbsp; <a href="#block-review">Review the weekend break</a></p>
      </div>
      <aside class="pgWeek" aria-labelledby="pg-week">
        <h2 id="pg-week">One example · Five days in two blocks</h2>
        <dl>
          <div><dt>Before</dt><dd>Assess suitability and agree a separate preparation appointment.</dd></div>
          <div><dt>Thu–Fri</dt><dd>Map linked memories, begin if ready and plan the break.</dd></div>
          <div><dt>Sat–Sun</dt><dd>Rest. No weekend sessions or scheduled calls.</dd></div>
          <div><dt>Mon–Wed</dt><dd>Review readiness, revisit agreed targets and plan aftercare.</dd></div>
          <div><dt>1–2 weeks later</dt><dd>Review daily life and unfinished work at a weekday appointment.</dd></div>
        </dl>
        <p>The PDF contains a fictional case, a morning and afternoon timetable, breaks and example fees. The planned service is launching soon. Enquiries only.</p>
      </aside>
    </header>
    <section class="pgTint"><div class="pgWrap pgGrid">
      <div><p class="pgLabel">The clinical decisions</p><h2>One everyday goal can involve several memories</h2>
        <p>A tray falls in a café. The veteran watches the door and loses the thread of the conversation. A convoy crash and an alarm on base come to mind. A useful first question is “What would you like to be able to do when the café gets noisy?”</p>
        <p>Before choosing targets, ask how the veteran will recognise a change. Right now, they lose track of the conversation. Next time, they want to stay at the table and hear their daughter’s news. That gives you both something concrete to review.</p>
      </div>
      <ol class="pgSteps">
        <li><h3>Thursday and Friday</h3><p>Map the present trigger, past experiences and preferred future response. If an earlier memory of listening for trouble at home surfaces, explore whether it feels connected. This possible feeder memory can wait. Agree priorities with the client and leave time for closure.</p></li>
        <li><h3>Before the weekend</h3><p>Write down what helps the client settle, who is available while the practice is closed and how to access local urgent support. If the plan depends on weekend contact that you cannot provide, reconsider the dates or format.</p></li>
        <li><h3>Monday to Wednesday</h3><p>Review sleep, current safety, distress and the ability to stay present before deciding what to resume. A change of pace, more preparation or a pause are all options. If the veteran feels ready, invite them to imagine the tray falling at their next breakfast. What would help them turn back to the conversation?</p></li>
      </ol>
    </div></section>
    <section id="hybrid" aria-labelledby="hybrid-title"><div class="pgWrap pgGrid">
      <div><p class="pgLabel">Pathfinder’s hybrid approach</p><h2 id="hybrid-title">How we plan the intensive and the hours around it</h2>
        <p>From <a href="${phaseModel}">Ricky Greenwald’s phase model</a> and <a href="${intensivePractice}">one-to-one intensive work</a>, we draw on preparation, a shared goal and a sequence of memories agreed with the client. We return to the breakfast goal when rehearsing a future situation and again at follow-up.</p>
        <p>The <a href="${intensiveModel}">Trauma Institute &amp; Child Trauma Institute (TICTI) programme</a> includes Flash among the methods available during intensive therapy. TICTI typically works over five consecutive days of up to six hours. Pathfinder’s example splits five weekdays into two blocks with a weekend for rest.</p>
        <p>Ad de Jongh and the <a href="${psytrec}">PSYTREC team</a> inform our use of concentrated days and education about trauma. On Thursday, explore why a falling tray might set off a sense of danger. If the veteran wishes, include movement adapted to their mobility within clinical time. Keep breaks and lunch free.</p>
        <p>PSYTREC combines EMDR with prolonged exposure, physical activity and psychoeducation across a team of therapists. <a href="${veteranCohort}">Reij and colleagues studied that combination</a>. Their findings cannot establish the effects of Pathfinder’s individual five-day plan. No endorsement is implied.</p>
      </div>
      <ol class="pgSteps">
        <li><h3>Friday · Flash within the intensive</h3><p>The <a href="${flash}">Flash Technique</a> is part of the intensive and included in the day fee. Friday is one example. Review the choice of method with the client throughout both blocks. A trained practitioner can discuss it for the agreed target, explain possible distress and alternatives, and seek informed consent. Check the client’s response and allow for closure. The client can decline or stop.</p>
        <p>Flash is memory work. A stabilisation hour can focus entirely on staying present. <a href="${flashResearch}">Early research on Flash with workshop participants</a> leaves its added benefit in this veteran programme uncertain.</p></li>
        <li><h3>Monday · Change the plan if needed</h3><p>If the veteran reports poor sleep and feeling disconnected, review safety and support first. They may prefer to postpone the block, use a separate 60-minute weekday appointment for stabilisation and reassess before setting new dates.</p></li>
        <li><h3>Before, between or after blocks</h3><p>Agree what each extra hour is for and when to review it. Options include returning to intensive work, weekly therapy or a pause. These hours sit outside the example preparation and follow-up appointments. Confirm any extra fee in advance.</p></li>
      </ol>
    </div></section>
    <section class="pgWrap" id="planning-prompts" aria-labelledby="pg-plan">
      <p class="pgLabel">Reusable planning questions</p><h2 id="pg-plan">What would you change for your client?</h2>
      <p>Map the client’s goals, linked targets and feeder memories. Fill in the mornings and afternoons you agree together. Leave unused days blank. For a longer programme, use a fresh worksheet for the next block and mark the agreed weekdays. Plan rest, weekend support and follow-up around the actual dates. Studio can schedule up to seven treatment days per intensive. <a href="/emdr-intensives/#programme-length">See an example of three blocks</a>.</p>
      <div class="pfDownloadRow">${worksheetDownload}<small>1 A4 page · Fillable or printable · No prices or sign-up</small></div>
      <p>For trained EMDR practitioners. Leave identifying details off the worksheet and keep them in your secure clinical record. You can also use these questions in supervision.</p>
      <ol class="pgList">
        <li><strong>1. Suitability and consent</strong>Why consider an intensive now? What would make weekly sessions, further preparation or a different approach more appropriate?</li>
        <li><strong>2. Goals and targets</strong>Which everyday activity matters to the client? Which past events and present triggers might be linked? How would the client like to respond next time? Agree which target comes first and what can wait.</li>
        <li><strong>3. Time and fees</strong>How many treatment days fit the assessment? How much time is realistic each day, including breaks and closure? Is Flash appropriate and agreed? Would separate stabilisation hours help?</li>
        <li><strong>4. Changing course</strong>What signals mean slow down or stop? If another memory emerges, how will you decide together whether to follow it, stay with the current target or defer it?</li>
        <li><strong>5. Between blocks</strong>Review the goal and support available before each block. What would lead you to finish, pause or continue? A new target alone needn’t extend the programme. Agree additional weekday dates and the revised total in writing before extending it.</li>
        <li><strong>6. Follow-up</strong>How did the next breakfast compare with the starting point? If the veteran hasn’t tried it yet, how does it feel to imagine it? Agree next steps and ask permission before involving others in ongoing care.</li>
      </ol>
    </section>
    <section class="pgTint" id="block-review" aria-labelledby="block-review-title"><div class="pgWrap pgGrid">
      <div><p class="pgLabel">Worked example · Friday to Monday</p><h2 id="block-review-title">What should carry over the weekend?</h2>
        <p>In this fictional example, the veteran and therapist agree to leave the alarm memory for a later conversation. On Friday they make two short records for different purposes.</p>
        <p>The client takes away a support plan in their own words. The practitioner records unfinished work and the decisions to revisit on Monday in the secure clinical record.</p>
      </div>
      <ol class="pgSteps">
        <li><h3>Friday · Client’s plan</h3><p>“If I’m on edge after a sudden noise, what usually helps? Who is actually available this weekend? Where can I find local urgent support?” Agree answers together before leaving.</p></li>
        <li><h3>Friday · Practitioner’s note</h3><p>“We paused work on the convoy memory. The client would like to return to the café goal. We agreed to leave the alarm for now.” Record what the client chose and what remains open.</p></li>
        <li><h3>Monday · Review together</h3><p>“What did you notice over the weekend? What would make today manageable?” Decide together whether to continue, change the focus or postpone the next block.</p></li>
      </ol>
    </div></section>
    <section><div class="pgWrap pgGrid pgSource">
      <div><h2>Adapting the hours</h2>
        <p>Our Lisbon illustration allows five clinical hours a day. The online illustration allows four for an existing client when suitable. Both include check-ins and closure. Two 15-minute breaks and an hour for lunch sit outside the fee.</p>
        <p>For a UK online client, five days of 5½ hours plus two one-hour appointments reserve 29½ hours in the diary. Of those, 22 hours are clinical time, including preparation and review. <a href="/emdr-intensives/#time-away">Compare two, three and five days across the three settings</a> and <a href="/emdr-intensives/#five-price">check the example fees</a>.</p>
        <p>For online work, agree privacy, the client’s location, local support and a plan for a lost connection. See the <a href="https://pathfindertherapy.org.uk/emdr-intensives#practitioners">UK veteran example and funding arrangements</a>.</p>
      </div>
      <div><h2>Using the model responsibly</h2>
        <p>Pathfinder Therapy developed this illustration drawing on Larisa A. Traga’s EMDR intensives training. The timings and prices are Pathfinder’s choices. Use your training, supervision and local guidance when considering the format. The five-day timetable is a planning example and has not been validated as a treatment protocol.</p>
        <p><a href="${emdria}">EMDRIA describes the eight phases of EMDR</a>, including preparation, closure and re-evaluation. In the UK, the recommendations on when to offer or consider EMDR for adults in <a href="${nice}">NICE NG116, sections 1.6.18–1.6.19</a> cover non-combat-related trauma. A veteran’s service history alone does not determine the nature of their trauma.</p>
        <p>In <a href="${intensivePerspective}">her guest article for EMDRIA on planning intensives</a>, Renee Eddy discusses how the client’s goal can guide the choice of memories, preparation for future situations and support afterwards.</p>
        <p><a href="${veteranComparison}">E. C. Hurley’s 2018 study</a> compared records from 30 veterans who received weekly EMDR or twice-daily EMDR over ten days. It did not test this five-day plan or establish which format is better.</p>
        <p>For a client-facing explanation, see <a href="${emdrUk}">EMDR Association UK’s guide to the basics</a> and <a href="/emdr-intensives/#weekly">Pathfinder’s comparison with weekly EMDR</a>.</p>
      </div>
    </div></section>
  </article>`;
  return buildInterior(shell, {
    title, description, canonical: guideUrl, mainInner,
    schema: guideStyle + '<script type="application/ld+json">' + JSON.stringify(data) + '</script>'
  }).replace(/<link\b(?=[^>]*rel="preload")(?=[^>]*as="image")[^>]*>/g, '');
}
