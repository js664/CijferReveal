import {Bridge,type LiveRecord} from '../../../shared/content/bridge';
import type {Experience} from '../../../shared/content/experience';
import {recordIdentityKey} from '../../../shared/results/identity';
import type {ResultRecord} from '../../../shared/results/types';
import {asOverviewRecord,readOverviewRows,type OverviewRow} from './overview-data';
import {displayedDay,findOverviewCells,normalized} from './overview-dom';
import {gradeRoute,loginVisible} from './lifecycle';

export function overviewView(root:Document,url:Pick<Location,'pathname'|'hash'>) {
 return gradeRoute(url)&&!loginVisible(root)&&(/^#\/cijfers\/cijferoverzicht(?:\/|\?|$)/i.test(url.hash)||!!root.querySelector('#st-grades-container .st-grade-table'));
}
type Mask={value:HTMLElement;wrapped:boolean;attrs:Map<HTMLElement,Map<string,string>>};
type Attachment={button:HTMLButtonElement;mask?:Mask};
const occurrence=(a:ResultRecord,r:OverviewRow)=>{
 if(normalized(a.subject)!==normalized(r.subject)||normalized(a.value)!==normalized(r.value))return false;
 const day=displayedDay(r.date);
 if(!day||day!==displayedDay(a.date))return false;
 if(r.columnId&&a.columnId)return r.columnId===a.columnId;
 return !!r.description&&normalized(r.description)===normalized(a.description)&&!!r.weight&&normalized(r.weight).replace(',','.')===normalized(a.weight).replace(',','.');
};
export class MagisterOverview {
 private account:string|null=null;
 private scope:string|null=null;
 private attachments=new Map<HTMLTableCellElement,Attachment>();
 private snapshots=new Map<string,{account:string;year:string;rows:OverviewRow[]}>();
 private stamp='';
 private pending=false;
 private frame=0;
 private revision=0;
 constructor(private bridge:Bridge,private experience:Experience){}
 start(){window.addEventListener('message',this.fromPage);}
 private fromPage=(event:MessageEvent)=>{
  if(event.source!==window||event.origin!==location.origin||!gradeRoute(location)||event.data?.protocol!=='po/magister-overview')return;
  const {account,year}=event.data;
  if(typeof account!=='string'||typeof year!=='string'||!/^\d{1,20}$/.test(account)||!/^\d{1,20}$/.test(year)||loginVisible(document))return;
  if(this.account&&account!==this.account)return;
  // Do not retain snapshots of an old year; a single current response can
  // prove otherwise ambiguous native Kendo cells only while it matches them.
  this.snapshots.delete(account);
  if(this.snapshots.size>=4){const first=this.snapshots.keys().next().value;if(first)this.snapshots.delete(first);}
  this.snapshots.set(account,{account,year,rows:readOverviewRows(event.data.rows)});
  this.schedule();
 };
 setAccount(account:string|null,scope:string|null=null){
  this.scope=scope;
  if(this.account!==account){this.account=account;this.stamp='';this.revision++;this.detach();if(account)for(const id of this.snapshots.keys())if(id!==account)this.snapshots.delete(id);}
  if(account)this.schedule();else this.snapshots.clear();
 }
 forgetRecords(){this.stamp='';this.schedule();}
 private restore(mask:Mask|undefined){
  if(!mask)return;
  mask.value.removeAttribute('data-po-magister-value-hidden');
  if(mask.wrapped&&mask.value.parentNode)mask.value.replaceWith(...mask.value.childNodes);
  for(const [node,attrs] of mask.attrs)for(const [attr,value] of attrs)if(!node.hasAttribute(attr))node.setAttribute(attr,value);
 }
 private detach(){
  for(const a of this.attachments.values()){this.restore(a.mask);a.button.remove();}
  this.attachments.clear();
 }
 clearView(){this.revision++;this.stamp='';if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;this.detach();}
 dispose(){this.clearView();window.removeEventListener('message',this.fromPage);this.snapshots.clear();}
 schedule(){
  if(!this.frame&&this.account&&overviewView(document,location)){this.frame=requestAnimationFrame(()=>{this.frame=0;void this.reconcile().catch(()=>this.detach());});}
 }
 visibleResultKeys(){
  // Only current, visible anchors are eligible for queueing in the overlay.
  const keys=new Set<string>();
  for(const [cell,{button}] of this.attachments)if(cell.isConnected&&button.dataset.poMagisterKey)keys.add(button.dataset.poMagisterKey);
  return keys;
 }
 private mask(cell:HTMLTableCellElement,valueElement:HTMLElement|null):Mask{
  const node=valueElement??document.createElement('span');
  if(!valueElement){
   node.setAttribute('data-po-magister-wrapped','');
   const texts=[...cell.childNodes].filter(ch=>ch.nodeType===Node.TEXT_NODE);
   if(texts[0])texts[0].before(node);else cell.prepend(node);
   node.append(...texts);
  }
  const attrs=new Map<HTMLElement,Map<string,string>>();
  for(const candidate of new Set([cell,node])){
   const stash=new Map<string,string>();
   for(const name of ['title','aria-label','aria-description','aria-valuetext']){const value=candidate.getAttribute(name);if(value!==null){stash.set(name,value);candidate.removeAttribute(name);}}
   attrs.set(candidate,stash);
  }
  node.setAttribute('data-po-magister-value-hidden','');
  return {value:node,wrapped:!valueElement,attrs};
 }
 private buttonFor(cell:HTMLTableCellElement){
  let a=this.attachments.get(cell);
  if(a&&!a.button.isConnected){this.restore(a.mask);this.attachments.delete(cell);a=undefined;}
  if(!a){
   const button=document.createElement('button');button.type='button';button.className='po-magister-cell-button';
   a={button};this.attachments.set(cell,a);cell.append(button);
  }
  return a;
 }
 private async reconcile(){
  if(this.pending||!this.account||!this.scope||this.bridge.activeScope!==this.scope||!overviewView(document,location))return;
  const snapshot=this.snapshots.get(this.account);
  const nativeYear=document.querySelector<HTMLSelectElement>('#aanmeldingenSelect')?.value;
  const observed=snapshot&&(!nativeYear||nativeYear===snapshot.year)?snapshot.rows:[];
  const cells=findOverviewCells(document,observed,node=>node.title||this.attachments.get(node as HTMLTableCellElement)?.mask?.attrs.get(node)?.get('title')||'');
  const current=new Set(cells.map(cell=>cell.cell));
  for(const [cell,a] of this.attachments)if(!current.has(cell)){this.restore(a.mask);a.button.remove();this.attachments.delete(cell);}
  const recent=[...this.bridge.records.values()].filter(({record})=>record.selfType==='resultaten.MagisterRecent');
  const byCell=cells.map(target=>{
   const matches=recent.filter(entry=>occurrence(entry.record,target.row));
   const record=matches.length===1?matches[0].record:asOverviewRecord(target.row);
   return {target,record};
  });
  const ingest=byCell.map(({record})=>record).filter(record=>record.selfType==='resultaten.MagisterOverview');
  const next=JSON.stringify(ingest);
  if(this.stamp!==next){
   this.stamp=next;
   if(ingest.length>0){
    // Mask a proven new assessment while asynchronous local storage catches up.
    for(const {target:{cell,grade},record} of byCell){
     if(record.selfType!=='resultaten.MagisterOverview')continue;
     const existing=this.bridge.records.get(recordIdentityKey(record));
     const saved=existing?this.bridge.state?.records[existing.key]:undefined;
     if(existing&&saved?.state==='opened'&&saved.version===existing.version&&JSON.stringify(existing.record)===JSON.stringify(record))continue;
     const a=this.buttonFor(cell);if(!a.mask)a.mask=this.mask(cell,grade);
     if(a.button.textContent!=='Open cijfer')a.button.textContent='Open cijfer';
     a.button.disabled=true;a.button.removeAttribute('data-po-magister-key');
    }
    this.pending=true;const revision=this.revision;
    try{await this.bridge.ingest({protocol:'po/1',scope:this.bridge.activeScope,surface:'subject',complete:false,records:ingest});}
    finally{this.pending=false;}
    if(revision!==this.revision||this.scope!==this.bridge.activeScope||!overviewView(document,location)){this.schedule();return;}
   }
  }
  for(const {target:{cell,grade},record} of byCell){
   const live=this.bridge.records.get(recordIdentityKey(record));
   const stored=live?this.bridge.state?.records[live.key]:undefined;
   if(!live||!stored?.display||stored.version!==live.version||live.scope!==this.scope||!cell.isConnected)continue;
   const a=this.buttonFor(cell);
   a.button.disabled=false;
   const opened=stored.state==='opened';
   if(opened&&a.mask){this.restore(a.mask);a.mask=undefined;}
   if(!opened&&!a.mask)a.mask=this.mask(cell,grade);
   const name=opened?'Opnieuw openen':'Open cijfer';
   if(a.button.textContent!==name)a.button.textContent=name;
   a.button.dataset.poMagisterKey=live.key;
   a.button.onclick=event=>{
    event.stopPropagation();
    const currentLive=this.bridge.records.get(recordIdentityKey(record)) as LiveRecord|undefined;
    const result=currentLive?this.bridge.state?.records[currentLive.key]:undefined;
    if(currentLive&&result?.display&&result.version===currentLive.version&&this.bridge.activeScope===currentLive.scope)this.experience.open(result.display,event.currentTarget as HTMLElement,currentLive.scope);
   };
  }
 }
}
