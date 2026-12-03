import {motion} from 'motion/react';
import type {CSSProperties} from 'react';
import type {DisplayResult} from '../results/types';
import type {OpeningStyle} from './fut-choreography';
import {OpeningCard} from './OpeningCard';
import {gradeCardDate,gradeCardWeight} from './grade-card-art';

export function ResultReveal({result,reduced,style='cs2'}:{result:DisplayResult;reduced:boolean;style?:OpeningStyle}){
 const date=style==='fut'?gradeCardDate(result.date):'';
 const weight=gradeCardWeight(result.weight);
 return <OpeningCard result={result} reduced={reduced} style={style}>
  <motion.div className="po-grade" role="img" aria-label={`Cijfer ${result.value}`}
   style={style==='fut'?{'--po-fut-grade-width':`${Math.min(36,164/Math.max(3,Array.from(result.value).length))}cqw`} as CSSProperties:undefined}
   initial={{scale:reduced?1:.96}} animate={{scale:1}} transition={{duration:reduced?.12:.36,ease:[.16,1,.36,1]}}>
   {result.value}
  </motion.div>
  {style==='fut'?((date||weight)&&<div className="po-fut-card-meta">
   {date&&<time dateTime={result.date}>{date}</time>}
   {weight&&<span>Weging {weight}</span>}
  </div>):<p className="po-result-weight">Weging <span>{weight}</span></p>}
 </OpeningCard>;
}
