import {projectOverview} from './overview-data';

function overviewRequest(input:string){
 try{
  const url=new URL(input,location.href);
  if(url.origin!==location.origin||url.username||url.password)return null;
  const match=url.pathname.match(/^\/api\/personen\/([1-9]\d{0,19})\/aanmeldingen\/([1-9]\d{0,19})\/cijfers\/cijferoverzichtvooraanmelding\/?$/i);
  return match?{account:match[1],year:match[2]}:null;
 }catch{return null;}
}

export function observeNativeOverview(){
 function publish(url:string,payload:unknown){
  const request=overviewRequest(url);if(!request)return;
  const rows=projectOverview(payload);
  window.postMessage({protocol:'po/magister-overview',...request,rows},location.origin);
 }
 const nativeFetch=window.fetch;
 window.fetch=function(input,init){
  const result=nativeFetch.call(this,input,init);
  const original=input instanceof Request?input.url:String(input);
  const method=init?.method??(input instanceof Request?input.method:'GET');
  if(method.toUpperCase()==='GET'&&overviewRequest(original))void result.then(response=>{
   if(response.ok&&(!response.url||overviewRequest(response.url)))return response.clone().json().then(payload=>publish(response.url||original,payload));
  }).catch(()=>{});
  return result;
 };
 // Do not change credentials, response types, events, or responses used by Magister.
 const nativeOpen=XMLHttpRequest.prototype.open,nativeSend=XMLHttpRequest.prototype.send;
 const matched=new WeakMap<XMLHttpRequest,string>();
 XMLHttpRequest.prototype.open=function(this:XMLHttpRequest,...args:unknown[]){
  matched.delete(this);
  const result=Reflect.apply(nativeOpen,this,args);
  if(String(args[0]).toUpperCase()==='GET'&&overviewRequest(String(args[1])))matched.set(this,String(args[1]));
  return result;
 };
 XMLHttpRequest.prototype.send=function(this:XMLHttpRequest,body){
  const url=matched.get(this);
  if(url)this.addEventListener('loadend',()=>{
   if(matched.get(this)!==url||this.status<200||this.status>=300)return;
   try{publish(this.responseURL||url,this.responseType==='json'?this.response:JSON.parse(this.responseText));}catch{/* Unsupported native response. */}
  },{once:true});
  return nativeSend.call(this,body);
 };
}
