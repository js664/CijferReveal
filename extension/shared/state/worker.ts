import {migrate} from './migrations';
import {newState} from './schema';
import {noteCoverage,markOpened,cancelOpened,resetOpenedResults} from './classifier';
import {observeLogicalResults} from './logical-results';
import {LIVE_PROFILE} from '../results/validation-profile';
import type {Command} from './repository';
import {debug,errorData} from '../diagnostics';
export function registerStorageWorker(authorizeCommand:(message:unknown,sender:chrome.runtime.MessageSender,id:string,popupUrl:string)=>Command|null){
let transaction=Promise.resolve();
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
 const c=authorizeCommand(message,sender,chrome.runtime.id,chrome.runtime.getURL('popup.html'));if(!c)return;
 transaction=transaction.then(async()=>{const started=performance.now();debug('storage.command-started',{kind:c.kind,count:c.kind==='observe'?c.inputs.length:0});try{
  const stored=await chrome.storage.local.get('poState');
  // The reset button also recovers corrupt local storage. Normal resets keep
  // known result identities so open tabs can immediately offer those packs.
  let state;try{state=migrate(stored.poState);}catch(error){debug('storage.migration-failed',{kind:c.kind,...errorData(error)},'error');if(c.kind!=='reset')throw error;state=newState();}
  switch(c.kind){
   case 'read':break;
   case 'observe':
    await observeLogicalResults(state,c.inputs,undefined,c.scope&&c.recentFamily?{scope:c.scope,family:c.recentFamily}:undefined);
    if(c.scope)noteCoverage(state,c.scope,c.surface,LIVE_PROFILE);break;
   case 'open':markOpened(state,c.key,c.version,c.scope,undefined,c.generation);break;
   case 'cancel-open':cancelOpened(state,c.key,c.version,c.scope,c.generation);break;
   case 'settings':state.settings=c.settings;break;
   case 'clear-collection':state.collection=[];break;
   case 'reset':resetOpenedResults(state);break;
  }
  await chrome.storage.local.set({poState:state});debug('storage.command-completed',{kind:c.kind,durationMs:Math.round(performance.now()-started),records:Object.keys(state.records).length,collection:state.collection.length,generation:state.resetGeneration});reply({ok:true,state});
 }catch(reason){debug('storage.command-failed',{kind:c.kind,...errorData(reason)},'error');reply({ok:false,error:'Lokale gegevens kunnen niet veilig worden verwerkt.'});}});
 return true;
});

}
