import { readFile, writeFile, readdir, cp, mkdir } from 'node:fs/promises';
import path from 'node:path';

// A deliberately one-use editorial photo plan. Repeated identity and brand
// elements are not editorial photography; link cards use typography instead.
const editorialDir = 'assets/images/lisbon-editorial';
const artwork = {
  'approach-adaptation': 'Intertwined roots and grey bark of a mature cork oak among woodland plants',
  'approach-body': 'Delicate waterlines, ripples in coastal sand and smooth grey pebbles',
  'approach-growth': 'A fern frond unfurling among moss and lichen in soft daylight',
  'service-individual': 'A quiet wooden bench looking over a blue-grey estuary',
  'service-couples': 'Two empty chairs at a conversational angle in a softly lit illustrative room',
  'service-emdr': 'Gentle concentric ripples around a smooth grey pebble in still blue water',
  'service-online': 'An unbranded laptop on a quiet desk beside a softly lit window',
  'landing-lisbon': 'Blue-and-white Portuguese azulejo detail and a doorway in soft Lisbon light',
  'landing-trauma': 'A quiet coastal boardwalk between dunes towards a still Atlantic horizon',
  'landing-psychotherapy': 'A ceramic cup on a wooden windowsill in gentle daylight',
  'landing-emdr': 'Translucent linen curtains in soft layered blue-grey daylight'
};
const picture = (key, { decorative=false, hero=false }={}) => {
  if(!artwork[key])throw new Error(`Unknown editorial image ${key}`);
  return `<img src="/${editorialDir}/${key}.webp" width="1440" height="${key.startsWith('service-')?810:960}" alt="${decorative?'':artwork[key]}" ${hero?'fetchpriority="high"':'loading="lazy"'} decoding="async">`;
};
const landingRoutes={
  'emdr-therapy-lisbon/index.html':'landing-emdr',
  'english-speaking-therapist-lisbon/index.html':'landing-lisbon',
  'psychotherapy-lisbon/index.html':'landing-psychotherapy',
  'trauma-therapy-lisbon/index.html':'landing-trauma'
};
const serviceRoutes={
  'therapy/individual/index.html':'service-individual',
  'therapy/couples/index.html':'service-couples',
  'therapy/emdr/index.html':'service-emdr',
  'therapy/online/index.html':'service-online'
};
const CSS=`
/* Colour-matched editorial photographs; leave real practitioner headshots and
   the genuine Alcobaça location photo naturally coloured. */
.pfApproachEditorial .approachHeroImage,.pfEditorialPair .approachPhoto,.approachPage .approachHeroImage,.approachPage .approachPhoto{isolation:isolate;background:#081729;border-color:#315071}
.pfApproachEditorial .approachHeroImage img,.pfEditorialPair .approachPhoto img,.approachPage .approachHeroImage img,.approachPage .approachPhoto img{filter:saturate(.76) contrast(1.015);object-fit:cover!important;object-position:center!important}
.pfApproachEditorial .approachHeroImage::after,.pfEditorialPair .approachPhoto::after,.approachPage .approachHeroImage::after,.approachPage .approachPhoto::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(125deg,#0d284117,#0d284100 60%,#040c1821);z-index:1}
/* Dedicated Lisbon landing imagery: distinct subject, no stock therapist or old sign. */
.lisbonLanding .lisbonHero{background:radial-gradient(ellipse at 82% 18%,#10355470,transparent 58%),#040c18}
.lisbonLanding .lisbonHero::before{background:linear-gradient(0deg,#8fd4ff0b 1px,transparent 1px),linear-gradient(90deg,#8fd4ff0b 1px,transparent 1px);background-size:64px 64px;filter:none;opacity:1}
.lisbonLanding .lisbonHero::after{background:linear-gradient(90deg,#030b1b66,transparent 55%),linear-gradient(0deg,#040c1890,transparent 55%)}
.lisbonLanding .lisbonEditorial{display:grid!important;grid-template-rows:auto auto;aspect-ratio:auto!important;max-height:none!important;min-height:0!important;align-self:center;isolation:isolate;border:1px solid #315071;background:linear-gradient(135deg,#102338,#081729);border-radius:18px;box-shadow:0 12px 40px #01081745;overflow:hidden;position:relative}
.lisbonLanding .lisbonEditorial::after{display:none!important}
.lisbonLanding .lisbonEditorial img{position:static!important;display:block;width:100%!important;height:auto!important;max-height:340px;aspect-ratio:3/2!important;object-fit:cover!important;object-position:center!important;transform:none!important;filter:saturate(.88) contrast(1.015)}
.lisbonLanding .lisbonEditorial figcaption{position:static!important;left:auto;right:auto;bottom:auto;margin:0!important;padding:18px 22px!important;border:0;border-top:1px solid #315071;border-radius:0!important;background:transparent!important;backdrop-filter:none;gap:6px;max-width:none;box-shadow:none}
.lisbonLanding .lisbonEditorial figcaption .lisbonImageNote{font-size:10px;font-weight:450;letter-spacing:0;text-transform:none;color:#a9bdd1;margin:0 0 2px}
.lisbonLanding .lisbonEditorial figcaption>span:not(.lisbonImageNote){color:var(--studio-accent);font-size:11px}
.lisbonLanding .lisbonEditorial figcaption strong{font-size:23px;font-weight:600}
/* The original therapy hero subjects were repeated in every related service card.
   Give each service a unique editorial hero, and make related cards actionable text. */
.pfServiceHeroMedia img{object-fit:cover!important;object-position:center 40%!important;filter:saturate(.84) contrast(1.02)}
.pfServiceHeroOverlay{background:linear-gradient(90deg,#040c18ef 0%,#041123d5 30%,#04112085 55%,#040c1825 100%),linear-gradient(0deg,#040c18e8,transparent 80%)!important}
.pfServicePage .pfExploreCard.pfExploreTextCard{display:flex!important;position:relative;align-items:center;justify-content:space-between;gap:10px;aspect-ratio:auto!important;min-height:112px!important;height:auto!important;overflow:visible!important;padding:20px!important;color:var(--studio-white)!important;border:1px solid #315071!important;border-radius:14px!important;background:linear-gradient(135deg,#102338,#081729);text-decoration:none!important}
.pfServicePage .pfExploreTextCard .pfExploreCardTitle{position:static!important;margin:0!important;max-width:22ch;line-height:1.28!important;color:var(--studio-white)!important;font-size:clamp(18px,2vw,23px)!important;font-weight:600!important}
.pfServicePage .pfExploreTextCard::after{content:"↗";font:600 19px/1 var(--pf-font-sans);color:var(--studio-accent);flex-shrink:0}
.pfServicePage .pfExploreTextCard:hover{border-color:var(--studio-accent)!important;background:linear-gradient(135deg,#173550,#081729)}
/* Text-first overview and UK pricing direct visitors to meaningful services;
   a generic photo would repeat elsewhere and is not necessary to make these choices. */
.pfTherapyTextHero .approachHeroCopy{max-width:780px!important}.pfTherapyTextHero{min-height:0!important;background:radial-gradient(ellipse at 100% 0%,#10355442,transparent 62%);border-bottom:1px solid #263f59;border-radius:0 0 16px 16px}
.ukHero.pfUkTextHero{background:radial-gradient(ellipse at 80% 10%,#123b6088,transparent 68%),linear-gradient(135deg,#040c18,#081729);isolation:isolate}
.ukHero.pfUkTextHero::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(#8fd4ff0b 1px,transparent 1px),linear-gradient(90deg,#8fd4ff0b 1px,transparent 1px);background-size:64px 64px;mask-image:linear-gradient(to right,#0000,#0007)}
.ukEmdr .ukPerson.pfUkTextPerson{grid-template-columns:minmax(0,1fr)!important;align-items:start;gap:6px!important;padding:22px!important}.ukEmdr .pfUkTextPerson h3{margin-top:0!important}
/* Restore layout context for paired calls to action. A gap on a block container has no effect. */
.lpInteriorBody .lpHeroActions{display:flex!important;flex-wrap:wrap;align-items:center;gap:10px 12px!important}
.lpInteriorBody .lpBookingPanel .lpHeroActions{flex-direction:column;align-items:stretch}
@media(max-width:760px){.lpInteriorBody .lpHeroActions{flex-direction:column;align-items:stretch}.lpInteriorBody .lpHeroActions :is(.lpPrimaryCta,.lpSecondaryCta){width:100%;justify-content:center}}
/* A real location photograph belongs on its dedicated practice page. Cross-link
   cards are compact, text-led wayfinders rather than six repeats of that photo. */
.pfNatureFeature.pfNatureTextFeature{background:linear-gradient(135deg,#102338,#081729)!important;color:var(--studio-white);border-block:1px solid #315071;padding:clamp(30px,4.2vw,48px) 0!important}
.pfNatureTextFeature .natureFeatureGrid{display:grid!important;grid-template-columns:minmax(0,1fr);max-width:1100px;margin:0 auto;padding-inline:clamp(22px,4.5vw,44px);gap:0!important;position:relative}
.pfNatureTextFeature .natureFeatureGrid>div{max-width:720px;width:100%}.pfNatureTextFeature .natureFeatureGrid>div p:not(.natureEyebrow){color:var(--studio-copy)!important;max-width:68ch;width:100%;margin:12px 0!important}
.pfNatureTextFeature h2{color:var(--studio-white)!important;font-size:clamp(26px,3vw,34px)!important;line-height:1.15!important;max-width:30ch}
.pfNatureTextFeature h2 br{display:none}.pfNatureTextFeature .natureEyebrow,.pfNatureTextFeature .natureLink{color:var(--studio-accent)!important}
.pfNatureTextFeature .natureLink{min-height:44px;text-decoration:underline;text-underline-offset:4px;display:inline-flex;align-items:center;font-weight:550;margin-top:3px}
@media(max-width:760px){.lisbonLanding .lisbonEditorial{min-height:0!important;max-height:none!important;aspect-ratio:auto!important}.lisbonLanding .lisbonEditorial img{max-height:245px;aspect-ratio:3/2!important}.lisbonLanding .lisbonEditorial figcaption{padding:15px 16px!important}.lisbonLanding .lisbonEditorial figcaption strong{font-size:21px}.pfServicePage .pfExploreTextCard{padding:16px!important;min-height:82px!important;aspect-ratio:auto!important}.pfServicePage .pfExploreTextCard .pfExploreCardTitle{font-size:19px!important}.pfNatureTextFeature .natureFeatureGrid{padding-inline:22px}.pfNatureTextFeature .natureFeatureGrid>div{padding:0!important}.pfNatureTextFeature h2{font-size:28px!important}}
`;
async function all(dir){return (await Promise.all((await readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?all(path.join(dir,e.name)):path.join(dir,e.name)))).flat()}
function changePhotoWithinPair(html, id, key){
 // The refinement already pairs each existing chapter with an image, keeping its section ID.
 const rx = new RegExp(`(<div class="pfEditorialPair">\\s*<section\\b[^>]*aria-labelledby="${id}"[\\s\\S]*?<\\/section>\\s*<figure\\b[^>]*>)[\\s\\S]*?(<\\/figure>\\s*<\\/div>)`);
 if(!rx.test(html))throw new Error(`Missing Approach editorial chapter ${id}`);
 return html.replace(rx,(_,a,b)=>a+picture(key)+b);
}
function updateSocialImage(html, file, alt){
 const full=`https://www.pathfindertherapy.com/${file}`;
 for(const field of ['og:image','twitter:image']){
  const attr=field==='og:image'?'property':'name';
  const rx=new RegExp(`(<meta\\b[^>]*${attr}="${field}"[^>]*content=")[^"]*("[^>]*>)`,'i');
  html=html.replace(rx,(_,a,b)=>a+full+b);
 }
 html=html.replace(/(<meta\b[^>]*property="og:image:alt"[^>]*content=")[^"]*("[^>]*>)/i,(_,a,b)=>a+alt+b);
 return html;
}
export async function applyLisbonImagery(root){
 const repo=path.dirname(root),dest=path.join(root,editorialDir);await mkdir(dest,{recursive:true});
 for(const key of Object.keys(artwork))await cp(path.join(repo,'public',editorialDir,`${key}.webp`),path.join(dest,`${key}.webp`));
 await writeFile(path.join(root,'assets/lisbon-imagery.css'),CSS);
 for(const file of (await all(root)).filter(f=>f.endsWith('.html'))){
  let html=await readFile(file,'utf8');const rel=path.relative(root,file);
  if(rel==='approach/index.html'){
   html=changePhotoWithinPair(html,'people-make-sense','approach-adaptation');
   html=changePhotoWithinPair(html,'body-remembers','approach-body');
   html=changePhotoWithinPair(html,'physis','approach-growth');
   // Clarify that the existing room image is editorial, not a photograph of the clinic.
   html=html.replace('alt="Warm therapy room with chair and natural light"','alt="An empty chair by a softly lit window"');
  }
  if(rel==='therapy/index.html'){
   let count=0;html=html.replace(/<figure class="approachHeroImage"[^>]*>[\s\S]*?<\/figure>/,()=>{count++;return ''});
   if(count!==1)throw new Error('Therapy overview should contain one previously repeated hero image');
   html=html.replace(/class="approachHero"(?= aria-labelledby="therapy-title")/,'class="approachHero pfTherapyTextHero"');
  }
  if(landingRoutes[rel]){
   const key=landingRoutes[rel];let count=0;
   html=html.replace(/(<figure class="lisbonPortrait"[^>]*>)\s*<img\b[^>]*>(\s*<figcaption>[\s\S]*?<\/figcaption>\s*<\/figure>)/,(_,open,caption)=>{count++;return open.replace('class="lisbonPortrait"','class="lisbonPortrait lisbonEditorial"')+picture(key,{hero:true})+caption.replace('<figcaption>','<figcaption><span class="lisbonImageNote">Illustrative imagery</span>')});
   if(count!==1)throw new Error(`Expected one landing portrait: ${rel}`);
   html=updateSocialImage(html,`${editorialDir}/${key}.webp`,artwork[key]);
  }
  if(serviceRoutes[rel]){
   const key=serviceRoutes[rel];let count=0,cards=0;
   html=html.replace(/(<div class="pfServiceHeroMedia"[^>]*>)\s*<img\b[^>]*>(\s*<\/div>)/,(_,a,b)=>{count++;return a+picture(key,{decorative:true,hero:true})+b});
   if(count!==1)throw new Error(`Missing service hero: ${rel}`);
   html=html.replace(/(<a class="pfExploreCard"[^>]*>)\s*<img\b[^>]*>\s*<span class="pfExploreCardOverlay"[^>]*>[\s\S]*?<\/span>/g,(_,a)=>{cards++;return a.replace('class="pfExploreCard"','class="pfExploreCard pfExploreTextCard"')});
   if(cards!==3)throw new Error(`Expected three formerly repeated service cards at ${rel}, got ${cards}`);
   html=updateSocialImage(html,`${editorialDir}/${key}.webp`,artwork[key]);
  }
  if(rel==='online-emdr-therapy-uk/index.html'){
   let hero=0,people=0;
   html=html.replace(/<img class="ukHeroImage"[^>]*>/,()=>{hero++;return ''}).replace('<header class="ukHero">','<header class="ukHero pfUkTextHero">');
   html=html.replace(/(<article class="ukPerson"[^>]*>)\s*<img\b[^>]*>/g,(_,a)=>{people++;return a.replace('class="ukPerson"','class="ukPerson pfUkTextPerson"')});
   if(hero!==1||people!==2)throw new Error('UK EMDR duplicate imagery did not match expected layout');
  }
  if(rel!=='nature-based-therapy-alcobaca/index.html'){
   html=html.replace(/(<section class="pfNatureFeature(?: pfNatureFeatureHome)?"[^>]*>\s*<div class="natureWrap natureFeatureGrid">)\s*<figure class="naturePhoto"[^>]*>[\s\S]*?<\/figure>/g,(_,a)=>a.replace(/class="(pfNatureFeature(?: pfNatureFeatureHome)?)"/,'class="$1 pfNatureTextFeature"'));
  }
  // The actual CIC terrain background is the intentional shared social-brand preview
  // for pages without individual editorial images. Keep person/schema identity photos intact.
  if(!landingRoutes[rel]&&!serviceRoutes[rel]){
   if(rel==='index.html'||!['approach/index.html','retreats/index.html','nature-based-therapy-alcobaca/index.html'].includes(rel))html=updateSocialImage(html,'assets/images/pathfinder-brand-terrain.jpg','Pathfinder mountain landscape and guiding path');
  }
  html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="/assets/lisbon-imagery.css"></head>');
  await writeFile(file,html);
 }
}
