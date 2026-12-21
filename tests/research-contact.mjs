// Intercept every request. No test enquiries, scripts or form data leave the machine.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'

const site=fileURLToPath(new URL('../cic-out/',import.meta.url))
const origin='https://pathfindertherapy.org.uk'
const research='/military-mental-health-research'
const hub='/research-innovation'
assert.ok((await readFile(path.join(site,'sitemap.xml'),'utf8')).includes('<loc>'+origin+research+'</loc>'))
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
  const page=await browser.newPage({reducedMotion:'reduce'})
  page.setDefaultTimeout(5000)
  const errors=[],posts=[]
  let succeeds=false
  page.on('pageerror',err=>errors.push(err.message))
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url())
    if(url.origin!==origin)return route.abort()
    if(url.pathname==='/api/contact'&&req.method()==='POST'){
      posts.push(req.postDataJSON())
      return route.fulfill({status:succeeds?200:503,json:{ok:succeeds}})
    }
    const pathname=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname
    const file=path.resolve(site,'.'+pathname+(path.extname(pathname)?'':'.html'))
    if(!file.startsWith(site)||req.method()!=='GET')return route.abort()
    return route.fulfill({path:file})
  })
  async function checkLayout(){
    const out=await page.locator('main :is(h1,h2,h3,p,a,button,.form-row,section,form,textarea,select)').evaluateAll(items=>items.filter(el=>{
      const r=el.getBoundingClientRect()
      return r.width&&(r.left< -2||r.right>innerWidth+2||el.clientWidth>0&&el.scrollWidth>el.clientWidth+3)
    }).map(el=>el.tagName+' '+el.className+' '+el.innerText.slice(0,40)))
    assert.deepEqual(out,[],page.url()+' at '+page.viewportSize().width+'px '+JSON.stringify(out))
    assert.equal(await page.locator('a[href^="mailto:" i],a[href*="pathfindertherapy.com"]').count(),0)
    assert.equal(await page.locator('h1').count(),1)
    if(!page.url().includes(hub)){
      const routes=page.locator('nav.enquiry-routes > a')
      assert.equal(await routes.count(),3)
      for(const link of await routes.all()){
        assert.equal(await link.locator('strong').count(),1)
        assert.ok((await link.boundingBox()).height>=60)
        assert.equal(await link.evaluate(a=>getComputedStyle(a).textDecorationLine),'none')
      }
    }
  }
  async function formTest(isResearch){
    const form=page.locator('#pathfinderContactForm')
    assert.equal(await form.getAttribute('action'),'/api/contact')
    assert.equal(await form.locator('.cf-turnstile[data-sitekey]').count(),1)
    assert.equal(await form.locator('input[type="file"]').count(),0)
    await form.locator('[name=name]').fill('Example Contact')
    await form.locator('[name=email]').fill('example@example.test')
    await form.locator('[name=message]').fill('A fictional project enquiry')
    for(const box of await form.getByRole('checkbox').all())await box.check()
    const n=posts.length
    const button=form.locator('button[type="submit"]')
    await button.click()
    assert.match(await form.locator('#formStatus').innerText(),/verification check/)
    assert.equal(posts.length,n)
    // Stub the widget as well as the response, entirely within the local fixture.
    await form.evaluate(node=>{
      const field=document.createElement('input')
      field.type='hidden'
      field.name='cf-turnstile-response'
      field.value='fixture-only'
      node.append(field)
    })
    succeeds=false
    await button.click()
    await form.locator('#formStatus.error').waitFor()
    assert.equal(posts.length,n+1)
    assert.equal(await form.locator('[name=message]').inputValue(),'A fictional project enquiry')
    assert.equal(await button.isEnabled(),true)
    succeeds=true
    await button.click()
    await form.locator('#formStatus.success').waitFor()
    assert.equal(posts.length,n+2)
    assert.deepEqual(posts.at(-1),{
      name:'Example Contact',email:'example@example.test',website:'',pageSource:isResearch?research:'/contact',
      enquiryType:isResearch?'Military mental health research partnership':'Partnership / funding enquiry',
      preferredContact:'Email',message:'A fictional project enquiry',consent:'on',crisisAcknowledgement:'on',
      turnstileToken:'fixture-only'
    })
    assert.equal(await form.locator('[name=message]').inputValue(),'')
  }
  for(const width of [320,390,768,1024,1101,1440]){
    await page.setViewportSize({width,height:850})
    await page.goto(origin+hub)
    await checkLayout()
    assert.equal(await page.locator('.terrain-model-grid article').count(),7)
    assert.equal(await page.locator('.research-page-hero a[href="#terrain-pathway"]').count(),1)
    await page.locator('.research-page-hero a[href="#joint-projects"]').click()
    await page.locator('#joint-projects a[href$="#collaborate"]').click()
    assert.equal(page.url(),origin+research+'#collaborate')
    await checkLayout()
    assert.equal(await page.locator('.research-questions li').count(),4)
    assert.deepEqual(await page.locator('.enquiry-routes a').evaluateAll(nodes=>nodes.map(a=>a.pathname)),['/charity-referrals','/get-support',hub])
    for(const route of ['how-we-fund/our-priorities','our-grant-making-approach-2027-2031']){
      assert.equal(await page.locator('a[href="https://www.fim-trust.org/'+route+'/"]').count(),1)
    }
    assert.equal(await page.locator('.main-nav a[aria-current="page"]').getAttribute('href'),research)
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),origin+research)
    if([390,1440].includes(width))await formTest(true)
    await page.goto(origin+'/charity-referrals')
    await page.getByRole('link',{name:'Ask about a partnership',exact:true}).click()
    assert.equal(page.url(),origin+'/contact?topic=partnership#contact-form')
    assert.equal(await page.locator('#enquiryType').inputValue(),'Partnership / funding enquiry')
    assert.ok(await page.locator('#partnership-hint').isVisible())
    await checkLayout()
    await page.locator('#enquiryType').selectOption({label:'General enquiry'})
    assert.ok(await page.locator('#partnership-hint').isHidden())
    await page.goto(origin+'/contact')
    assert.equal(await page.locator('#enquiryType').inputValue(),'')
    await checkLayout()
    await page.locator('a[data-enquiry="Partnership / funding enquiry"]').first().click()
    assert.equal(await page.locator('#enquiryType').inputValue(),'Partnership / funding enquiry')
    if([390,1440].includes(width))await formTest(false)
    if(width<=1100)await page.locator('.mobile-nav-toggle').click()
    await page.getByRole('button',{name:'Impact',exact:true}).click()
    await page.locator('.main-nav a[href="'+hub+'"]').click()
    assert.equal(page.url(),origin+hub)
    assert.equal(await page.locator('.main-nav a[aria-current="page"]').getAttribute('href'),hub)
    console.log(width+'px CIC research, joint projects, contact and navigation passed')
  }
  assert.equal(posts.length,8)
  assert.deepEqual(errors,[])
} finally { await browser.close() }
