import type {State,Settings} from './schema';
import type {ClassifiedInput} from './classifier';
import type {Family,Surface} from '../results/types';
import {debug,errorData} from '../diagnostics';
export type Command={kind:'read'}|{kind:'observe';inputs:ClassifiedInput[];scope:string|null;surface:Surface;recentFamily?:Family}|{kind:'open'|'cancel-open';key:string;version:string;scope:string;generation:number}|{kind:'settings';settings:Settings}|{kind:'clear-collection'}|{kind:'reset'};
export async function command(command:Command):Promise<State>{
 try{const result=await chrome.runtime.sendMessage({protocol:'po/storage',command});
 if(!result?.ok)throw new Error(result?.error??'Opslaan niet gelukt. Opnieuw proberen.');return result.state;
 }catch(reason){debug('storage.client-failed',{kind:command.kind,...errorData(reason)},'error');throw reason;}
}
