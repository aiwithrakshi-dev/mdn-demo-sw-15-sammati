import type {Express} from 'express';
import {randomUUID} from 'node:crypto';
import {getDb} from '../db';
import {smResources} from './schema';
import {eq} from 'drizzle-orm';
const windows=new Map<string,{at:number;count:number}>();
export function registerHardening(app:Express){
 app.disable('x-powered-by');
 app.use((req,res,next)=>{res.set('X-Content-Type-Options','nosniff');res.set('Referrer-Policy','strict-origin-when-cross-origin');res.set('X-Request-ID',randomUUID());next()});
 app.use('/api/v1/public',async(req,res,next)=>{
  const ip=req.socket.remoteAddress||'unknown';const key=ip+req.path;const now=Date.now();const row=windows.get(key);const limit=req.path.includes('rights')?20:120;
  if(row&&now-row.at<60000){if(++row.count>limit){res.status(429).json({error:{code:'RATE_LIMITED',message:'Please wait a minute before trying again.'}});return}}else windows.set(key,{at:now,count:1});
  if(windows.size>10000)for(const[k,v]of windows)if(now-v.at>60000)windows.delete(k);
  const origin=req.get('origin');const publicKey=req.body?.publicKey;
  if(origin&&publicKey){try{const db=await getDb();const props=db?await db.select().from(smResources).where(eq(smResources.kind,'properties')):[];const property=props.find(p=>{try{return JSON.parse(p.data||'{}').publicKey===publicKey}catch{return false}});if(!property){res.status(404).json({error:{code:'PROPERTY_NOT_FOUND',message:'Unknown public key.'}});return}const data=JSON.parse(property.data||'{}');const allowed=new Set<string>([`${req.get('x-forwarded-proto')?.split(',')[0]||req.protocol}://${req.get('host')}`]);if(req.get('x-forwarded-host'))allowed.add(`${req.get('x-forwarded-proto')?.split(',')[0]||'https'}://${req.get('x-forwarded-host')?.split(',')[0].trim()}`);if(data.domain)allowed.add('https://'+String(data.domain).split('/')[0]);if(process.env.APP_URL)allowed.add(new URL(process.env.APP_URL).origin);if(!allowed.has(origin)){res.status(403).json({error:{code:'ORIGIN_FORBIDDEN',message:'This origin is not configured for the property.'}});return}res.set('Access-Control-Allow-Origin',origin);res.set('Vary','Origin')}catch{res.status(503).json({error:{code:'DATABASE_UNAVAILABLE',message:'Privacy service is unavailable.'}});return}}
  next();
 });
}
