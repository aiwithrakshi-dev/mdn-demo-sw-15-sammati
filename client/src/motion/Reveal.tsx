import { useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import {useGSAP} from '@gsap/react';
export const motion = {dur:{xs:.12,sm:.2,md:.32,lg:.5,hero:1},ease:{enter:'power2.out',exit:'power2.in',emphasis:'expo.out'},stagger:.04,distance:8};
gsap.registerPlugin(useGSAP);
export function Reveal({children,className=''}:{children:ReactNode;className?:string}) {
 const ref=useRef<HTMLDivElement>(null);
 useGSAP(()=>{const mm=gsap.matchMedia();mm.add('(prefers-reduced-motion: no-preference)',()=>{gsap.from(ref.current,{opacity:0,y:motion.distance,duration:motion.dur.md,ease:motion.ease.enter});});return()=>mm.revert();},{scope:ref});
 return <div className={className} ref={ref}>{children}</div>;
}
