import {motion} from 'motion/react';
import {BorderBeam} from 'border-beam';
import type {ReactNode,CSSProperties} from 'react';
import {useLayoutEffect} from 'react';
import type {DisplayResult} from '../results/types';
import {TiltCard} from './TiltCard';
import {BEAM_SHADOW_CSS,registerBeamProperties} from './beam';
import {Particles} from './particles';
import {tierFor} from './tiers';
import {futRankFor,futRankLabel,subjectCrest,type OpeningStyle} from './fut-choreography';
import {parseSomtodayDate} from '../results/date-parser';
import {gradeCardArtwork} from './grade-card-art';

/** Shared material, light, beam and pointer glare for the preview and result. */
export function OpeningCard({result,reduced,preview=false,style='cs2',children}:{result:DisplayResult;reduced:boolean;preview?:boolean;style?:OpeningStyle;children:ReactNode}){
 const tier=tierFor(preview?null:result.grade);
 const rank=!preview&&style==='fut'?futRankFor(result.grade):null;
 const art=rank?gradeCardArtwork(result):null;
 const date=parseSomtodayDate(result.date);
 useLayoutEffect(()=>{registerBeamProperties();},[]);
 return <motion.div className={`po-result po-tier-${tier.name}${preview?' po-preview':''}${rank?` po-result-fut po-fut-rank-${rank}`:''}`} style={{'--po-tier':art?.color??tier.color,'--po-grade-card-art':art&&`url("${art.url}")`} as CSSProperties}
  data-card-art={art?.name}
  initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:reduced?.12:.3}}>
  {!reduced&&!rank&&<Particles grade={preview?null:result.grade}/>}
  <div className="po-result-light" aria-hidden="true"/>
  <TiltCard reduced={reduced}>
   <motion.div layoutId={reduced?undefined:preview?'po-sealed-folio':'po-opening-folio'} className="po-result-folio"
    transition={{layout:{duration:.5,ease:[.22,1,.36,1]}}}>
    {!rank&&<div className="po-folio-beam" aria-hidden="true"><BorderBeam css={BEAM_SHADOW_CSS} size="md" colorVariant="mono" strength={.32} active={!reduced} theme="dark" borderRadius={12} style={{width:'100%',height:'100%'}}><div/></BorderBeam></div>}
    <div className="po-result-content">
     {rank&&<div className="po-result-folio-top"><span className="po-result-seal" aria-hidden="true">{subjectCrest(result.subject)}</span><span className="po-result-rank-label">{futRankLabel(rank).toUpperCase()}</span></div>}
     {preview?<div className="po-preview-body"><div className="po-preview-details"><h2 className="po-subject">{result.subject}</h2><p className="po-description">{result.description}</p>{Number.isFinite(date.getTime())&&<time className="po-preview-date" dateTime={result.date}>{new Intl.DateTimeFormat('nl-NL',{day:'numeric',month:'long'}).format(date)}</time>}</div><span className="po-preview-grade" aria-hidden="true">?</span></div>:<><h2 className="po-subject" title={rank?result.subject:undefined}>{result.subject}</h2><p className="po-description" title={rank?result.description:undefined}>{result.description}</p></>}
     {children}
    </div>
    <div className="po-result-folio-glare" aria-hidden="true"/>
   </motion.div>
  </TiltCard>
 </motion.div>;
}
