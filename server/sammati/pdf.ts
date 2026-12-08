import {chromium} from '@playwright/test';
import {GUIDANCE, LAW_VERSION} from '../../shared/product';
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export async function documentPdf(title:string,content:string,language='en'){
 const browser=await chromium.launch({headless:true});
 try{const page=await browser.newPage();await page.setContent(`<!doctype html><html lang="${escape(language)}"><head><meta charset="utf-8"><style>@page{size:A4;margin:20mm}body{font:16px/1.65 Georgia,serif;color:#16181D}h1{font:700 28px/1.3 sans-serif}p{white-space:pre-wrap}footer{font:12px/1.5 sans-serif;border-top:1px solid #DFDCD3;padding-top:16px}</style></head><body><h1>${escape(title)}</h1><p>${escape(content)}</p><footer>${escape(LAW_VERSION)} · ${escape(GUIDANCE)}</footer></body></html>`);return await page.pdf({format:'A4',printBackground:true})}finally{await browser.close()}
}
