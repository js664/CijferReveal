import {useEffect,useRef,useState} from 'react';
import {debug,errorData} from '../diagnostics';
import {futRankFor,futRankLabel,futScheduleFor,subjectCrest} from './fut-choreography';
import {gradeCardArtwork,gradeCardDate,gradeCardWeight,loadGradeCardArt} from './grade-card-art';
import type {DisplayResult} from '../results/types';
import {NumberTicker} from '../beui/NumberTicker';

type Renderer=typeof import('./walkout-scene');
type CardPosition=NonNullable<ReturnType<ReturnType<Renderer['createWalkoutScene']>['landCard']>>;
let loading:Promise<Renderer>|undefined;
export function loadWalkout(){
 if(!loading){
  const developmentModule='./walkout-scene.ts';
  const moduleUrl=import.meta.env.PO_PACKAGED?chrome.runtime.getURL('walkout-scene.js'):new URL(developmentModule,import.meta.url).href;
  loading=import(/* @vite-ignore */ moduleUrl).catch(reason=>{
   loading=undefined;
   throw reason;
  });
 }
 return loading;
}

const CARD_HOLD_MS=1900;
const TICKER_SECONDS=.92;
const DIGIT_STAGGER_SECONDS=.075;

export function FutWalkoutStage({result,clock,authorize,beginCount,showCard,complete,fallback,cue}:{
 result:DisplayResult;clock:()=>number;authorize:()=>Promise<boolean>;showCard:()=>void;
 beginCount:()=>void;complete:()=>void;fallback:()=>void;cue:(beat:'pack'|'doors'|'card')=>void;
}){
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const [position,setPosition]=useState<CardPosition|null>(null);
 const numeric=result.grade!==null&&/^\d+(?:[,.]\d+)?$/.test(result.value);
 useEffect(()=>{
  const canvas=canvasRef.current;
  if(!canvas)return;
  const rank=futRankFor(result.grade);
  const duration=futScheduleFor(rank).revealMs;
  const doorTime=duration*.45,detailsTime=duration*.84;
  const cardArt=gradeCardArtwork(result);
  const details={subject:result.subject,description:result.description,
   weight:gradeCardWeight(result.weight),date:gradeCardDate(result.date),rank:futRankLabel(rank)};
  const {hardwareConcurrency,deviceMemory}=navigator as Navigator&{deviceMemory?:number};
  let economy=Boolean(hardwareConcurrency&&hardwareConcurrency<=4)||Boolean(deviceMemory&&deviceMemory<=4);
  let disposed=false,finished=false,frame=0;
  let cardResize:ResizeObserver|undefined;
  let scene:ReturnType<Renderer['createWalkoutScene']>|undefined;
  let artwork:HTMLImageElement|undefined;
  const useFallback=()=>{
   if(disposed||finished)return;
   finished=true;
   cancelAnimationFrame(frame);
   fallback();
  };
  const loseContext=(event:Event)=>{event.preventDefault();useFallback();};
  const stopWaiting=window.setTimeout(useFallback,3500);
  function waitUntil(until:number,callback:()=>void){
   const advance=()=>{
    if(clock()<until)frame=requestAnimationFrame(advance);
    else callback();
   };
   frame=requestAnimationFrame(advance);
  }
  async function revealCard(){
   const saved=await authorize();
   if(!saved||disposed||finished)return;
   const settled=scene?.landCard();
   if(!settled){useFallback();return;}
   setPosition(settled);
   // Leave the WebGL frame alone while the browser animates only the digits.
   let w=canvas!.clientWidth,h=canvas!.clientHeight;
   cardResize=new ResizeObserver(()=>{
    if(disposed||finished||!canvas)return;
    if(w===canvas.clientWidth&&h===canvas.clientHeight)return;
    w=canvas.clientWidth;h=canvas.clientHeight;
    const next=scene?.landCard();
    if(next)setPosition(next);
   });
   cardResize.observe(canvas!);
   const holdCard=()=>{
    canvas!.dataset.card='revealed';
    showCard();
    waitUntil(clock()+CARD_HOLD_MS,()=>{finished=true;complete();});
   };
   if(!numeric){holdCard();return;}
   beginCount();
   canvas!.dataset.card='counting';
   const duration=(TICKER_SECONDS+(result.value.length-1)*DIGIT_STAGGER_SECONDS)*1000;
   waitUntil(clock()+duration+70,holdCard);
  }
  canvas.addEventListener('webglcontextlost',loseContext);
  void loadGradeCardArt(cardArt.url).then(image=>{
   if(disposed||finished||!image)return;
   artwork=image;
   if(scene?.setCardArtwork(image))canvas.dataset.cardArt=cardArt.name;
  });
  void loadWalkout().then(module=>{
   if(disposed||finished)return;
   scene=module.createWalkoutScene(canvas,{
    crest:subjectCrest(result.subject),accent:cardArt.color,
    walkout:rank==='walkout'||rank==='icon',duration,economy,artwork,
   });
   if(artwork)canvas.dataset.cardArt=cardArt.name;
   canvas.dataset.quality=economy?'economy':'standard';
   const start=clock();
   let previous=-1,slowFrames=0,nextFrameAt=0;
   const draw=()=>{
    try{
     const elapsed=clock()-start;
     const gap=elapsed-previous;
     if(elapsed<duration&&elapsed+1<nextFrameAt){
      frame=requestAnimationFrame(draw);
      return;
     }
     if(!economy&&previous>=0){
      slowFrames=gap>25?slowFrames+1:Math.max(0,slowFrames-1);
      if(slowFrames>=5){economy=true;canvas.dataset.quality='economy';scene?.useEconomy();}
     }
     const frameInterval=1000/(economy?30:60);
     // Keep a regular cadence on 60, 90, and 120 Hz displays without replaying missed frames.
     nextFrameAt=Math.max(nextFrameAt+frameInterval,elapsed+frameInterval*.5);
     if(previous<detailsTime&&elapsed>=detailsTime)scene?.setCardDetails(details);
     scene?.render(elapsed);
     if(previous<0){
      canvas.dataset.renderer='three';
      cue('pack');
      window.clearTimeout(stopWaiting);
     }
     if(previous<doorTime&&elapsed>=doorTime)cue('doors');
     previous=elapsed;
     if(elapsed>=duration)void revealCard().catch(reason=>{
      debug('opening.walkout-card-failed',errorData(reason),'warn');useFallback();
     });
     else frame=requestAnimationFrame(draw);
    }catch(reason){
     debug('opening.walkout-render-failed',errorData(reason),'warn');
     useFallback();
    }
   };
   frame=requestAnimationFrame(draw);
  }).catch(reason=>{
   if(!disposed)debug('opening.walkout-unavailable',errorData(reason),'warn');
   useFallback();
  });
  return ()=>{
   disposed=true;
   window.clearTimeout(stopWaiting);
   cancelAnimationFrame(frame);
   cardResize?.disconnect();
   canvas.removeEventListener('webglcontextlost',loseContext);
   scene?.dispose();
  };
 },[result,numeric,clock,authorize,beginCount,showCard,complete,fallback,cue]);
 return <>
  <canvas className="po-walkout-canvas" ref={canvasRef} aria-hidden="true"/>
  {position&&<div className="po-walkout-grade" aria-hidden="true" style={{
   left:position.x,top:position.y,width:position.width,height:position.height,
   fontSize:Math.min(position.height*.88,position.width/Math.max(1,result.value.length*.63)),
  }}>
   {numeric?<NumberTicker text={result.value} duration={TICKER_SECONDS} stagger={DIGIT_STAGGER_SECONDS}/>:result.value}
  </div>}
 </>;
}
