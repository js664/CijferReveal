import {fieldText} from './dom-card';

// Somtoday Mod 5.5 sets this class before starting its numeric count-up and
// keeps it on the element after the animation. Do not treat it as "ready".
const MOD_MARKER='mod-animation-finished';
const MINIMUM_WINDOW_MS=3600;
const QUIET_WINDOW_MS=240;
interface Animation {started:number;changed:number;last:string;timer:number|undefined;done:boolean}
const animations=new WeakMap<HTMLElement,Animation>();

/** Sample actual DOM text, not the snapshot CijferReveal saved while masking. */
export function waitForModGrade(grade:HTMLElement|null,rescan:()=>void):boolean{
 if(!grade?.classList.contains(MOD_MARKER))return false;
 const now=performance.now(),text=fieldText(grade);
 let state=animations.get(grade);
 if(!state){
  // The Mod cannot animate a literal "?" (our mask) or a letter grade.
  if(!/^(?:10|[0-9])(?:[,.][0-9]+)?$/.test(text))return false;
  state={started:now,changed:now,last:text,timer:undefined,done:false};
  animations.set(grade,state);
 }
 if(state.done)return false;
 if(text!=='?'&&text!==state.last){state.last=text;state.changed=now;}
 const remaining=Math.max(MINIMUM_WINDOW_MS-(now-state.started),QUIET_WINDOW_MS-(now-state.changed));
 if(remaining<=0){state.done=true;return false;}
 if(state.timer===undefined){
  const tracked=state;
  tracked.timer=window.setTimeout(()=>{tracked.timer=undefined;if(grade.isConnected)rescan();},remaining+1);
 }
 return true;
}
