export type OpeningStyle = 'cs2' | 'fut';
export type FutRank = 'standard' | 'board' | 'walkout' | 'icon';

export function futRankFor(grade:number|null):FutRank{
 if(grade===null||grade<5.5)return 'standard';
 if(grade<7.5)return 'board';
 if(grade<9.5)return 'walkout';
 return 'icon';
}

export function subjectCrest(subject:string):string{
 return subject.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join('').toLocaleUpperCase('nl-NL')||'CR';
}

export function futScheduleFor(rank:FutRank){
 return {revealMs:{standard:4600,board:5200,walkout:6400,icon:6900}[rank]};
}

export function futRankLabel(rank:FutRank):string{
 return {standard:'Standaard',board:'Board',walkout:'Walkout',icon:'Icoon'}[rank];
}
