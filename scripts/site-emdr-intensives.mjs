import { guideRoute, guideUrl, download, downloadStyles, programmePdf, programmeResource, worksheetPdf, worksheetResource, emdrUk, nice } from './site-emdr-practitioner.mjs';

const origin = 'https://www.pathfindertherapy.com';
export const intensiveRoute = '/emdr-intensives/';
export const intensiveUrl = origin + intensiveRoute;
export const enquiry = 'https://booking.pathfindertherapy.com/book/enquiry';

// Clinical time only. A day is the booking unit. Keep public fees and structured data in sync.
const portugalHourly = 95 * 60 / 50;
export const intensiveDays = [
  { label: 'Lisbon', delivery: 'In person', country: 'PT', hours: 5, currency: 'EUR', hourly: portugalHourly },
  { label: 'Portugal', delivery: 'Online', country: 'PT', hours: 4, currency: 'EUR', hourly: portugalHourly },
  { label: 'UK', delivery: 'Online only', country: 'GB', hours: 4, currency: 'GBP', hourly: 80 }
].map(day => {
  const amount = day.hours * day.hourly;
  const appointment = day.country === 'PT' ? 95 : 80;
  const symbol = day.currency === 'EUR' ? '€' : '£';
  const price = value => symbol + value.toLocaleString('en-GB');
  const examples = [1, 2, 3].map(count => price(count * amount + 2 * appointment));
  return { ...day, fee: price(amount), examples, blockFee: price(5 * amount),
    appointmentMinutes: day.country === 'PT' ? 50 : 60,
    appointments: price(2 * appointment), blockTotal: price(5 * amount + 2 * appointment) };
});

export function intensiveFeeRows() {
  return intensiveDays.map(day =>
    `<tr><th scope="row"><a href="${intensiveRoute}#fees">EMDR intensive · ${day.label}${day.delivery.startsWith('Online') ? ' online' : ''}</a></th><td>Full day</td><td>${day.fee}</td></tr>`
  ).join('\n');
}

// Pathfinder example times. The four therapy periods include check-ins and closure.
export const timetableSlots = [
  ['09:30–10:45', '10:00–11:00', 0],
  ['10:45–11:00', '11:00–11:15', 'Morning break · 15 minutes'],
  ['11:00–12:15', '11:15–12:15', 1],
  ['12:15–13:15', '12:15–13:15', 'Lunch · 1 hour'],
  ['13:15–14:30', '13:15–14:15', 2],
  ['14:30–14:45', '14:15–14:30', 'Afternoon break · 15 minutes'],
  ['14:45–16:00', '14:30–15:30', 3]
];

// Time to protect in the diary differs from billable time. Derive the span from
// the published first and last appointments so it includes both breaks and lunch.
function diaryRows() {
  const minute = clock => {
    const [h, m] = clock.split(':').map(Number);
    return h * 60 + m;
  };
  const duration = minutes => Math.floor(minutes / 60) + 'h' + (minutes % 60 ? ' ' + (minutes % 60) + 'm' : '');
  return intensiveDays.map(day => {
    const column = day.delivery === 'In person' ? 0 : 1;
    const start = timetableSlots[0][column].split('–')[0];
    const end = timetableSlots.at(-1)[column].split('–')[1];
    const span = minute(end) - minute(start);
    const times = [2, 3, 5].map(n => '<td>' + duration(n * span + 2 * day.appointmentMinutes) + '</td>');
    return `<tr><th scope="row">${day.label}<small>${day.delivery}</small></th>${times.join('')}</tr>`;
  }).join('');
}

export const veteranTimetable = [
  {
    weekday: 'Thursday', title: 'Agree where to start',
    activities: [
      'Check how the veteran is feeling. Explore why a falling tray can signal danger and why breakfast matters.',
      'Map the convoy crash, the alarm on base and the sound of the tray. Practise a signal to pause and ways to settle.',
      'If the veteran feels ready, begin EMDR with the convoy memory in short stages. Check in between them.',
      'Review what came up, return attention to the room and agree what would help this evening.'
    ]
  },
  {
    weekday: 'Friday', title: 'Revisit the convoy memory',
    activities: [
      'Check sleep and how the crash feels today. An earlier memory of listening for trouble at home comes to mind.',
      'Explore how this possible feeder memory connects to feeling on guard. Choose together what to work on next.',
      'If the veteran agrees, the therapist can use the Flash Technique with the chosen memory. Check how it feels now.',
      'Draw together the first two days. Settle, note where to resume and write down who to contact during the break.'
    ]
  },
  {
    weekday: 'Monday', title: 'Pick up after the rest days',
    activities: [
      'Review sleep, energy and any reactions to sudden sounds over the break. Decide whether to restart today.',
      'Practise what helped the veteran feel present. Revisit the plan for the convoy, the alarm and the earlier memory.',
      'Return to an unfinished memory if agreed. If more preparation would help, use this time for that instead.',
      'Check what feels different and what still feels close. Leave time to settle and plan a quiet evening.'
    ]
  },
  {
    weekday: 'Tuesday', title: 'Work on the alarm and the café noise',
    activities: [
      'Review the night. Check whether the alarm on base still brings up a need to scan the room for danger.',
      'If the veteran chooses, work on the alarm memory in short stages. Slow down and settle before lunch.',
      'Notice what happens when the veteran thinks of the tray clattering. Decide whether to work on that sound today.',
      'Review which memories still need attention. Agree what to leave for tomorrow and finish with time to settle.'
    ]
  },
  {
    weekday: 'Wednesday', title: 'Picture the next breakfast',
    activities: [
      'Check how the veteran feels. Revisit the original goal and choose any remaining work that feels manageable.',
      'Return to an agreed target if there is time to finish comfortably. Otherwise, review what has changed so far.',
      'If ready, imagine the next café visit, hearing a sudden noise and returning to the conversation with their daughter.',
      'Settle, note unfinished work and agree the aftercare plan, support contacts and follow-up in one to two weeks.'
    ]
  }
];

function buildVeteranTimetable() {
  const days = veteranTimetable.map(({ weekday, title, activities }, i) => {
    const rows = timetableSlots.map(([lisbon, online, slot]) => {
      const pause = typeof slot === 'string';
      return `<div class="pfSlot${pause ? ' pfPause' : ''}">
        <dt><span><small>Lisbon</small>${lisbon}</span><span><small>Online</small>${online}</span></dt>
        <dd>${pause ? slot : activities[slot]}</dd>
      </div>`;
    }).join('');
    const rest = i === 1 ? `<div class="pfTimetableRest"><strong>Saturday and Sunday · Two rest days</strong>
      <p>No weekend appointments or scheduled calls. The veteran has a written support plan and can make a note of anything they want to bring back on Monday.</p></div>` : '';
    return `<details class="pfTimeDay"${i === 0 ? ' open' : ''}>
      <summary><span>Day ${i + 1} · ${weekday}</span> ${title}</summary>
      <div class="pfSlotHead" aria-hidden="true"><span>Lisbon · In person</span><span>Online · UK or Portugal</span><span>Focus of the session</span></div>
      <dl>${rows}</dl>
    </details>${rest}`;
  }).join('');
  return `<div id="timetable" class="pfTimetable">
    <h3>Example five-day EMDR timetable</h3>
    <p class="fiveLead">Open each day to see the morning and afternoon plan. These are example local times. In Lisbon we allow five clinical hours from <strong>09:30–16:00</strong>. Online we allow four from <strong>10:00–15:30</strong> for an existing client where that pace is suitable.</p>
    <p class="fiveLead">We leave time to settle before lunch and at the end of each day. You can take extra breaks, slow down or stop. We review the plan together each morning.</p>
    <div class="pfTimeList">${days}</div>
  </div>`;
}

const styles = `<style id="pf-intensive-style">
.pfDay{background:var(--studio-bg);color:var(--studio-copy);font:400 16px/1.65 var(--pf-font-sans)}
.pfDay *{box-sizing:border-box}
.pfDay :is(h1,h2,h3,p,ol,figure,table){margin:0}
.pfDay :is(h1,h2,h3){color:var(--studio-white);font-weight:600;line-height:1.14;text-wrap:balance}
.pfDay h1{max-width:15ch;font-size:clamp(42px,5vw,68px);letter-spacing:-.055em}
.pfDay h2{font-size:clamp(29px,3.1vw,42px);letter-spacing:-.043em}
.pfDay h3{font-size:21px;letter-spacing:-.024em}
.pfDay p{font-size:16px;line-height:1.66;color:inherit}
.pfDay p+p,.pfDay h2+p{margin-top:15px}
.pfDay a{color:var(--studio-accent);text-decoration:underline;text-underline-offset:4px}
.pfDay a:hover{color:var(--studio-white)}
.pfDay a:focus-visible{outline:3px solid var(--studio-accent);outline-offset:5px}
.pfDay .dayLabel{margin:0 0 14px;color:var(--studio-accent);font-size:11px;letter-spacing:.15em;font-weight:650;text-transform:uppercase}
.pfDay .dayWrap{max-width:var(--pf-content-width,1180px);padding:clamp(38px,5vw,68px) var(--pf-gutter,28px);margin:auto}
.pfDay .dayHero{position:relative;isolation:isolate;overflow:hidden;background:var(--studio-deep)}
.pfDay .dayHero::before,.pfDay .dayHero::after{content:"";position:absolute;inset:0;z-index:-1}
.pfDay .dayHero::before{left:30%;background:url("/assets/images/pathfinder-brand-terrain.jpg") center 42% / cover no-repeat;filter:grayscale(.15) sepia(.28) hue-rotate(161deg) saturate(1.55)}
.pfDay .dayHero::after{background:linear-gradient(90deg,#030a15 30%,#030a15ed 40%,#030a1500 71%),linear-gradient(0deg,#030a1590,transparent 55%)}
.pfDay .dayHero .dayWrap{padding-block:clamp(55px,6vw,90px)}
.pfDay .dayLead{max-width:min(27em,50vw);margin:20px 0 0;font-size:clamp(18px,1.6vw,21px);line-height:1.55;color:var(--studio-white)}
.pfDay .dayActions{display:flex;align-items:center;gap:14px 25px;flex-wrap:wrap;margin-top:25px}
.pfDay .dayActions a{display:inline-flex;justify-content:center;align-items:center;min-height:48px;font-weight:600;font-size:15px;gap:14px}
.pfDay .daySections{display:flex;flex-wrap:wrap;gap:6px 22px;align-items:center;margin-top:18px}
.pfDay .daySections a{display:inline-flex;align-items:center;min-height:44px;font-size:15px}
.pfDay .daySections a:focus-visible{outline-offset:2px}
.pfDay .dayAgenda h3+p{margin-top:8px}
.pfDay summary:focus-visible{outline:2px solid var(--studio-accent);outline-offset:3px}
.pfDay a.dayEnquire{background:var(--studio-primary);padding:12px 22px;border-radius:10px;color:var(--studio-ink);text-decoration:none}
.pfDay a.dayEnquire:hover{background:var(--studio-white)}
.pfDay .dayPair{display:grid;grid-template-columns:minmax(0,.88fr) minmax(0,1.12fr);gap:clamp(30px,6vw,92px)}
.pfDay .dayTint{background:var(--studio-panel);border-block:1px solid var(--studio-line)}
.pfDay .dayRates{width:100%;border-collapse:collapse;text-align:left;font-variant-numeric:tabular-nums;line-height:1.35}
.pfDay .dayRates :is(th,td){padding:14px 5px;border-bottom:1px solid #36516b;font-size:16px}
.pfDay .dayRates th:first-child{padding-left:0}
.pfDay .dayRates tr>:not(:first-child){text-align:right}
.pfDay .dayRates tr>:last-child{padding-right:0}
.pfDay .dayRates thead th{padding-top:0;font-size:13px;font-weight:550;color:var(--studio-muted)}
.pfDay .dayRates tbody th{font-weight:550;color:var(--studio-white)}
.pfDay .dayRates small{display:block;font-size:14px;color:var(--studio-copy);font-weight:400;margin-top:3px}
.pfDay .dayRates tr>:nth-child(3){color:var(--studio-accent);font-weight:650}
.pfDay .dayRates td{font-size:clamp(16px,1.65vw,20px);letter-spacing:-.025em}
.pfDay .dayNote{font-size:14px;color:var(--studio-muted);margin-top:14px}
.pfDay .dayExample{border-left:3px solid var(--studio-accent);padding-left:20px;margin-top:18px}
.pfDay .daySteps{list-style:none;padding:0 0 0 6px}
.pfDay .daySteps li{list-style:none;border-left:1px solid #36516b;position:relative;padding:0 0 27px 27px}
.pfDay .daySteps li:last-child{border-color:transparent;padding-bottom:0}
.pfDay .daySteps li::before{content:"";position:absolute;left:-6px;top:6px;width:11px;height:11px;background:var(--studio-accent);border-radius:50%;box-shadow:0 0 0 5px #0e2438}
.pfDay .daySteps p,.pfDay .dayAgenda p{margin-top:6px}
.pfDay .dayAgenda h3:not(:first-child),.pfDay p+.dayAgenda,.pfDay .dayAgenda+p{margin-top:22px}
.pfDay .dayQuestions{border-top:1px solid #36516b}
.pfDay details{border-bottom:1px solid #36516b}
.pfDay summary{padding:17px 0;font-size:17px;line-height:1.5;font-weight:550;color:var(--studio-white);cursor:pointer}
.pfDay summary::marker{color:var(--studio-accent)}
.pfDay details p{margin:0 0 20px}
.pfDay .dayEnd{max-width:740px;text-align:center}
.pfDay .dayEnd .dayActions{justify-content:center}
.pfDay :is(#weekly,#programme-length,#trauma,#online,#hybrid,#five-day,#fees,#five-price,#time-away,#complex-trauma,#day-fit){scroll-margin-top:110px}
.pfDay .fiveLead{max-width:54em;margin-top:16px}
.pfDay .fiveWeek{display:grid;grid-template-columns:2fr 2fr 3fr;gap:8px;margin:25px 0 35px}
.pfDay .fiveWeek div{border-top:3px solid var(--studio-accent);padding:12px 13px;background:var(--studio-panel)}
.pfDay .fiveWeek b{display:block;color:var(--studio-white);font-weight:600;line-height:1.35}
.pfDay .fiveWeek span{display:block;font-size:14px;margin-top:3px}
.pfDay .fiveWeek .fiveRest{background:transparent;border-color:#52677d}
.pfDay .fivePrice{margin-top:0}
.pfDay .pfTimetable{scroll-margin-top:110px;margin:0 0 clamp(35px,4vw,60px)}
.pfDay .pfTimetable h3{font-size:clamp(25px,2.5vw,34px)}
.pfDay .pfTimeList{margin-top:25px;border-top:1px solid #36516b;--slot-width:clamp(148px,16vw,190px)}
.pfDay .pfTimeDay summary{padding:19px 6px;font-size:clamp(17px,1.5vw,20px)}
.pfDay .pfTimeDay summary span{display:inline-block;min-width:clamp(175px,20vw,235px);font-weight:600;color:var(--studio-accent)}
.pfDay .pfTimeDay summary:hover,.pfDay .pfTimeDay[open] summary{background:var(--studio-panel)}
.pfDay .pfTimeDay summary:focus-visible{outline:2px solid var(--studio-accent);outline-offset:3px}
.pfDay .pfTimeDay dl,.pfDay .pfTimeDay dd{margin:0}
.pfDay .pfTimeDay dl{padding-bottom:14px}
.pfDay .pfSlotHead,.pfDay .pfSlot,.pfDay .pfSlot dt{display:grid;align-items:baseline}
.pfDay .pfSlotHead,.pfDay .pfSlot{padding:13px 14px;gap:12px;grid-template-columns:var(--slot-width) var(--slot-width) minmax(0,1fr);border-top:1px solid var(--studio-line)}
.pfDay .pfSlotHead{color:var(--studio-muted);font-size:13px;font-weight:550}
.pfDay .pfSlot dt{grid-column:span 2;grid-template-columns:1fr 1fr;gap:12px;color:var(--studio-white);font-weight:550;font-variant-numeric:tabular-nums}
.pfDay .pfSlot dt small{position:absolute;clip-path:inset(50%);height:1px;width:1px;overflow:hidden}
.pfDay .pfSlot dd{line-height:1.5}
.pfDay .pfPause{background:var(--studio-panel);padding-block:9px}
.pfDay .pfPause dd{color:var(--studio-accent);font-weight:550}
.pfDay .pfTimetableRest{margin:22px 0;border-left:3px solid var(--studio-accent);padding:0 18px}
.pfDay .pfTimetableRest strong{color:var(--studio-white)}
.pfDay .pfTimetableRest p{margin-top:5px}
@media(max-width:750px){
 .pfDay .pfTimeDay summary{padding:14px 8px 14px 25px;text-indent:-19px}
 .pfDay .pfTimeDay summary span{display:inline;text-indent:0}
 .pfDay .pfTimeDay summary span::after{content:"";display:block;height:3px}
 .pfDay .pfSlotHead{display:none}
 .pfDay .pfSlot{grid-template-columns:1fr;align-items:start;padding:13px 7px;gap:6px}
 .pfDay .pfSlot dt{grid-column:auto;gap:6px;font-size:clamp(14px,4.1vw,16px)}
 .pfDay .pfSlot dt small{display:block;position:static;clip-path:none;height:auto;width:auto;color:var(--studio-muted);font-size:12px;font-weight:450}
 .pfDay .pfSlot dd{font-size:15px}
}

.pfDay .fivePrice table{margin-top:17px}
.pfDay .fivePrice tr>:nth-child(3){color:inherit;font-weight:400}
.pfDay .fivePrice tr>:last-child{color:var(--studio-accent);font-weight:650}
.pfDay .dayDiary .dayRates td{font-size:16px;white-space:nowrap;color:var(--studio-white);font-weight:500}
.pfDay .dayDiary .dayRates thead th{white-space:nowrap}
.pfDay .daySteps .restPoint::before{background:var(--studio-bg);border:2px solid #87a4c0;box-sizing:border-box}
.pfDay .fiveStory h3+p{margin-top:9px}
@media(max-width:660px){
 .pfDay .fiveWeek{grid-template-columns:1fr 1fr 1fr;gap:4px;margin:20px 0 30px}
 .pfDay .fiveWeek div{padding:10px 4px;text-align:center}
 .pfDay .fiveWeek b{font-size:14px}
 .pfDay .fiveWeek span{font-size:12px}
 .pfDay .fivePrice .dayRates td{font-size:clamp(13px,3.7vw,17px)}
}
@media(max-width:850px){
 .pfDay .dayLead{max-width:34em}
 .pfDay .dayPair{grid-template-columns:1fr;gap:28px}
 .pfDay .dayHero::before{inset:0 0 auto;height:clamp(190px,49vw,310px);background-position:55% 40%}
 .pfDay .dayHero::after{background:linear-gradient(0deg,#030a15,transparent 75%);bottom:auto;height:clamp(190px,49vw,310px)}
 .pfDay .dayHero .dayWrap{padding-block:clamp(165px,42vw,265px) 35px}
}
@media(max-width:530px){
 .pfDay h1{font-size:clamp(32px,9.3vw,44px)}
 .pfDay .dayActions{gap:8px 16px}
 .pfDay .dayActions a{width:100%}
 .pfDay .dayRates :is(th,td){font-size:15px}
 .pfDay .dayRates td{font-size:clamp(13px,4vw,17px)}
 .pfDay .dayRates :is(th,td){padding-inline:3px}
 .pfDay .dayRates small{font-size:12px}
 .pfDay .dayRates thead th{font-size:12px}
 .pfDay .dayRates td{white-space:nowrap}
 .pfDay .dayDiary .dayRates td{font-size:clamp(12px,3.6vw,15px)}
 .pfDay .daySections{gap:0 18px}
 .pfDay .daySections a{font-size:14px}
}
${downloadStyles}
</style>`;

export function buildIntensivePage(shell, buildInterior) {
  const title = 'EMDR Intensive Therapy in Lisbon and Online | Pathfinder';
  const description = 'EMDR intensive therapy in Lisbon and online in Portugal and the UK. See how assessment guides the number of days, fees and a five-day veteran example. Launching soon.';
  const service = {
    '@context': 'https://schema.org', '@type': 'Service', '@id': intensiveUrl + '#service',
    name: 'EMDR intensive therapy in Lisbon and online', serviceType: 'EMDR intensive therapy',
    url: intensiveUrl, description, provider: { '@id': origin + '/about/#brent-kelly' },
    areaServed: ['Portugal', 'United Kingdom'],
    audience: { '@type': 'Audience', audienceType: 'Veterans and other adults' }
  };
  const page = {
    '@context': 'https://schema.org', '@type': 'WebPage', '@id': intensiveUrl + '#page',
    name: title, url: intensiveUrl, inLanguage: 'en-GB', description, mainEntity: { '@id': service['@id'] },
    citation: [nice, emdrUk], relatedLink: [guideUrl, programmeResource.url, worksheetResource.url],
    hasPart: [
      ['weekly', 'Weekly EMDR or an intensive?'], ['programme-length', 'How assessment guides the number of treatment days'], ['trauma', 'PTSD and complex trauma'],
      ['fees', 'Day rates and worked examples'], ['time-away', 'Time to set aside for treatment and follow-up'],
      ['hybrid', 'Flash during intensive days and extra support between blocks'],
      ['five-day', 'A five-day veteran example'], ['online', 'Online EMDR intensives in the UK and Portugal']
    ].map(([anchor, name]) => ({ '@type': 'WebPageElement', name, url: intensiveUrl + '#' + anchor }))
  };
  const rows = intensiveDays.map(day =>
    `<tr><th scope="row">${day.label}<small>${day.delivery}</small><small>${day.fee} / ${day.hours} hrs</small></th>${day.examples.map(total => '<td>' + total + '</td>').join('')}</tr>`
  ).join('');
  const fiveRows = intensiveDays.map(day =>
    `<tr><th scope="row">${day.label}<small>${day.delivery}</small></th><td>${day.blockFee}</td><td>${day.appointments}</td><td>${day.blockTotal}</td></tr>`
  ).join('');
  const mainInner = `<article class="pfDay">
    <header class="dayHero"><div class="dayWrap">
      <p class="dayLabel">Launching soon · Lisbon and online</p>
      <h1>EMDR intensive therapy</h1>
      <p class="dayLead">An EMDR intensive brings therapy sessions together over one or more days. At assessment, we discuss what you want to change in everyday life and agree whether this pace suits you. Your plan may involve <strong>fewer or more than five treatment days</strong>.</p>
      <nav class="dayActions" aria-label="EMDR intensive overview"><a class="dayEnquire" href="#weekly">Compare with weekly EMDR <span aria-hidden="true">↓</span></a><a href="#five-day">Five-day veteran example</a><a href="#fees">See planned fees <span aria-hidden="true">↓</span></a></nav>
      <p class="dayNote">You can ask questions now. Intensive bookings haven’t opened yet.<br><a href="${programmePdf}" download type="application/pdf">Download the five-day veteran example (PDF)</a><br><a href="${guideRoute}">Guide for EMDR practitioners</a></p>
    </div></header>
    <section class="dayTint" aria-labelledby="weekly"><div class="dayWrap dayPair">
      <div><p class="dayLabel">Choosing a pace</p><h2 id="weekly">Weekly EMDR or an intensive?</h2>
      <p>Eye movement desensitisation and reprocessing (EMDR) is a way of working with distressing memories. With your therapist, you briefly bring a memory to mind while following a movement or noticing alternating taps.</p>
      <p><a href="/about/#brent-kelly">Brent Kelly</a> is a psychotherapist and veteran. He will talk with you about what you want to change, what helps you feel steady and who can support you afterwards.</p>
      <nav class="daySections" aria-label="Planning an intensive">
        <a href="#programme-length">How many days?</a><a href="#trauma">PTSD and complex trauma</a><a href="#online">Joining online</a>
        <a href="#hybrid">Flash and extra support</a><a href="#time-away">Time to set aside</a><a href="#timetable">Daily timetable</a>
      </nav></div>
      <div class="dayAgenda">
        <h3>Weekly appointments</h3><p>Our <a href="/therapy/emdr/">standard EMDR sessions</a> last 50 minutes in Portugal or 60 minutes online in the UK. A week between sessions gives you time to notice changes in everyday life and talk them through next time.</p>
        <h3>Consecutive treatment days</h3><p>We usually plan two or three days at a time. Each day includes five clinical hours in Lisbon or four online in the UK and Portugal, plus breaks and an hour for lunch. Allow at least seven calendar days for preparation, treatment, rest and follow-up.</p>
        <p>We assess suitability together. You can pause or stop at any point. Working on consecutive days does not guarantee faster progress.</p>
      </div>
    </div></section>
    <section class="dayWrap dayPair" aria-labelledby="trauma">
      <div><p class="dayLabel">Trauma therapy</p><h2 id="trauma">Could an intensive fit my trauma therapy?</h2>
        <p>Imagine you’ve stopped driving past a junction after a collision. A starting point might be “I want to take my usual route to work again.” That gives you and your therapist something concrete to check at follow-up.</p>
        <p>How do you usually feel the evening after a difficult conversation? If you need several days to settle, tell your therapist. That may change how much time you plan between appointments.</p>
      </div>
      <div class="dayAgenda">
        <h3>What if I have PTSD?</h3>
        <p>The <a href="/ptsd-self-test/">PTSD self-test for adults</a> can help you put words to what you’ve noticed in the past month. It cannot diagnose PTSD or decide whether an intensive would suit you.</p>
        <p><a href="${nice}">NICE guidance on post-traumatic stress disorder (PTSD)</a> covers non-combat-related trauma in its recommendations on when to offer or consider EMDR for adults (NG116, 1.6.18–1.6.19). A veteran may be asking for help with something that happened during service or in civilian life. We start by asking which experience is affecting you now.</p>
        <p>The five-day timetable below is Pathfinder’s illustration. NICE does not prescribe this schedule.</p>
        <h3 id="complex-trauma">What changes with complex trauma?</h3>
        <p>When several experiences feel connected, you may want to start with one present difficulty. We discuss what helps you feel safe, what can wait and whether to allow more preparation or continue weekly. There’s no expectation that you’ll cover your whole history in a block.</p>
        <p>Read <a href="${emdrUk}">EMDR Association UK’s introduction to EMDR</a> or explore <a href="/knowledge-library/what-is-trauma-therapy/">what trauma therapy can involve</a>.</p>
      </div>
    </section>
    <section class="dayTint" aria-labelledby="week-plan"><div class="dayWrap dayPair">
      <div><p class="dayLabel">A veteran’s example · Two days in Lisbon</p><h2 id="week-plan">What would you like to do again?</h2>
      <p>Imagine a veteran meeting their daughter for breakfast. A tray crashes to the floor. Suddenly they’re watching the door and can barely follow what she’s saying.</p>
      <p class="dayExample">Their goal might be as simple as staying for breakfast and hearing how her week went.</p>
      <div class="dayAgenda"><h3>Can we work on more than one memory?</h3>
      <p>Yes. In EMDR, a memory or trigger you choose to work on is called a <strong>target</strong>. For this veteran the noise might bring back several incidents during service, each with the same feeling of needing to stay alert.</p>
      <p>Other experiences can come to mind as you work. Therapists sometimes call earlier memories that add to today’s distress <strong>feeder memories</strong>. Together we decide which to work on next and which to leave for later. You don’t need to identify them all in advance.</p></div>
      <p><a href="/knowledge-library/veterans-and-trauma/">Brent on military service and the return to civilian life</a></p></div>
      <ol class="daySteps">
        <li><h3>Before the block · Preparation</h3><p>After assessment, we use a separate appointment to agree goals, practise ways to settle and plan support between days.</p></li>
        <li><h3>Day 1 · Map the memories and begin</h3><p>In the morning we explore what happens in the café, what it brings back and where to start. In the afternoon, if you feel ready, we begin EMDR. We leave time to settle and agree a plan for the evening.</p></li>
        <li><h3>Day 2 · Review and continue</h3><p>We check how the night went and revisit yesterday’s work. If another memory surfaced, we decide together how it fits. In the afternoon we draw the work together, consider the next visit to the café and agree what still needs attention.</p></li>
        <li><h3>Afterwards · Time to rest</h3><p>Keep the first day or two as quiet as you can. We agree who to contact if things feel difficult and when we’ll check in.</p></li>
        <li><h3>Follow-up · One to two weeks later</h3><p>What happens around sudden noises now? Can you stay with the conversation? We review the original goal, any remaining difficulties and what support might help next.</p></li>
      </ol>
    </div></section>
    <section aria-labelledby="programme-length"><div class="dayWrap dayPair">
      <div><p class="dayLabel">Choosing the length</p><h2 id="programme-length">How many days of EMDR will I need?</h2>
      <p>Five days is one example. You and your therapist agree a starting plan after looking at your goals, how the memories affect you now, how you feel between appointments and what support you have at home.</p>
      <p>One day may suit a specific difficulty. A longer programme usually runs in blocks of two or three weekdays, with time to rest between them. We review the pace each morning and the plan before each new block.</p>
      <p>Three consecutive days in Lisbon give us fifteen clinical hours. Two days give us ten. These hours include preparation, check-ins and time to settle.</p></div>
      <div class="dayAgenda">
        <h3>Could we plan more than five days?</h3>
        <p>Yes. We can plan a longer programme at assessment or agree another block later. Studio can schedule up to seven treatment days per intensive. A seven-day plan can run Thursday and Friday, Monday to Wednesday, then Monday and Tuesday the following week. Both weekends are free.</p>
        <p>For example, the veteran may feel able to stay at breakfast but still struggle when an alarm sounds. Together we can decide whether to work on that next, return to weekly therapy or pause.</p>
        <p>A new memory coming to mind doesn’t automatically mean another day. There’s no fixed number of memories to get through.</p>
        <h3>How would the cost change?</h3>
        <p>We use the <a href="#fees">day rate</a> for each agreed treatment day. Before booking more days, we agree the new weekday dates and revised total with you in writing. See the <a href="#five-day">five-day veteran example</a> for one possible timetable.</p>
      </div>
    </div></section>
    <section id="hybrid" class="dayTint" aria-labelledby="hybrid-title"><div class="dayWrap dayPair">
      <div><p class="dayLabel">Pathfinder’s hybrid approach</p><h2 id="hybrid-title">How does Flash fit into an intensive?</h2>
        <p>The <strong>Flash Technique is part of the intensive</strong>. Your day fee covers Flash within booked hours. You and your therapist can decide together whether and when to use it on any treatment day. You can decline or stop at any time.</p>
        <p>For example, the sound of the crash may still feel overwhelming on Friday. A therapist trained in Flash can explain how it works and ask for your informed consent. The aim is to ease the distress linked to that memory while you focus on something engaging. We check together how you feel afterwards.</p>
        <p>Flash involves memory work and can bring up difficult feelings. We can also spend time helping you feel steady without going into the memory.</p>
      </div>
      <div class="dayAgenda">
        <h3>What if I need more support?</h3>
        <p>We can combine intensive days with one or more <strong>60-minute stabilisation sessions</strong> on weekdays before, between or after blocks. You might use that hour to practise feeling present, identify early signs of distress or plan support at home.</p>
        <h3>What if I’m not ready on Monday?</h3>
        <p>If you’ve barely slept or feel disconnected, we can postpone the next block and agree an hour of support. We’ll review whether to set new dates, move to weekly sessions or pause. Weekends stay free.</p>
        <p>These extra hours are separate from preparation and follow-up. We agree any additional fee in advance. <a href="#fees">See what the examples include</a>.</p>
      </div>
    </div></section>
    <section id="five-day" aria-labelledby="five-day-title"><div class="dayWrap">
      <p class="dayLabel">Fictional example · Lisbon and online · Launching soon</p>
      <h2 id="five-day-title">What could a five-day EMDR intensive for a veteran look like?</h2>
      <p class="fiveLead">In our café example, the veteran remembers a crash during a convoy and, separately, an alarm on base. Both bring up the same feeling of having to be on guard. The goal is to stay at the table and hear their daughter’s news.</p>
      <p class="fiveLead">In this example, the five treatment days run from Thursday to Wednesday, with the weekend free for rest. <a href="#programme-length">Your plan can be shorter or longer</a>. Assessment and preparation happen beforehand. We meet again one to two weeks later to review what has changed in daily life. <a href="#timetable">See the daily timetable</a> or <a href="#five-price">check the five-day cost</a>.</p>
      <div class="pfDownloadRow">${download}<small>3 pages · Timetable and example fees · No sign-up</small></div>
      <p>Trained EMDR practitioners can <a href="${guideRoute}">read the planning guide</a> or <a href="${worksheetPdf}" download type="application/pdf">download the blank practitioner worksheet (PDF)</a>. The worksheet is one fillable or printable A4 page with no prices or sign-up. Leave out identifying details.</p>
      <div class="fiveWeek">
        <div><b>Thu–Fri</b><span>2 treatment days</span></div>
        <div class="fiveRest"><b>Sat–Sun</b><span>2 rest days</span></div>
        <div><b>Mon–Wed</b><span>3 treatment days</span></div>
      </div>
      ${buildVeteranTimetable()}
      <div class="dayPair">
        <div class="fiveStory">
          <h3>When another memory comes up</h3>
          <p>While working on the crash, the veteran remembers lying awake as a child, listening for signs of trouble at home. That earlier experience may still contribute to the need to stay alert. In EMDR we sometimes call this a <strong>feeder memory</strong>.</p>
          <p>We ask what feels connected and decide together whether to stay with the crash, explore the earlier memory or return to it another time. There’s no need to find an earlier memory or finish every target in five days.</p>
          <h3 style="margin-top:26px">One to two weeks later · Follow-up</h3>
          <p>What has the veteran noticed in daily life? We return to the breakfast goal, review any unfinished work and decide together whether more support would help.</p>
        </div>
        <div class="fivePrice">
            <h3 id="five-price">What would five days cost?</h3>
            <p>In Lisbon, five clinical hours a day give us <strong>25 hours</strong> across the two blocks. Five days at ${intensiveDays[0].fee} come to ${intensiveDays[0].blockFee}. A preparation appointment and a follow-up at €95 each bring the example to <strong>${intensiveDays[0].blockTotal}</strong>.</p>
            <table class="dayRates" aria-labelledby="five-price">
              <thead><tr><th scope="col">Setting</th><th scope="col">5 days</th><th scope="col">Prep +<br>review</th><th scope="col">Total</th></tr></thead>
              <tbody>${fiveRows}</tbody>
            </table>
            <p class="dayNote">The online figures illustrate four clinical hours a day for an existing client, only if this pace is suitable. That gives 20 hours across five days. Both formats include two additional appointments in the total.</p>
            <p class="dayNote">Breaks, an hour for lunch and rest days are free. We confirm the full cost, including any separate assessment, before booking. <a href="https://pathfindertherapy.org.uk/emdr-intensives#five-day">UK veterans can also explore the CIC example</a>. The CIC offers a free initial clinical assessment for charity-funded referrals. Funding needs separate agreement.</p>
        </div>
      </div>
    </div></section>
    <section class="dayTint" id="fees" aria-labelledby="day-cost"><div class="dayWrap dayPair">
      <div><p class="dayLabel">Planned fees · Launching soon</p><h2 id="day-cost">What does an EMDR intensive cost?</h2>
      <p>The number of full treatment days depends on your assessment. Each example includes the number of days shown, one separate preparation appointment and one follow-up. Breaks, an hour for lunch each day and rest days carry no charge.</p>
      <p>The day fee includes the Flash Technique when agreed. <a href="#hybrid">Extra stabilisation appointments</a> sit outside the totals. We agree any extra fee in advance. See the <a href="#five-price">five-day fee breakdown</a>.</p>
      <p class="dayExample"><strong>Two days online in the UK.</strong> Two days at £320 cost £640. A preparation appointment and a review at £80 each bring the total to <strong>${intensiveDays[2].examples[1]}</strong>.</p>
      <p class="dayExample"><strong>Two days in Portugal.</strong> In Lisbon, €570 × 2 comes to €1,140. Adding €95 for preparation and €95 for follow-up brings the total to <strong>${intensiveDays[0].examples[1]}</strong>. Online, €456 × 2 plus the same appointments comes to <strong>${intensiveDays[1].examples[1]}</strong>.</p>
      <p>We’ll confirm the total in writing before booking, including any separately agreed assessment, payment and cancellation terms, and what happens if you finish early.</p></div>
      <div><table class="dayRates" aria-label="Example programme totals by number of treatment days, including preparation and follow-up"><thead><tr><th scope="col">Day rate</th><th scope="col">1 day</th><th scope="col">2 days</th><th scope="col">3 days</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="dayNote">In Portugal, the day fee works out at €${portugalHourly} per clinical hour. Preparation and follow-up are €95 each for 50 minutes. In the UK, the rate is £${intensiveDays[2].hourly} per clinical hour and both appointments are £80 each for 60 minutes.</p>
      <p class="dayNote">Online examples assume four clinical hours per day. We assess whether that length and consecutive online days would suit you before we suggest a plan.</p>
      <p class="dayNote">UK veterans can also <a href="https://pathfindertherapy.org.uk/emdr-intensives#fees">ask Pathfinder Therapy CIC about funding</a>. Any contribution needs separate agreement.</p></div>
    </div></section>
    <section class="dayWrap dayPair dayDiary" aria-labelledby="time-away">
      <div><p class="dayLabel">Planning work and childcare</p><h2 id="time-away">How much time should I set aside?</h2>
        <p>Five UK online days include 20 clinical hours. In your diary they take up 27 hours 30 minutes once you include lunch and breaks. Add two one-hour appointments for preparation and review to get <strong>29 hours 30 minutes</strong> across seven appointments.</p>
        <p>Keep travel, any separate assessment and time to rest in mind as well. The table leaves these out. The <a href="#timetable">example timetable</a> shows when each day starts and finishes.</p>
      </div>
      <div><table class="dayRates" aria-label="Total time to reserve for treatment days, breaks, lunch, preparation and follow-up">
        <thead><tr><th scope="col">Setting</th><th scope="col">2 days</th><th scope="col">3 days</th><th scope="col">5 days</th></tr></thead>
        <tbody>${diaryRows()}</tbody>
      </table>
      <p class="dayNote">The totals include two 15-minute breaks and an hour for lunch each day, plus two separate appointments of 50 minutes in Portugal or 60 minutes in the UK. Breaks and lunch are free.</p>
      <p class="dayNote"><a href="${guideRoute}#planning-prompts">Planning questions for practitioners</a> · <a href="${programmePdf}" download type="application/pdf">Five-day timetable and fees (PDF)</a></p></div>
    </section>
    <section class="dayTint" id="online" aria-labelledby="day-fit"><div class="dayWrap dayPair">
      <div><p class="dayLabel">Practical questions</p><h2 id="day-fit">Online EMDR intensives in the UK and Portugal</h2>
      <p>Our planned UK service is online only. For four clinical hours, reserve 10:00–15:30 in a private space. The planned day rate is £320 in the UK or €456 in Portugal. We agree where you’ll be, how to reconnect if the call drops and what support is available locally.</p>
      <p>If you prefer shorter appointments, see <a href="/online-emdr-therapy-uk/">weekly online EMDR in the UK</a> or <a href="/emdr-therapy-lisbon/">EMDR in Lisbon and online in Portugal</a>.</p></div>
      <div class="dayQuestions">
        <details open><summary>Can I start with an online intensive?</summary><p>For new clients, we consider a four-hour online day after assessment when the focus is a specific incident. The five-day online example is for an existing client where this pace is suitable. Existing clients can discuss two to four hours of work and the fee for a shorter session.</p></details>
        <details><summary>What happens during the day?</summary><p>We start by checking how you’re feeling and revisiting your goal. We take a longer break after no more than two clinical hours and leave time to settle before lunch and at the end of the day. We can change the plan or stop.</p></details>
        <details><summary>What if we need more time?</summary><p>We can pause, note where to pick up and agree what would help you feel settled before you leave. At review we can consider weekly sessions or a further block. If you choose more days, we agree the dates and revised total first.</p></details>
        <details><summary>Can I involve someone I trust?</summary><p>You choose who you’d like to have around afterwards and what you want them to know. If you already see a therapist, we can agree how this work fits with your ongoing care. We’ll ask your permission before contacting them.</p></details>
      </div>
    </div></section>
    <section aria-labelledby="day-contact"><div class="dayWrap dayEnd" id="enquire">
      <p class="dayLabel">Launching soon</p><h2 id="day-contact">Questions about the programme</h2>
      <p>In the brief message box, you can simply write “I have a question about an EMDR intensive”. Please leave out details of your service or what happened.</p>
      <div class="dayActions"><a class="dayEnquire" href="${enquiry}">Ask a question <span aria-hidden="true">↗</span></a><a href="/therapy/">Current therapy options</a></div>
      <p class="dayNote">This is a non-urgent enquiry. We are not taking bookings for intensives yet.</p></div>
    </section>
  </article>`;
  return buildInterior(shell, {
    title, description, canonical: intensiveUrl, mainInner,
    schema: styles + [service, page, programmeResource, worksheetResource]
      .map(item => '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', ...item }) + '</script>').join('')
  }).replace(/<link\b(?=[^>]*rel="preload")(?=[^>]*as="image")[^>]*>/g, '');
}
