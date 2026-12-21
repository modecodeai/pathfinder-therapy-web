// Run after npm run build:cic. Route every browser request to the local build
// or reject it. No invitations are created and no OS clipboard is used.
import {strict as assert} from 'node:assert'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'

const site=fileURLToPath(new URL('../cic-out/',import.meta.url))
const origin='https://pathfindertherapy.org.uk'
const destination='/online-emdr-for-veterans'
const publicUrl=origin+destination
const partnerUrl='https://studio.pathfindertherapy.org.uk/partners'
const registerUrl='https://studio.pathfindertherapy.org.uk/partner-request'
const selfUrl='https://studio.pathfindertherapy.org.uk/self-refer'
const obsoleteRoute=/callback|call back|ask for a call|[Rr]equest%20a%20call|live exchange|live messaging|private invitation|referral invitation|eight-digit|studio\.pathfindertherapy\.org\.uk\/share|funding is available|Keep all client details out of the partner portal/i
const csp=(await readFile(path.join(site,'_headers'),'utf8')).match(/Content-Security-Policy: (.+)/)[1]
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage({reducedMotion:'reduce'})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url())
    // Intercept the outgoing navigation locally. A 204 keeps this page in place.
    if(url.href===registerUrl)return route.fulfill({status:204})
    if(url.origin!==origin)return route.abort()
    const pathname=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname
    const file=path.resolve(site,'.'+pathname+(path.extname(pathname)?'':'.html'))
    if(!file.startsWith(site))return route.abort()
    const headers=url.pathname===destination?{'Content-Security-Policy':csp,'Referrer-Policy':'no-referrer'}:{}
    await route.fulfill({path:file,headers})
  })
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}})
  })
  async function checkLayout(selector){
    const overflow=await page.locator(selector).evaluateAll(nodes=>nodes.filter(el=>{
      const r=el.getBoundingClientRect()
      return r.width>0&&(r.left< -1||r.right>innerWidth+1)
    }).map(el=>el.tagName+' '+el.className))
    assert.deepEqual(overflow,[],page.url()+' '+page.viewportSize().width+'px overflow')
  }
  async function checkSecureLink(link,url){
    assert.equal(await link.getAttribute('href'),url)
    assert.equal(await link.getAttribute('rel'),'noreferrer')
  }
  async function checkRegistration(count){
    const navigation=page.locator('.main-nav')
    assert.equal(await navigation.locator('a[href="/charity-referrals"]').count(),1)
    assert.equal(await page.locator('.main-nav > a[href="/charity-referrals"]').textContent(),'Charities')
    assert.equal(await navigation.locator('a[href^="https://studio.pathfindertherapy.org.uk/"]').count(),0)
    const links=page.getByRole('link',{name:/^register your (organisation|charity)$/i})
    assert.equal(await links.count(),count,page.url()+' registration actions')
    const destinations=await page.locator('main a[href]').evaluateAll(links=>links.map(a=>a.href))
    for(const url of destinations)assert.doesNotMatch(url,/#partner$|^mailto:.*partnership%20(enquiry|request)/i)
    for(const link of await links.all()){
      await checkSecureLink(link,registerUrl)
      const [request]=await Promise.all([
        page.waitForRequest(req=>req.url()===registerUrl&&req.isNavigationRequest()),
        link.click()
      ])
      assert.equal(request.method(),'GET')
      assert.equal(request.headers().referer,undefined)
    }
  }
  async function checkAnchor(id){
    const heading=await page.locator(id).boundingBox()
    const header=await page.locator('.site-header').boundingBox()
    assert.ok(heading.y>=header.y+header.height&&heading.y<page.viewportSize().height,page.viewportSize().width+'px '+id+' is obscured')
  }
  for(const width of [320,390,720,768,820,990,991,1024,1440]){
    await page.setViewportSize({width,height:820})
    await page.goto(publicUrl+'?source=example#charities')
    assert.equal(await page.locator('main form,main input,main textarea').count(),0)
    assert.doesNotMatch(await page.locator('main').innerHTML(),obsoleteRoute)
    await checkSecureLink(page.getByRole('link',{name:'Refer yourself securely'}),selfUrl)
    const fees=await page.locator('#what-happens-next').textContent()
    for(const word of ['initial clinical assessment is free','£40','£80','You pay nothing','availability','charity'])assert.ok(fees.includes(word),word)
    await checkLayout('#enquire,#enquire *,#what-happens-next,#what-happens-next *')
    assert.equal(await page.locator('#charities-title').textContent(),'Share an option, without making a referral')
    const general=page.locator('#charities > .ve-grid:first-child > div:first-child')
    assert.ok((await general.textContent()).includes('You’re welcome to share this page with any veteran you support. No agreement, commitment or payment is needed to share it. The veteran decides whether to contact us directly.'))
    assert.ok((await general.textContent()).includes('To discuss referrals or funding, ask about a partnership. Please do not send names, case notes or health information.'))
    assert.equal(await page.locator('#charities form,#charities input,#charities textarea').count(),0)
    assert.equal(await page.locator('[data-ve-copy]').count(),2)
    for(const [button,expected] of [
      ['Copy page link',publicUrl],
      ['Copy wording','Pathfinder Therapy CIC is a veteran-founded counselling service. Veterans can enquire directly about online trauma therapy, whether EMDR may be suitable, and low-cost options. Enquiring does not commit you to treatment. Find out more: '+publicUrl]
    ]){
      await page.getByRole('button',{name:button,exact:true}).click()
      assert.equal(await page.evaluate(()=>window.copied),expected)
    }
    await page.locator('.charity-gateway').getByRole('link',{name:'Make a secure referral',exact:true}).click()
    assert.equal(page.url(),origin+'/charity-referrals#refer')
    assert.equal(await page.locator('main form,main input,main textarea').count(),0)
    assert.equal(await page.locator('h1').count(),1)
    assert.equal(await page.locator('h1').textContent(),'Arrange therapy for veterans')
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),origin+'/charity-referrals')
    await checkRegistration(2)
    assert.equal(await page.locator('main a[href^="mailto:"]').count(),0)
    const registration=await page.locator('#partner').textContent()
    for(const word of ['main contact and wellbeing lead','deputy and self-referral preferences are optional','Leave out all client information','Our team gets an email alert and reviews your registration','We don’t automatically email you a receipt or invitation'])assert.ok(registration.includes(word),word)
    assert.ok((await page.locator('#partner .button').boundingBox()).height>=44)
    assert.doesNotMatch(await page.locator('main').innerHTML(),obsoleteRoute)
    const referral=await page.locator('#refer').textContent()
    for(const word of ['active agreement','consent','medical PDF','Word document (.docx)','reference','secure messages','read replies'])assert.ok(referral.includes(word),word)
    assert.doesNotMatch(referral,/online together/i)
    const how=await page.locator('.charity-guidance').textContent()
    for(const word of ['only if needed','5 MiB','30 days without a new message','Ask separately for permission','initial call','therapist being appointed','does not guarantee'])assert.ok(how.includes(word),word)
    const alertPrivacy='no client details, referral references, progress stages, message text or attachments'
    for(const word of ['reply or share a progress update with the veteran’s permission','only to your verified sign-in email address',alertPrivacy])assert.ok(how.includes(word),word)
    const insets=await page.locator('#funding').evaluate(panel=>{
      const style=getComputedStyle(panel)
      return [style.paddingLeft,style.paddingRight,style.paddingTop,style.paddingBottom].map(parseFloat)
    })
    assert.ok(insets.every(x=>x>=19),'Funding panel inset at '+width+'px')
    const funding=await page.locator('#funding').textContent()
    for(const word of ['initial clinical assessment is free','charity-funded referrals','in writing before treatment starts','subject to availability','veteran pays nothing','shortfall','individual places','block funding','joint funding bids'])assert.ok(funding.includes(word),word)
    assert.deepEqual(await page.locator('#funding dt').allTextContents(),['Your charity','Available Pathfinder donations','Total per matched therapy session'])
    assert.deepEqual(await page.locator('#funding dd').allTextContents(),['£40','£40','£80'])
    assert.equal(await page.locator('.charity-jump a[href*=online-emdr]').getAttribute('href'),destination+'#charities')
    assert.equal(await page.locator('.charity-forward a').getAttribute('href'),destination+'#charities')
    assert.equal(await page.locator('.partner-assurance a[href="'+destination+'"]').count(),1)
    assert.equal(await page.locator('.charity-jump').isVisible(),true)
    assert.ok((await page.locator('.partnership-actions a[href="'+registerUrl+'"]').boundingBox()).height>=44)
    for(const path of ['#portal','#refer','#funding'])assert.ok((await page.locator('.charity-jump a[href="'+path+'"]').boundingBox()).height>=44)
    assert.equal(await page.locator('.partnership-actions .button-primary').getAttribute('href'),'/contact?topic=partnership#contact-form')
    assert.ok((await page.locator('#funding').boundingBox()).y < (await page.locator('#partner').boundingBox()).y)
    await checkLayout('main,main *')
    const portal=page.locator('#portal')
    const signIn=portal.getByRole('link',{name:'Open the partner portal'})
    await checkSecureLink(signIn,partnerUrl)
    assert.ok((await signIn.boundingBox()).height>=44)
    const copy=await portal.textContent()
    for(const word of ['work email','one-time code sent by email','organisation’s details','key wellbeing contacts','agreement','therapy rates','request changes'])assert.ok(copy.includes(word))
    assert.ok(copy.includes('already filled in'))
    assert.equal(await page.locator('main a[href^="https://studio."]').count(),4)
    assert.ok((await page.locator('.charity-separation').textContent()).includes('Keep client information out of email and public forms.'))
    const cta=page.getByRole('link',{name:'Sign in to refer'})
    await checkSecureLink(cta,partnerUrl)
    assert.ok((await cta.boundingBox()).height>=44)
    await page.locator('#partner a[href="#funding"]').click()
    await checkAnchor('#funding-title')
    await page.getByRole('link',{name:'How we handle referral information'}).click()
    assert.equal(page.url(),origin+'/privacy#private-sharing')
    await page.locator('h2#private-sharing').waitFor()
    await checkAnchor('h2#private-sharing')
    assert.doesNotMatch(await page.locator('main').innerHTML(),obsoleteRoute)
    const notice=await page.locator('main').textContent()
    for(const word of ['new self-referral, charity referral or secure message from a partner','only to that partner’s verified sign-in email address',alertPrivacy,'use the portal for any reply'])assert.ok(notice.includes(word),word)
    for(const word of ['or after 30 days, whichever comes first','30 days without a new message','separate from permission to refer','service and charity details are optional'])assert.ok(notice.includes(word),word)
    await page.goto(origin+'/privacy#self-referral')
    await checkAnchor('#self-referral')
    await checkSecureLink(page.getByRole('link',{name:'secure self-referral form'}),selfUrl)
    await page.goto(origin+'/charity-referrals#portal')
    await checkAnchor('#portal-title')
    await page.getByRole('link',{name:'How we use partner details'}).click()
    assert.equal(page.url(),origin+'/privacy#partnerships')
    await checkAnchor('h2#partnerships')
    await checkRegistration(1)
    for(const word of ['main contact and wellbeing lead','deputy’s work details','We don’t automatically email you a receipt or invitation','internal email alert when a charity registers or accepts a partnership agreement','fill in your partner profile','from the review inbox when we process it or after 30 days'])assert.ok(notice.includes(word),word)
    assert.doesNotMatch(registration+notice,/There’s no automatic email|Registration does not automatically send an email/)
    assert.equal(await page.getByRole('link',{name:'Return to partner sign-in'}).getAttribute('href'),'/charity-referrals#portal')
    if(process.env.CAPTURE_PARTNERSHIP==='yes'&&[390,1440].includes(width)){
      await page.goto(origin+'/charity-referrals')
      const suffix=width===390?'-mobile':''
      await page.screenshot({path:fileURLToPath(new URL('../../partnership-cic'+suffix+'.png',import.meta.url)),fullPage:true})
    }
    await page.goto(origin+'/support-us')
    await checkRegistration(1)
    await checkLayout('main a[href="'+registerUrl+'"]')
    for(const [route,registrations] of [['/',1],['/partner-organisations',1],['/get-support',2],['/contact',3],['/veterans',1],[destination,2]]){
      await page.goto(origin+route)
      const gateway=page.locator('.charity-gateway')
      assert.equal(await gateway.count(),1)
      assert.doesNotMatch(await page.locator('main').innerHTML(),obsoleteRoute)
      await checkSecureLink(gateway.getByRole('link',{name:'Sign in to the partner portal'}),partnerUrl)
      assert.equal(await gateway.getByRole('link',{name:'matched funding and fees'}).getAttribute('href'),'/charity-referrals#funding')
      if(['/get-support','/contact','/veterans',destination].includes(route)){
        const links=page.locator('main a[href="'+selfUrl+'"]')
        assert.ok(await links.count()>0)
        for(const link of await links.all())await checkSecureLink(link,selfUrl)
        await checkLayout('main a[href="'+selfUrl+'"]')
      }
      await checkRegistration(registrations)
      await checkLayout('main a[href="'+registerUrl+'"]')
      await checkSecureLink(gateway.getByRole('link',{name:'Register your organisation'}),registerUrl)
      assert.equal(await gateway.getByRole('link',{name:'Make a secure referral'}).getAttribute('href'),'/charity-referrals#refer')
      assert.equal(await gateway.locator('form,input,textarea').count(),0)
      if(route==='/get-support'||route==='/contact'){
        const form=page.locator('form#pathfinderContactForm')
        assert.equal(await form.getAttribute('action'),'/api/contact')
        assert.equal(await form.getAttribute('method'),'post')
        assert.equal(await form.locator('input[name="pageSource"]').inputValue(),route)
        const required=['consent','crisisAcknowledgement','email','enquiryType','message','name']
        if(route==='/get-support')required.push('preferredContact')
        assert.deepEqual(await form.locator('[required]').evaluateAll(fields=>fields.map(field=>field.name).sort()),required)
        assert.equal(await form.locator('.cf-turnstile[data-sitekey]').count(),1)
        assert.equal(await page.locator('script[src^="https://challenges.cloudflare.com/turnstile/"]').count(),1)
        assert.equal(await page.locator('script[src$="contact-form.js"]').count(),1)
        assert.doesNotMatch(await page.content(),/pathfindertherapy\.com\b/i)
      }
      if(route==='/contact'){
        const form=page.locator('form#pathfinderContactForm')
        assert.equal(await page.locator('a[href^="mailto:" i]').count(),0)
        assert.equal(await page.locator('.contact-option-card a[href="#contact-form"]').count(),3)
        assert.equal(await form.locator('input[type="hidden"][name="preferredContact"]').inputValue(),'Email')
        assert.equal(await form.locator('[name="phone"],select[name="preferredContact"]').count(),0)
        assert.equal(await form.locator('.cf-turnstile').getAttribute('data-size'),'compact')
        assert.equal(await page.getByRole('link',{name:'Research partnerships',exact:true}).getAttribute('href'),'/military-mental-health-research#collaborate')
        await checkLayout('#pathfinderContactForm,.form-row input,.form-row select,.form-row textarea,.form-submit')
        await page.locator('.contact-page-hero a[href="#contact-form"]').click()
        await checkAnchor('#contact-form h2')
      }
      await checkLayout('.charity-gateway,.charity-gateway *')
      if(route===destination)await checkLayout('#charities,#charities *')
    }
    console.log(width+'px public copy, registration clicks across nine pages, fees, secure referral and self-referral links, privacy anchors and layout OK')
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
}
