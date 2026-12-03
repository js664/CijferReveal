import {debug} from '../diagnostics';
import {createRoot,type Root} from 'react-dom/client';
import {OpeningOverlay} from '../opening/OpeningOverlay';
import {OpeningAudio} from '../opening/audio';
import type {OpeningStyle} from '../opening/fut-choreography';
import type {DisplayResult} from '../results/types';
import type {State} from '../state/schema';
import {command} from '../state/repository';
import {queue} from '../state/classifier';
import uiCSS from '../ui.css?inline';
export interface ExperienceOptions {brand?:string;returnLabel?:string;preloadAudio?:boolean;visibleResults?:()=>Set<string>;keepInteractive?:(node:HTMLElement)=>boolean;focusFallback?:()=>HTMLElement|null;}
export class Experience {
 private host:HTMLElement|null=null;private root:Root|null=null;private origin:HTMLElement|null=null;
 private originKey:string|null=null;private inerted:{node:HTMLElement;value:boolean}[]=[];private scroll='';private preferredStyle:OpeningStyle='cs2';
 readonly audio=new OpeningAudio(name=>chrome.runtime.getURL(`assets/${name}`));
 constructor(private state:()=>State|null,private changed:()=>Promise<void>,private options:ExperienceOptions={}){
  if(options.preloadAudio!==false)void this.audio.prepare();
  try{void chrome?.storage?.local?.get('poOpeningStyle').then(data=>{if(data?.poOpeningStyle==='fut'||data?.poOpeningStyle==='cs2')this.preferredStyle=data.poOpeningStyle;}).catch(()=>{});}catch{/* Non-extension test host */}
 }
 get active(){if(this.host&&!this.host.isConnected){this.close();return false;}return !!this.host;}
 private create(){
 this.host=document.createElement('div');this.host.className='po-experience-host';document.body.append(this.host);const shadow=this.host.attachShadow({mode:'closed'});const style=document.createElement('style');style.textContent=uiCSS;shadow.append(style);const mount=document.createElement('div');shadow.append(mount);this.root=createRoot(mount);
 }
 open(result:DisplayResult,origin:HTMLElement,scope:string){if(this.active){debug('opening.busy',{},'warn');return;}debug('opening.requested');void this.audio.prepare();this.origin=origin;this.originKey=origin.closest<HTMLElement>('.po-safe-native')?.dataset.poKey??null;this.create();
 this.inerted=[...document.body.children].filter(n=>n!==this.host&&n instanceof HTMLElement&&!this.options.keepInteractive?.(n as HTMLElement)).map(n=>({node:n as HTMLElement,value:(n as HTMLElement).inert}));this.inerted.forEach(({node})=>node.inert=true);this.scroll=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';
 const s=this.state();if(!s){this.close();return;}
 const visibleKeys=this.options.visibleResults?.()??new Set([...document.querySelectorAll<HTMLElement>('.po-safe-native.po-pending[data-po-key]')].map(card=>card.dataset.poKey));
 const replay=s.records[result.key]?.state==='opened';const rest=queue(s,scope).filter(r=>r.key!==result.key&&visibleKeys.has(r.key)).map(r=>r.display!);const results=[{display:result,replay},...rest.map(display=>({display,replay:false}))];let index=0;
 const settings={...s.settings};
 const commit=async(r:DisplayResult)=>{await command({kind:'open',key:r.key,version:r.version,scope,generation:s.resetGeneration});window.setTimeout(()=>{void this.changed().catch(()=>{/* The durable open succeeded; refresh native grade data after the reveal. */});},150);};
 const cancel=async(r:DisplayResult)=>{await command({kind:'cancel-open',key:r.key,version:r.version,scope,generation:s.resetGeneration});await this.changed();};
 const setStyle=(nextStyle:OpeningStyle)=>{this.preferredStyle=nextStyle;try{void chrome?.storage?.local?.set({poOpeningStyle:nextStyle}).catch(()=>{});}catch{/* Non-extension test host */}};
 const render=()=>{const current=results[index];this.root!.render(<OpeningOverlay returnLabel={this.options.returnLabel} brand={this.options.brand} key={`${current.display.key}:${index}`} result={current.display} replay={current.replay} settings={settings} audio={this.audio} commit={commit} cancel={cancel} close={()=>this.close()} next={index<results.length-1?()=>{index++;render();}:undefined} position={index+1} total={results.length} initialStyle={this.preferredStyle} onStyleChange={setStyle}/>);};render();
 }
 close(){if(this.host)debug('opening.closed');this.root?.unmount();this.host?.remove();this.host=null;this.root=null;this.audio.stop();this.inerted.forEach(({node,value})=>node.inert=value);if(this.inerted.length)document.documentElement.style.overflow=this.scroll;this.inerted=[];
 let target=this.origin?.isConnected?this.origin:null;
 if(!target&&this.originKey)target=document.querySelector<HTMLElement>(`[data-po-key="${this.originKey}"]`);
 if(target?.isConnected)target.focus({preventScroll:true});else (this.options.focusFallback?.()??document.querySelector<HTMLButtonElement>('.po-open'))?.focus();this.origin=null;this.originKey=null;
 }
 dispose(){this.close();this.audio.dispose();}
}
