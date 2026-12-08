import {chromium} from '@playwright/test';
const DEMO_PATHS=new Set(['/demo-sites/kirana-mart','/demo-sites/arogya-labs','/demo-sites/pragati-kids']);
export function assertDemoSiteUrl(raw:string):URL{
 const configured=new URL(process.env.APP_URL||'http://localhost:3000');const url=new URL(raw,configured);
 if(url.protocol!==configured.protocol||url.host!==configured.host||!DEMO_PATHS.has(url.pathname)||url.username||url.password)throw new Error('Scanner accepts only the three hosted sample sites. External domains are not enabled in this version.');return url;
}
export async function scanDemoSite(raw:string){
 const url=assertDemoSiteUrl(raw);const browser=await chromium.launch({headless:true});
 try{const page=await browser.newPage();const requests:string[]=[];page.on('request',r=>{if(new URL(r.url()).origin!==url.origin)requests.push(r.url())});await page.goto(url.toString(),{waitUntil:'domcontentloaded',timeout:30000});await page.waitForSelector('.demo-form',{timeout:15000});await page.waitForTimeout(1000);
  const before=await page.context().cookies();const findings=await page.evaluate(()=>{
   const rows:Array<Record<string,unknown>>=[];
   document.querySelectorAll('form').forEach((form,index)=>{rows.push({kind:'form',title:'Collection form '+(index+1),pageUrl:location.href,confidence:1});form.querySelectorAll('input,textarea,select').forEach(field=>{const e=field as HTMLInputElement;const label=e.id?document.querySelector(`label[for="${CSS.escape(e.id)}"]`)?.textContent||e.name:e.name;const guess=/health|prescription|medical/i.test(label)?'health':/child|age|school/i.test(label)?'children':/phone|mobile/i.test(label)?'phone':/mail/i.test(label)?'email':/address/i.test(label)?'address':/name/i.test(label)?'name':'standard';rows.push({kind:'field',title:label||'Form field',pageUrl:location.href,field:label,categoryGuess:guess,confidence:.9});if(e.type==='checkbox'&&e.checked)rows.push({kind:'pre_ticked_box',title:'Pre-selected checkbox: '+label,pageUrl:location.href,severity:'risk'})})});
   document.querySelectorAll('script[data-demo-tracker]').forEach(script=>rows.push({kind:'tracker',title:script.getAttribute('data-demo-tracker'),pageUrl:location.href,firingBeforeConsent:true,severity:'risk'}));
   document.querySelectorAll('form').forEach(form=>{if(!form.querySelector('a[href*="/n/"]'))rows.push({kind:'missing_notice_link',title:'Form has no notice link inside its boundary',pageUrl:location.href,severity:'partly'})});return rows;
  });const host=page.locator('#sammati-sdk-host');await host.getByRole('button',{name:'Accept all',exact:true}).click({timeout:10000}).catch(()=>{});await page.waitForTimeout(1000);const after=await page.context().cookies();for(const cookie of before)findings.push({kind:'cookie',title:cookie.name,phase:'before_consent',domain:cookie.domain});for(const cookie of after.filter(c=>!before.some(b=>b.name===c.name)))findings.push({kind:'cookie',title:cookie.name,phase:'after_consent',domain:cookie.domain});for(const req of [...new Set(requests)])findings.push({kind:'third_party_request',title:new URL(req).hostname,url:req,status:'needs_review'});
  return {url:url.toString(),title:await page.title(),findings};
 }finally{await browser.close()}
}
