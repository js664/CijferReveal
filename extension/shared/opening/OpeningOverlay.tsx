import {debug,errorData} from '../diagnostics';
import {useCallback,useEffect,useRef,useState} from 'react';
import {AnimatePresence,LayoutGroup,motion} from 'motion/react';
import type {DisplayResult} from '../results/types';
import type {Settings} from '../state/schema';
import {BeButton,MetallicButton} from '../beui/Button';
import {Tabs,TabsList,TabsTrigger} from '../beui/Tabs';
import {MysteryReel} from './MysteryReel';
import {FutWalkoutStage,loadWalkout} from './FutWalkoutStage';
import type {OpeningStyle} from './fut-choreography';
import {ResultReveal} from './ResultReveal';
import {OpeningCard} from './OpeningCard';
import {OpeningAudio} from './audio';
import {REDUCED_STOP_MS} from './choreography';
import {createSpinPlan,type SpinPlan} from './ReelEngine';
export interface OpeningProps {result:DisplayResult;settings:Settings;audio:OpeningAudio;commit:(r:DisplayResult)=>Promise<void>;cancel?:(r:DisplayResult)=>Promise<void>;replay?:boolean;close:()=>void;next?:()=>void;position:number;total:number;spinPlan?:SpinPlan;brand?:string;returnLabel?:string;initialStyle?:OpeningStyle;onStyleChange?:(style:OpeningStyle)=>void;}
type Phase='preview'|'starting'|'mystery'|'stopped'|'saving'|'counting'|'card'|'result'|'error';
export function OpeningOverlay({result,settings,audio,commit,cancel=async()=>{},replay=false,close,next,position,total,spinPlan,brand="Pack Opening voor SOMtoday",returnLabel="Terug naar SOMtoday",initialStyle='cs2',onStyleChange}:OpeningProps){
 const reduced=settings.motion==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const [style,setStyle]=useState<OpeningStyle>(initialStyle);
 const [clock,setClock]=useState<(()=>number)|null>(null),[phase,setPhase]=useState<Phase>('preview');
 const [plan]=useState(()=>spinPlan??createSpinPlan(Math.random,undefined,result.value));
 const chooseStyle=(nextStyle:OpeningStyle)=>{setStyle(nextStyle);onStyleChange?.(nextStyle);};
 const landed=useCallback(()=>{if(alive.current)setPhase('stopped');},[]);
 const ref=useRef<HTMLDivElement>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),alive=useRef(true),starting=useRef(false),committed=useRef(false),cancelRequested=useRef(false),rolledBack=useRef(false);
 const walkoutSave=useRef<Promise<boolean>|null>(null),walkoutPresented=useRef(false);
 const stopped=useCallback(()=>{if(!alive.current)return;void audio.reveal(result.grade,settings,result.value);setPhase('result');},[audio,result.grade,result.value,settings]);
 const walkoutCue=useCallback((beat:'pack'|'doors'|'card')=>audio.walkoutCue(beat,settings),[audio,settings]);
 const beginWalkoutCount=useCallback(()=>setPhase('counting'),[]);
 const authorizeWalkout=useCallback(()=>{
  if(!alive.current||cancelRequested.current)return Promise.resolve(false);
  if(walkoutSave.current)return walkoutSave.current;
  setPhase('saving');
  walkoutSave.current=(async()=>{
   try{
    if(!replay)await commit(result);
    return alive.current;
   }catch(reason){
    debug('opening.failed',errorData(reason),'error');
    if(alive.current){starting.current=false;setPhase('error');}
    return false;
   }
  })();
  return walkoutSave.current;
 },[commit,replay,result]);
 const showWalkoutCard=useCallback(()=>{
  if(!alive.current||walkoutPresented.current)return;
  walkoutPresented.current=true;walkoutCue('card');void audio.reveal(result.grade,settings,result.value);setPhase('card');
 },[audio,result.grade,result.value,settings,walkoutCue]);
 const finishWalkout=useCallback(()=>{
  void authorizeWalkout().then(saved=>{
   if(!saved||!alive.current)return;
   if(walkoutPresented.current)setPhase('result');
   else{walkoutPresented.current=true;stopped();}
  });
 },[authorizeWalkout,stopped]);
 useEffect(()=>{
  if(style==='fut'&&!reduced&&phase==='preview')void loadWalkout().catch(()=>{});
 },[style,reduced,phase]);
 const start=useCallback(async()=>{
  if(starting.current)return;starting.current=true;setPhase('starting');
  walkoutSave.current=null;walkoutPresented.current=false;
  // Start the AudioContext from the user's click/key gesture, before async storage.
  const unlocked=audio.unlock();
  void audio.prepareReveal(result.grade,result.value,settings);
  try{
   // The reel mounts its exact target immediately. The walkout saves at its final cue.
   if(style==='cs2'&&!replay){await commit(result);committed.current=true;}await unlocked;if(!alive.current){if(cancelRequested.current&&committed.current&&!replay&&!rolledBack.current){rolledBack.current=true;await cancel(result).catch(()=>{});}return;}
   const audioClock=style==='cs2'?await audio.start(settings,reduced?undefined:plan):null;if(!alive.current){audio.stop();return;}
   setPhase('mystery');
   if(visibilityHandler.current)document.removeEventListener('visibilitychange',visibilityHandler.current);
   const beginning=performance.now();let pausedAt:number|null=document.hidden?beginning:null,pausedDuration=0;
   const visualClock=()=>Math.max(0,(pausedAt??performance.now())-beginning-pausedDuration);
   const visibility=()=>{
    if(document.hidden){pausedAt??=performance.now();audio.pause();}
    else if(pausedAt!==null){pausedDuration+=performance.now()-pausedAt;pausedAt=null;audio.resume();}
   };
   visibilityHandler.current=visibility;document.addEventListener('visibilitychange',visibility);
   if(document.hidden)audio.pause();
   if(reduced)timer.current=setTimeout(style==='fut'?finishWalkout:stopped,REDUCED_STOP_MS);else setClock(()=>audioClock??visualClock);
  }catch(reason){debug('opening.failed',errorData(reason),'error');if(alive.current){starting.current=false;setPhase('error');}}
 },[audio,commit,cancel,replay,result,settings,reduced,stopped,finishWalkout,plan,style]);
 const visibilityHandler=useRef<(()=>void)|null>(null);
 const cancelOpening=useCallback(async()=>{cancelRequested.current=true;audio.stop();if(timer.current)clearTimeout(timer.current);if(committed.current&&!replay&&!rolledBack.current){rolledBack.current=true;await cancel(result).catch(()=>{});}close();},[audio,cancel,close,replay,result]);
 useEffect(()=>{alive.current=true;ref.current?.focus();return()=>{alive.current=false;if(timer.current)clearTimeout(timer.current);if(visibilityHandler.current)document.removeEventListener('visibilitychange',visibilityHandler.current);audio.stop();};},[audio]);
 useEffect(()=>{debug('opening.phase',{stage:phase,replay,position,total,reduced,sound:settings.sound});if(phase==='result'||phase==='error')ref.current?.focus();},[phase,replay,position,total,reduced,settings.sound]);
 const onKey=(e:React.KeyboardEvent)=>{
  if(e.key==='Enter'&&!e.repeat){
   if(phase==='preview'){
    if(e.target instanceof HTMLElement&&e.target.getAttribute('role')==='tab')return;
    e.preventDefault();void start();
   }
   else if(phase==='counting'||phase==='card'){e.preventDefault();setClock(null);finishWalkout();}
   else if(phase==='result'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();(next??close)();}
  }
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(['starting','mystery','stopped'].includes(phase))void cancelOpening();else if(['preview','error','counting','card','result'].includes(phase))close();}
  if(e.key==='Tab'){
   const buttons=[...ref.current?.querySelectorAll<HTMLButtonElement>('button')??[]].filter(button=>!button.disabled&&button.tabIndex>=0);
   if(!buttons.length){e.preventDefault();return;}
   const first=buttons[0],last=buttons[buttons.length-1],active=(ref.current?.getRootNode() as Document|ShadowRoot).activeElement;
   if(e.shiftKey&&(active===first||active===ref.current)){e.preventDefault();last.focus();}
   else if(!e.shiftKey&&(active===last||active===ref.current)){e.preventDefault();first.focus();}
  }
 };
 const preview=phase==='preview'||phase==='starting';
 const OpenCta=style==='fut'?MetallicButton:BeButton;
 return <motion.div className={`po-opening-overlay po-phase-${phase} po-style-${style}`} role="dialog" aria-modal="true" aria-label="Cijfer openen" tabIndex={-1} ref={ref} onKeyDown={onKey} initial={{opacity:0,backdropFilter:style==='fut'?'none':'blur(0px)'}} animate={{opacity:1,backdropFilter:style==='fut'?'none':'blur(12px)'}} transition={{duration:reduced?.12:.28}}>
  <header className="po-opening-header"><div className="po-opening-brand"><span>{brand}</span></div><div className="po-opening-header-end"><span className="po-opening-count">CIJFER {String(position).padStart(2,'0')} <span aria-hidden="true">/</span> {String(total).padStart(2,'0')}</span>{style==='fut'&&phase==='mystery'&&<><button type="button" className="po-fut-abort" onClick={()=>{setClock(null);finishWalkout();}}>Direct tonen</button><button type="button" className="po-fut-abort" aria-label="Openen annuleren" onClick={()=>void cancelOpening()}>Annuleren</button></>}</div></header>
  <main className="po-opening-main"><LayoutGroup id="po-opening"><AnimatePresence mode="sync" initial={false}>
   {preview?<OpeningCard key="preview" result={result} reduced={reduced} preview>
    <div className="po-preview-chooser">
     <span className="po-chooser-label">Openingsstijl</span>
     <Tabs value={style} onValueChange={chooseStyle} variant="segment" sound={settings.sound} soundVolume={settings.volume}>
      <TabsList aria-label="Kies openingsstijl">
       <TabsTrigger value="cs2" disabled={phase==='starting'}>Case Opening</TabsTrigger>
       <TabsTrigger value="fut" disabled={phase==='starting'}>Stadionopening</TabsTrigger>
      </TabsList>
     </Tabs>
    </div>
    <div className="po-preview-action"><OpenCta className="po-primary po-open-card" disabled={phase==='starting'} sound={settings.sound} soundVolume={settings.volume} {...(style==='fut'?{paused:reduced}:{})} onClick={()=>void start()}><span>{phase==='starting'?'Openen…':'Open Cijfer'}</span><span className="po-open-card-end" aria-hidden="true"><kbd>Enter</kbd><svg viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></span></OpenCta></div>
   </OpeningCard>:phase==='result'?<ResultReveal key="result" result={result} reduced={reduced} style={style}/>:phase==='error'?<motion.div key="error" className="po-error" initial={{opacity:0}} animate={{opacity:1}}><h2>Openen is niet gelukt</h2><p>Je cijfer blijft verborgen. Probeer het opnieuw.</p><BeButton variant="secondary" sound={settings.sound} soundVolume={settings.volume} className="po-secondary" onClick={()=>void start()}>Opnieuw proberen</BeButton></motion.div>:<motion.section key="opening-stage" className={`po-opening-stage${phase==='stopped'?' po-opening-stopped':''}`} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:reduced?.12:.42}}>
    {style==='cs2'&&<div className="po-spin-context"><h1>{result.subject}</h1><p>{result.description}</p></div>}
    {!reduced&&clock?(style==='fut'?<FutWalkoutStage result={result} clock={clock} authorize={authorizeWalkout} beginCount={beginWalkoutCount} showCard={showWalkoutCard} complete={finishWalkout} fallback={finishWalkout} cue={walkoutCue}/>:<MysteryReel clock={clock} stopped={stopped} landed={landed} result={result.value} plan={plan}/>):<motion.div className="po-short-mystery" layoutId={reduced?undefined:'po-sealed-folio'} aria-hidden="true">?</motion.div>}
   </motion.section>}
  </AnimatePresence></LayoutGroup>
  <div className="po-announcement" role="status" aria-live="polite" aria-atomic="true">{phase==='card'||phase==='result'?`${result.subject}. Cijfer ${result.value}.`:phase==='saving'?'Cijfer opslaan…':''}</div></main>
  <footer className="po-opening-footer">{phase==='result'?<><p>{position} VAN {total} GEOPEND</p><div className="po-actions">{next&&<BeButton className="po-primary" sound={settings.sound} soundVolume={settings.volume} onClick={next}>Volgende openen</BeButton>}<BeButton variant="secondary" className="po-secondary" sound={settings.sound} soundVolume={settings.volume} onClick={close}>{returnLabel}</BeButton></div></>:phase==='error'?<BeButton variant="secondary" className="po-secondary" sound={settings.sound} soundVolume={settings.volume} onClick={close}>{returnLabel}</BeButton>:null}</footer>
 </motion.div>;
}
