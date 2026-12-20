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
    if(url.origin!==origin)return route.abort()
    const file=path.resolve(site,'.'+url.pathname+(url.pathname===destination?'.html':''))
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
    assert.ok((await general.textContent()).includes('For a general conversation about suitability, referral arrangements or funding places, email the Pathfinder team. Please do not send names, case notes or health information. We can discuss an appropriate way to share information if needed.'))
    assert.equal(await page.locator('#charities form,#charities input,#charities textarea').count(),0)
    assert.equal(await page.locator('[data-ve-copy]').count(),2)
    for(const [button,expected] of [
      ['Copy page link',publicUrl],
      ['Copy wording','Pathfinder Therapy CIC is a veteran-founded counselling service. Veterans can enquire directly about online trauma therapy, whether EMDR may be suitable, and low-cost options. Enquiring does not commit you to treatment. Find out more: '+publicUrl]
    ]){
      await page.getByRole('button',{name:button,exact:true}).click()
      assert.equal(await page.evaluate(()=>window.copied),expected)
    }
    await page.locator('a[href="#charity-referrals"]').click()
    await page.getByRole('link',{name:'Make a secure referral',exact:true}).click()
    assert.equal(page.url(),origin+'/charity-referrals.html#refer')
    assert.equal(await page.locator('main form,main input,main textarea').count(),0)
    assert.equal(await page.locator('h1').count(),1)
    assert.equal(await page.locator('h1').textContent(),'Charity partnerships and referrals')
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),origin+'/charity-referrals.html')
    const email=new URL(await page.getByRole('link',{name:'Email a partnership request'}).getAttribute('href'))
    assert.equal(email.protocol,'mailto:')
    assert.equal(email.pathname,'hello@pathfindertherapy.org.uk')
    assert.equal(email.searchParams.get('subject'),'Charity partnership request')
    assert.equal(email.searchParams.get('body'),'Organisation\r\n\r\nWork email or telephone\r\n\r\nPlease leave out all client information and attachments.')
    assert.deepEqual([...email.searchParams.keys()],['subject','body'])
    assert.doesNotMatch(await page.locator('main').innerHTML(),obsoleteRoute)
    const referral=await page.locator('#refer').textContent()
    for(const word of ['active agreement','consent','medical PDF','Word document (.docx)','reference','secure messages','read replies','don’t need to be online together'])assert.ok(referral.includes(word),word)
    const how=await page.locator('.charity-guidance').textContent()
    for(const word of ['only if needed','5 MiB','30 days without a new message','Ask separately for permission','initial call','therapist being appointed','does not guarantee'])assert.ok(how.includes(word),word)
    const funding=await page.locator('#funding').textContent()
    for(const word of ['initial clinical assessment is free','charity-funded referrals','in writing before treatment starts','subject to availability','veteran pays nothing','shortfall','individual places','block funding','joint funding bids'])assert.ok(funding.includes(word),word)
    assert.deepEqual(await page.locator('#funding dt').allTextContents(),['Your charity','Available Pathfinder donations','Total per matched therapy session'])
    assert.deepEqual(await page.locator('#funding dd').allTextContents(),['£40','£40','£80'])
    assert.equal(await page.locator('.charity-forward a').getAttribute('href'),destination+'#charities')
    assert.equal(await page.locator('.charity-intro p a').getAttribute('href'),destination+'#charities')
    assert.equal(await page.locator('.charity-jump').isVisible(),width<=760)
    if(width<=760){
      for(const path of ['#portal','#refer','#funding'])assert.ok((await page.locator('.charity-jump a[href="'+path+'"]').boundingBox()).height>=44)
    }
    await checkLayout('main,main *')
    const portal=page.locator('#portal')
    const signIn=portal.getByRole('link',{name:'Open the partner portal'})
    await checkSecureLink(signIn,partnerUrl)
    assert.ok((await signIn.boundingBox()).height>=44)
    const copy=await portal.textContent()
    for(const word of ['work email','one-time code sent by email','organisation’s details','key wellbeing contacts','agreement','therapy rates','request changes'])assert.ok(copy.includes(word))
    assert.equal(await page.locator('main a[href^="https://studio."]').count(),2)
    assert.ok((await page.locator('.charity-separation').textContent()).includes('Keep client information out of email and public forms.'))
    const cta=page.getByRole('link',{name:'Sign in to refer'})
    await checkSecureLink(cta,partnerUrl)
    assert.ok((await cta.boundingBox()).height>=44)
    await page.locator('#partner a[href="#funding"]').click()
    await checkAnchor('#funding-title')
    await page.getByRole('link',{name:'How we handle referral information'}).click()
    assert.equal(page.url(),origin+'/privacy.html#private-sharing')
    await page.locator('h2#private-sharing').waitFor()
    await checkAnchor('h2#private-sharing')
    assert.doesNotMatch(await page.locator('main').innerHTML(),obsoleteRoute)
    const notice=await page.locator('main').textContent()
    for(const word of ['or after 30 days, whichever comes first','30 days without a new message','separate from permission to refer','service and charity details are optional'])assert.ok(notice.includes(word),word)
    await page.goto(origin+'/privacy.html#self-referral')
    await checkAnchor('#self-referral')
    await checkSecureLink(page.getByRole('link',{name:'secure self-referral form'}),selfUrl)
    await page.goto(origin+'/charity-referrals.html#portal')
    await checkAnchor('#portal-title')
    await page.getByRole('link',{name:'How we use partner details'}).click()
    assert.equal(page.url(),origin+'/privacy.html#partnerships')
    await checkAnchor('h2#partnerships')
    assert.equal(await page.getByRole('link',{name:'Return to partner sign-in'}).getAttribute('href'),'/charity-referrals.html#portal')
    if(process.env.CAPTURE_PARTNERSHIP==='yes'&&[390,1440].includes(width)){
      await page.goto(origin+'/charity-referrals.html')
      const suffix=width===390?'-mobile':''
      await page.screenshot({path:fileURLToPath(new URL('../../partnership-cic'+suffix+'.png',import.meta.url)),fullPage:true})
    }
    for(const route of ['/index.html','/partner-organisations.html','/get-support.html','/contact.html','/veterans.html',destination]){
      await page.goto(origin+route)
      const gateway=page.locator('.charity-gateway')
      assert.equal(await gateway.count(),1)
      assert.equal(await page.locator('.main-nav a[href="/charity-referrals.html"]').count(),1)
      assert.equal(await page.locator('.main-nav a[href="/charity-referrals.html"]').textContent(),'Charity partners & referrals')
      assert.doesNotMatch(await page.locator('main').innerHTML(),obsoleteRoute)
      await checkSecureLink(gateway.getByRole('link',{name:'Sign in to the partner portal'}),partnerUrl)
      assert.equal(await gateway.getByRole('link',{name:'matched funding and fees'}).getAttribute('href'),'/charity-referrals.html#funding')
      if(['/get-support.html','/contact.html','/veterans.html',destination].includes(route)){
        const links=page.locator('main a[href="'+selfUrl+'"]')
        assert.ok(await links.count()>0)
        for(const link of await links.all())await checkSecureLink(link,selfUrl)
        await checkLayout('main a[href="'+selfUrl+'"]')
      }
      assert.equal(await gateway.getByRole('link',{name:'Partner with us'}).getAttribute('href'),'/charity-referrals.html#partner')
      assert.equal(await gateway.getByRole('link',{name:'Make a secure referral'}).getAttribute('href'),'/charity-referrals.html#refer')
      assert.equal(await gateway.locator('form,input,textarea').count(),0)
      if(route==='/get-support.html')assert.equal(await page.locator('#pathfinderContactForm').getAttribute('action'),'/api/contact')
      if(route==='/contact.html')assert.equal(await page.locator('.pathfinder-form a[href="https://booking.pathfindertherapy.com/book/uk-enquiry"]').count(),1)
      await checkLayout('.charity-gateway,.charity-gateway *')
      if(route===destination)await checkLayout('#charities,#charities *')
    }
    await page.locator('.charity-gateway').getByRole('link',{name:'Partner with us'}).click()
    assert.equal(page.url(),origin+'/charity-referrals.html#partner')
    console.log(width+'px public copy, six routes, mail template, fees, secure referral and self-referral links, privacy anchors and layout OK')
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
}
