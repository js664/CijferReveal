import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {OpeningOverlay,type OpeningProps} from '../shared/opening/OpeningOverlay';
import {OpeningAudio} from '../shared/opening/audio';
import {futRankFor,futRankLabel,futScheduleFor,subjectCrest} from '../shared/opening/fut-choreography';
import {gradeCardArtwork,gradeCardWeight} from '../shared/opening/grade-card-art';
import {key,version} from './fixtures';

vi.mock('../shared/opening/FutWalkoutStage',()=>({
 loadWalkout:vi.fn(async()=>({})),
 FutWalkoutStage:({authorize,showCard,complete}:{authorize:()=>Promise<boolean>;showCard:()=>void;complete:()=>void})=><>
  <button onClick={()=>void authorize().then(saved=>{if(saved)showCard();})}>Laatste scènecue</button>
  <button onClick={complete}>Scène afgerond</button>
 </>,
}));

beforeEach(()=>{
 vi.stubGlobal('matchMedia',()=>({matches:false,addEventListener(){},removeEventListener(){}}));
 vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(null);
});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});

function setup(overrides:Partial<OpeningProps>={}){
 const audio=new OpeningAudio(()=>'');
 vi.spyOn(audio,'unlock').mockResolvedValue();
 const props:OpeningProps={
  result:{key,version,subject:'Wiskunde A',description:'Hoofdstuk 3',date:'2026-10-04',weight:'2',value:'8,3',grade:8.3},
  settings:{sound:false,volume:0,motion:'system'},audio,commit:vi.fn(async()=>{}),cancel:vi.fn(async()=>{}),
  close:vi.fn(),position:1,total:1,initialStyle:'fut',...overrides,
 };
 render(<OpeningOverlay {...props}/>);
 return props;
}

async function open(){
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:/Open Cijfer/i}));});
}

it.each([
 [null,'standard','Standaard',4600],[4.2,'standard','Standaard',4600],[5.5,'board','Board',5200],
 [7.49,'board','Board',5200],[7.5,'walkout','Walkout',6400],[9.49,'walkout','Walkout',6400],
 [9.5,'icon','Icoon',6900],[10,'icon','Icoon',6900],
] as const)('maps grade %s to %s and its reveal timing',(grade,rank,label,duration)=>{
 expect(futRankFor(grade)).toBe(rank);
 expect(futRankLabel(rank)).toBe(label);
 expect(futScheduleFor(rank).revealMs).toBe(duration);
});


it('uses the subject to make a crest',()=>{
 expect(subjectCrest('Wiskunde A')).toBe('WA');
 expect(subjectCrest('Nederlands')).toBe('N');
 expect(subjectCrest('  ')).toBe('CR');
});

it.each([
 [4.8,'4,8','crimson'],[5.5,'5,5','bronze'],[6.5,'6,5','steel'],
 [7.5,'7,5','gold'],[8.5,'8,5','electric'],[9.5,'9,5','iridescent'],
 [null,'O','crimson'],[null,'ZG','steel'],
] as const)('uses the right artwork for grade %s (%s)',(grade,value,art)=>{
 expect(gradeCardArtwork({grade,value}).url).toMatch(new RegExp(`/assets/grade-cards/${art}\\.webp$`));
});

it('formats a weighting without a duplicate multiplication sign',()=>{
 expect(gradeCardWeight('2 ×')).toBe('2×');
 expect(gradeCardWeight('0,5')).toBe('0,5×');
 expect(gradeCardWeight('')).toBe('');
});

it('allows switching from Case Opening to Stadionopening before starting',()=>{
 const onStyleChange=vi.fn();
 setup({initialStyle:'cs2',onStyleChange});
 const tab=screen.getByRole('tab',{name:'Stadionopening'});
 expect(tab.getAttribute('aria-selected')).toBe('false');
 fireEvent.click(tab);
 expect(tab.getAttribute('aria-selected')).toBe('true');
 expect(onStyleChange).toHaveBeenCalledWith('fut');
});

it('shows the grade only after the final cue and successful save',async()=>{
 let acknowledge!:()=>void;
 const commit=vi.fn(()=>new Promise<void>(resolve=>{acknowledge=resolve;}));
 setup({commit});
 expect(document.querySelector('[data-card-art]')).toBeNull();
 await open();
 expect(commit).not.toHaveBeenCalled();
 expect(screen.queryByRole('img',{name:'Cijfer 8,3'})).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Laatste scènecue'}));
 expect(commit).toHaveBeenCalledTimes(1);
 expect(screen.getByRole('status').textContent).toBe('Cijfer opslaan…');
 expect(screen.queryByRole('img',{name:'Cijfer 8,3'})).toBeNull();
 await act(async()=>acknowledge());
 expect(screen.getByRole('status').textContent).toBe('Wiskunde A. Cijfer 8,3.');
 expect(screen.queryByRole('img',{name:'Cijfer 8,3'})).toBeNull();
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Scène afgerond'}));});
 expect(screen.getByRole('img',{name:'Cijfer 8,3'})).toBeTruthy();
 expect(document.querySelector('[data-card-art="gold"]')).toBeTruthy();
 expect(screen.getByText('4 okt 2026')).toBeTruthy();
 expect(screen.getByText('Weging 2×')).toBeTruthy();
 expect(commit).toHaveBeenCalledTimes(1);
});

it('Escape closes a walkout without writing or rolling back an opening',async()=>{
 const {close,commit,cancel}=setup();
 await open();
 fireEvent.keyDown(screen.getByRole('dialog'),{key:'Escape'});
 expect(close).toHaveBeenCalledOnce();
 expect(commit).not.toHaveBeenCalled();
 expect(cancel).not.toHaveBeenCalled();
});

it('skip opens once and replay avoids a second write',async()=>{
 const {commit}=setup({replay:true});
 await open();
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Direct tonen'}));});
 expect(commit).not.toHaveBeenCalled();
 expect(screen.getByRole('img',{name:'Cijfer 8,3'})).toBeTruthy();
});

it('keeps the result hidden on save failure and retries cleanly',async()=>{
 const commit=vi.fn().mockRejectedValueOnce(new Error('Storage failure')).mockResolvedValueOnce(undefined);
 setup({commit});
 await open();
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Direct tonen'}));});
 expect(screen.queryByRole('img',{name:'Cijfer 8,3'})).toBeNull();
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Opnieuw proberen'}));});
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Direct tonen'}));});
 expect(commit).toHaveBeenCalledTimes(2);
 expect(screen.getByRole('img',{name:'Cijfer 8,3'})).toBeTruthy();
});

it('reduced motion reveals the original nonnumeric value without mounting the scene',async()=>{
 const props=setup({settings:{sound:false,volume:0,motion:'reduce'}});
 props.result.value='ZG';
 props.result.grade=null;
 await open();
 expect(screen.queryByRole('button',{name:'Laatste scènecue'})).toBeNull();
 expect((await screen.findByRole('img',{name:'Cijfer ZG'})).textContent).toBe('ZG');
 expect(props.commit).toHaveBeenCalledTimes(1);
});
