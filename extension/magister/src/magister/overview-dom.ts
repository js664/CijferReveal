import {normalizeGradeValue} from '../../../shared/results/grade-parser';
import {type OverviewRow} from './overview-data';

const study='#st-grades-container .st-grade-table';
const native='#cijfers-container #cijferoverzichtgrid';
export const overviewSelector=study+','+native;
const localDate=new Intl.DateTimeFormat('nl-NL',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'});
const months='januari februari maart april mei juni juli augustus september oktober november december'.split(' ');
export const normalized=(value:string)=>normalizeGradeValue(value)?.toLocaleLowerCase('nl-NL')??'';
function cleanGrade(value:string){
 const grade=normalizeGradeValue(value);
 if(!grade||grade.length>16||/^(?:\?|[-—]|n\.?v\.?t\.?|inhalen|vrijstelling)$/i.test(grade))return '';
 // No layout filler, percentage, placeholder, or caption can create a reveal.
 return /^(?:(?:[1-9](?:[,.]\d{1,2})?|10(?:[,.]0{1,2})?|0(?:[,.]\d{1,2})?)|[\p{L}]{1,5}|\*)$/u.test(grade)?grade:'';
}
export function displayedDay(date:string){
 if(!date||!Number.isFinite(Date.parse(date)))return '';
 return localDate.format(new Date(date));
}
function titleDate(value:string){
 const exact=value.match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i);
 if(!exact)return '';
 const month=months.indexOf(exact[2].toLowerCase())+1,day=Number(exact[1]);
 if(!month||day<1||day>31)return '';
 return exact[3]+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0')+'T12:00:00+01:00';
}
function visible(node:HTMLElement){
 for(let element:HTMLElement|null=node;element&&element!==document.body;element=element.parentElement){
  if(element.hidden||element.inert||element.getAttribute('aria-hidden')==='true')return false;
  const css=getComputedStyle(element);
  if(css.display==='none'||css.visibility==='hidden'||css.visibility==='collapse')return false;
 }
 return true;
}
export interface OverviewCell {
 cell:HTMLTableCellElement; grade:HTMLElement|null; row:OverviewRow;
}
function cellText(cell:HTMLTableCellElement){
 const wrapped=cell.querySelector(':scope > [data-po-magister-wrapped]')?.textContent;
 if(wrapped!==null&&wrapped!==undefined)return wrapped;
 return [...cell.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE).map(node=>node.textContent??'').join(' ');
}
const safeSubject=(value:string)=>{const s=value.trim();return s.length>0&&s.length<=300?s:'';};
const disqualified='.column-type-2,.column-underlying,.empty,.inh,.vr,.average,.gemiddelde,.computed,.non-numeric';

/** Use only visible assessments and never infer their type from the numeric value. */
export function findOverviewCells(root:Document,observed:OverviewRow[],readTitle:(cell:HTMLElement)=>string=(cell)=>cell.title):OverviewCell[]{
 const result:OverviewCell[]=[];
 for(const cell of root.querySelectorAll<HTMLTableCellElement>(study+' td[id].column-type-1')){
  if(!visible(cell)||cell.matches(disqualified)||!/^[1-9]\d{0,19}$/.test(cell.id))continue;
  const value=cleanGrade(cellText(cell)),subject=safeSubject(cell.closest('tr')?.querySelector(':scope > th')?.textContent??'');
  if(!value||!subject)continue;
  const exact=observed.filter(row=>row.id===cell.id&&normalized(row.subject)===normalized(subject)&&normalized(row.value)===normalized(value));
  if(exact.length===1){result.push({cell,grade:null,row:exact[0]});continue;}
  if(exact.length>1)continue;
  // Study Tools can draw its table from its isolated world. Use only its
  // positively typed, already displayed cell and stable per-result ID.
  const parts=readTitle(cell).split('\n'),description=parts[1]?.trim().slice(0,300)??'';
  const cellWeight=parts[4]?.match(/\((\d{1,4}(?:[.,]\d{1,2})?)x\)\s*$/)?.[1]??'';
  result.push({cell,grade:null,row:{id:cell.id,columnId:'',nativeIds:[],value,subject,description:description==='?'?'':description,date:titleDate(parts[0]??''),weight:cellWeight}});
 }
 for(const grade of root.querySelectorAll<HTMLElement>(native+' td .grade[id]')){
  const cell=grade.closest('td');if(!cell||!visible(cell)||grade.matches(disqualified)||cell.matches(disqualified))continue;
  const value=cleanGrade(grade.textContent??'');if(!value)continue;
  const subject=safeSubject(cell.closest('tr')?.querySelector('td > .text, th')?.textContent??'');
  if(!subject)continue;
  const matches=observed.filter(row=>row.nativeIds.includes(grade.id)&&normalized(row.subject)===normalized(subject)&&normalized(row.value)===normalized(value));
  if(matches.length===1)result.push({cell,grade,row:matches[0]});
 }
 // A duplicated result ID or duplicate native match is not a reliable target.
 const counts=new Map<string,number>();
 for(const match of result)counts.set(match.row.id,(counts.get(match.row.id)??0)+1);
 return result.filter(match=>counts.get(match.row.id)===1);
}
