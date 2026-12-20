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
  for(const width of [320,390,720,768,990,991,1024,1440]){
    await page.setViewportSize({width,height:820})
    await page.goto(publicUrl+'?source=example#charities')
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
    const referral=await page.locator('#refer').textContent()
    for(const word of ['single-use','10 minutes','eight-digit','30 minutes','encrypted messages'])assert.ok(referral.includes(word))
    assert.ok((await page.locator('.charity-guidance').textContent()).includes('one PDF up to 5 MiB'))
    assert.equal(await page.locator('.charity-forward a').getAttribute('href'),destination+'#charities')
    assert.equal(await page.locator('.charity-intro p a').getAttribute('href'),destination+'#charities')
    assert.equal(await page.locator('.charity-jump').isVisible(),width<=760)
    if(width<=760){
      for(const path of ['#portal','#refer'])assert.ok((await page.locator('.charity-jump a[href="'+path+'"]').boundingBox()).height>=44)
    }
    await checkLayout('main,main *')
    const portal=page.locator('#portal')
    const signIn=portal.getByRole('link',{name:'Open the partner portal'})
    assert.equal(await signIn.getAttribute('href'),partnerUrl)
    assert.equal(await signIn.getAttribute('rel'),'noreferrer')
    assert.ok((await signIn.boundingBox()).height>=44)
    const copy=await portal.textContent()
    for(const word of ['work email','one-time code sent by email','organisation’s details','key wellbeing contacts','agreement','therapy rates','request changes'])assert.ok(copy.includes(word))
    assert.equal(await page.locator('main a[href^="https://studio."]').count(),2)
    assert.ok((await page.locator('.charity-separation').textContent()).includes('Keep client information out of email, public forms and the partner portal.'))
    assert.ok(referral.includes('eight-digit code by phone'))
    const cta=page.getByRole('link',{name:'Open a private invitation'})
    assert.equal(await cta.getAttribute('href'),'https://studio.pathfindertherapy.org.uk/share')
    assert.equal(await cta.getAttribute('rel'),'noreferrer')
    assert.ok((await cta.boundingBox()).height>=44)
    await page.getByRole('link',{name:'How we handle referral information'}).click()
    assert.equal(page.url(),origin+'/privacy.html#private-sharing')
    await page.locator('h2#private-sharing').waitFor()
    const heading=await page.locator('h2#private-sharing').boundingBox()
    const header=await page.locator('.site-header').boundingBox()
    assert.ok(heading.y>=header.y+header.height&&heading.y<820,width+'px privacy anchor is obscured')
    await page.goto(origin+'/charity-referrals.html#portal')
    const signInHeading=await page.locator('#portal-title').boundingBox()
    assert.ok(signInHeading.y>=header.y+header.height&&signInHeading.y<820,width+'px partner sign-in anchor is obscured')
    await page.getByRole('link',{name:'How we use partner details'}).click()
    assert.equal(page.url(),origin+'/privacy.html#partnerships')
    const privacy=await page.locator('h2#partnerships').boundingBox()
    assert.ok(privacy.y>=header.y+header.height&&privacy.y<820,width+'px partner privacy anchor is obscured')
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
      const workLogin=gateway.getByRole('link',{name:'Sign in to the partner portal'})
      assert.equal(await workLogin.getAttribute('href'),partnerUrl)
      assert.equal(await workLogin.getAttribute('rel'),'noreferrer')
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
    console.log(width+'px public copy, six routes, mail template, partner portal, referral invitation, privacy anchors and layout OK')
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
}
