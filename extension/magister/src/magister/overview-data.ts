import {normalizeGradeValue,parseGrade} from '../../../shared/results/grade-parser';
import type {ResultRecord} from '../../../shared/results/types';

export interface OverviewRow {
 id:string; columnId:string; nativeIds:string[]; value:string;
 subject:string; description:string; date:string; weight:string;
}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const id=(v:unknown):string=>/^[1-9]\d{0,19}$/.test(String(v))?String(v):'';
const str=(v:unknown,max:number):string=>typeof v==='string'&&v.trim().length<=max?v.trim():'';
const label=(s:unknown)=>{const text=str(s,32);return normalizeGradeValue(text)&&!['?','-','—'].includes(text)?text:'';};
const weight=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0?String(v):str(v,40);

/** Prefer a short, explicit result projection over forwarding the school's response. */
export function projectOverview(payload:unknown):OverviewRow[]{
 if(!obj(payload)||!Array.isArray(payload.Items)||payload.Items.length>2000)return [];
 const rows:OverviewRow[]=[];
 for(const raw of payload.Items){
  if(!obj(raw)||!obj(raw.CijferKolom)||!obj(raw.Vak))continue;
  const col=raw.CijferKolom,subject=str(raw.Vak.Omschrijving,300),abbr=str(raw.Vak.Afkorting,60);
  // A column type of 1 is an individual assessment in the inspected provider.
  if(!(col.KolomSoort===1||col.KolomSoort==='1')||col.HeeftOnderliggendeKolommen===true||raw.Inhalen===true||raw.Vrijstelling===true)continue;
  const resultId=id(raw.CijferId),columnId=id(col.Id),value=label(raw.CijferStr),date=str(raw.DatumIngevoerd,80);
  if(!resultId||!columnId||!value||!subject||!Number.isFinite(Date.parse(date)))continue;
  const column=typeof col.KolomNummer==='number'?String(col.KolomNummer):str(col.KolomNummer,40);
  const title=str(col.KolomKop,60);
  const nativeIds=abbr&&column?[...new Set([abbr+'_'+column+'_'+column,...(title?[abbr+'_'+title+'_'+column]:[])])]:[];
  rows.push({id:resultId,columnId,nativeIds,value,subject,description:str(col.WerkInformatieOmschrijving,300)||str(col.KolomOmschrijving,300),date,weight:weight(col.Weging)});
 }
 return rows;
}

/** Revalidate data from the page before using it, and never trust extra fields. */
export function readOverviewRows(input:unknown):OverviewRow[]{
 if(!Array.isArray(input)||input.length>2000)return [];
 const rows:OverviewRow[]=[];
 for(const row of input){
  if(!obj(row)||!Array.isArray(row.nativeIds)||row.nativeIds.length>2)continue;
  const resultId=id(row.id),columnId=id(row.columnId),subject=str(row.subject,300),value=label(row.value),date=str(row.date,80);
  if(!resultId||!columnId||!subject||!value||!Number.isFinite(Date.parse(date)))continue;
  rows.push({id:resultId,columnId,subject,value,date,description:str(row.description,300),weight:str(row.weight,40),nativeIds:row.nativeIds.map(x=>str(x,165)).filter(Boolean)});
 }
 return rows;
}

export function asOverviewRecord(row:OverviewRow):ResultRecord{
 const numeric=parseGrade(row.value)!==null;
 return {id:'overview:'+row.id,family:'progression',selfType:'resultaten.MagisterOverview',columnId:row.columnId||undefined,value:row.value,isCijfer:numeric,isLabel:!numeric,subject:row.subject,subjectId:'',description:row.description,date:row.date,weight:row.weight,period:'',testCode:'',aggregate:false};
}
