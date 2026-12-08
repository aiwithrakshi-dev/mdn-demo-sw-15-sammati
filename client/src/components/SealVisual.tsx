import {lazy, Suspense, useState} from 'react';
import {SEAL_POSTER} from '@shared/product';
import {Seal} from '@/components/ui/product';
const Scene=lazy(()=>import('./SealScene'));
export default function SealVisual(){
  const [failed,setFailed]=useState(false);const [scene,setScene]=useState(false);
  const connection=(navigator as Navigator & {connection?:{saveData?:boolean};deviceMemory?:number});
  const allowed=!matchMedia('(prefers-reduced-motion: reduce)').matches&&!connection.connection?.saveData&&(!connection.deviceMemory||connection.deviceMemory>4);
  const poster=failed?<div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100%'}}><Seal size={120}/></div>:<img src={SEAL_POSTER} width={560} height={420} fetchPriority="high" onError={()=>setFailed(true)} alt="Matte personal-data blocks arranged into three lanes inside a fine brass seal"/>;
  return <div style={{aspectRatio:'4 / 3',position:'relative'}}>{scene?<Suspense fallback={poster}><Scene/></Suspense>:poster}{allowed&&!scene&&<button className="text-link" style={{position:'absolute',bottom:'var(--s2)',right:'var(--s2)',background:'var(--paper)',padding:'var(--s2)',borderRadius:'var(--radius-input)'}} onClick={()=>{const c=document.createElement('canvas');if(c.getContext('webgl2'))setScene(true)}}>Explore the sealed map in 3D</button>}</div>;
}
