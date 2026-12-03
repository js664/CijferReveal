import type {DisplayResult} from '../results/types';
import {parseSomtodayDate} from '../results/date-parser';
import {isLowResult,tierFor} from './tiers';

const dateLabel=new Intl.DateTimeFormat('nl-NL',{day:'numeric',month:'short',year:'numeric'});

export function gradeCardArtwork({grade,value}:Pick<DisplayResult,'grade'|'value'>){
 const tier=tierFor(grade===null&&isLowResult(grade,value)?0:grade);
 const name=tier.name==='neutral'?'steel':tier.name;
 const path=`assets/grade-cards/${name}.webp`;
 return {name,color:tier.color,url:import.meta.env.PO_PACKAGED?chrome.runtime.getURL(path):`${import.meta.env.BASE_URL}${path}`};
}

export function loadGradeCardArt(url:string):Promise<HTMLImageElement|undefined>{
 const image=new Image();
 image.src=url;
 return image.decode().then(()=>image,()=>undefined);
}

export function gradeCardDate(value:string){
 const date=parseSomtodayDate(value);
 return Number.isFinite(date.getTime())?dateLabel.format(date):'';
}

export function gradeCardWeight(value:string){
 const weight=value.trim().replace(/\s*(?:x|×|keer)$/i,'');
 return weight?`${weight}×`:'';
}
