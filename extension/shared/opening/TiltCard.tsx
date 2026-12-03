import {useEffect,useRef,type ReactNode,type PointerEvent} from 'react';
export function TiltCard({children,reduced}:{children:ReactNode;reduced:boolean}){
 const ref=useRef<HTMLDivElement>(null),rect=useRef<DOMRect|null>(null),frame=useRef<number|undefined>(undefined),pending=useRef<{x:number;y:number}|null>(null);
 useEffect(()=>()=>{if(frame.current!==undefined)cancelAnimationFrame(frame.current);},[]);
 const apply=(el:HTMLDivElement,clientX:number,clientY:number)=>{
  const bounds=rect.current??el.getBoundingClientRect();
  rect.current=bounds;
  if(!bounds.width||!bounds.height)return;
  const x=Math.max(0,Math.min(1,(clientX-bounds.left)/bounds.width)),y=Math.max(0,Math.min(1,(clientY-bounds.top)/bounds.height));
  el.style.setProperty('--po-tilt-rx',`${(0.5-y)*12}deg`);
  el.style.setProperty('--po-tilt-ry',`${(x-0.5)*12}deg`);
  el.style.setProperty('--po-tilt-tx',`${((x-0.5)*bounds.width).toFixed(1)}px`);
  el.style.setProperty('--po-tilt-ty',`${((y-0.5)*bounds.height).toFixed(1)}px`);
  el.classList.add('po-is-tilting','po-is-hover');
 };
 const reset=()=>{
  if(frame.current!==undefined){cancelAnimationFrame(frame.current);frame.current=undefined;}
  pending.current=null;rect.current=null;
  const el=ref.current;if(!el)return;
  el.classList.remove('po-is-tilting','po-is-hover');
  el.style.setProperty('--po-tilt-rx','0deg');
  el.style.setProperty('--po-tilt-ry','0deg');
 };
 const enter=(event:PointerEvent<HTMLDivElement>)=>{
  if(reduced||event.pointerType==='touch')return;
  rect.current=event.currentTarget.getBoundingClientRect();
 };
 const move=(event:PointerEvent<HTMLDivElement>)=>{
  if(reduced||event.pointerType==='touch'&&event.buttons===0)return;
  const el=event.currentTarget;
  if(frame.current!==undefined){pending.current={x:event.clientX,y:event.clientY};return;}
  apply(el,event.clientX,event.clientY);
  frame.current=requestAnimationFrame(()=>{
   frame.current=undefined;
   const next=pending.current;
   if(next&&ref.current){pending.current=null;apply(ref.current,next.x,next.y);}
  });
 };
 return <div className={`po-tilt${reduced?' po-tilt-reduced':''}`} ref={ref} onPointerEnter={enter} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset} onPointerUp={e=>{if(e.pointerType==='touch')reset();}} onPointerDown={e=>{if(e.pointerType==='touch'&&!reduced){e.currentTarget.setPointerCapture?.(e.pointerId);rect.current=e.currentTarget.getBoundingClientRect();move(e);}}}><div className="po-tilt-card">{children}<div className="po-tilt-glare" aria-hidden="true"/></div></div>;
}
