import {observeNativeOverview} from './overview-observer';
observeNativeOverview();

// MAIN-world diagnostics toggle separate from the passive overview observer.
const toggleDebug=(enabled:boolean)=>window.postMessage({protocol:'po/magister-debug-toggle',enabled},location.origin);
Object.defineProperty(window,'enable-magister-debug',{configurable:true,value:()=>toggleDebug(true)});
Object.defineProperty(window,'disable-magister-debug',{configurable:true,value:()=>toggleDebug(false)});
