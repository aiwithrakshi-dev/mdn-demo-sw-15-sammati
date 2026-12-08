import {describe,it,expect} from 'vitest';
import {assertDemoSiteUrl} from './scanner';
describe('Hosted sample scanner boundary',()=>{
 it('permits only the three same-origin sample paths',()=>{for(const p of ['/demo-sites/kirana-mart','/demo-sites/arogya-labs','/demo-sites/pragati-kids'])expect(assertDemoSiteUrl(p).pathname).toBe(p)});
 it('rejects external domains and private/link-local destinations',()=>{for(const u of ['http://127.0.0.1/admin','http://169.254.169.254/latest/meta-data','http://10.0.0.1','https://example.com','http://localhost:3000/app'])expect(()=>assertDemoSiteUrl(u)).toThrow()});
 it('rejects credential-bearing and other-port URLs',()=>{expect(()=>assertDemoSiteUrl('http://user:pass@localhost:3000/demo-sites/kirana-mart')).toThrow();expect(()=>assertDemoSiteUrl('http://localhost:3001/demo-sites/kirana-mart')).toThrow()});
});
