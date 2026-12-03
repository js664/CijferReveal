import {it,expect} from 'vitest';
import {newState,defaultSettings} from '../shared/state/schema';
import {migrate} from '../shared/state/migrations';
import {classify,markOpened} from '../shared/state/classifier';
import {record,key,scope,version} from './fixtures';
import {LIVE_PROFILE} from '../shared/results/validation-profile';

function opened(){
 const state=newState();
 classify(state,{record:record(),key,scope,version},LIVE_PROFILE,1);
 markOpened(state,key,version,scope,2);
 return state;
}
it('repairs invalid settings individually while preserving valid choices',()=>{
 const state=opened();
 expect(migrate({...state,settings:{sound:false,volume:NaN,motion:'reduce'}}).settings).toEqual({sound:false,volume:defaultSettings.volume,motion:'reduce'});
 expect(migrate({...state,settings:{sound:'false',volume:0,motion:'unsupported'}}).settings).toEqual({...defaultSettings,volume:0});
});
it('rejects corrupted record and alias display snapshots consistently',()=>{
 const state=opened(),display=state.records[key].display!;
 const alias={scope,family:'progression',rawVersion:version,signature:'d'.repeat(64),logicalKey:key,numeric:true,firstSeen:1,display};
 for(const patch of [{value:''},{grade:Infinity},{grade:null},{description:42},{key:'wrong'}]){
  expect(()=>migrate({...state,records:{[key]:{...state.records[key],display:{...display,...patch}}}})).toThrow();
  expect(()=>migrate({...state,aliases:{[key]:{...alias,display:{...display,...patch}}}})).toThrow();
 }
});
it('drops corrupt inventory entries without discarding usable opened results',()=>{
 const state=opened(),entry=state.collection[0];
 const loaded=migrate({...state,collection:[entry,{...entry,value:''},{...entry,grade:Infinity},{...entry,scope:'bad'},{...entry,openedAt:NaN}]});
 expect(loaded.collection).toEqual([entry]);
 expect(loaded.records[key].state).toBe('opened');
});
it('rejects malformed record metadata without silently resetting users',()=>{
 const state=opened();
 for(const patch of [{scope:'raw-id'},{numeric:'yes'},{state:'unknown'},{firstSeen:Infinity},{firstSeen:-1},{display:null},{display:false},{lastResolvedState:'unknown'}]){
  expect(()=>migrate({...state,records:{[key]:{...state.records[key],...patch}}})).toThrow();
 }
});
it('rejects coerced schema versions and array-shaped state containers',()=>{
 const state=opened();
 for(const schema of ['1',true,[1]])expect(()=>migrate({...state,schema})).toThrow();
 expect(()=>migrate({...state,coverage:[]})).toThrow();
});
it('accepts textual displays with a null grade but drops mismatched numeric snapshots',()=>{
 const state=opened(),entry=state.collection[0];
 expect(migrate({...state,collection:[{...entry,value:'V',grade:null}]}).collection).toHaveLength(1);
 expect(migrate({...state,collection:[{...entry,grade:null},{...entry,openedAt:-1}]}).collection).toEqual([]);
});
