import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdtemp,readFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
// This spec runs under both the universal and the standalone Playwright installation.
const {test,expect,chromium}=createRequire(resolve('package.json'))('@playwright/test');
const buildRoot=process.env.PO_TEST_BUILD??'dist';
const fixture={items:[{kolomId:42,waarde:'8,3',omschrijving:'Hoofdstuk 3',ingevoerdOp:'2026-10-06T10:00:00+02:00',vak:{code:'wi',omschrijving:'Wiskunde'},weegfactor:2}]};
const html=`<!doctype html><html lang="nl"><meta charset="utf-8"><style>body{margin:0;font:14px 'Segoe UI',sans-serif;background:#eef2f6}header{height:64px;background:#174f86;color:white;padding:20px;box-sizing:border-box}aside{position:absolute;top:64px;bottom:0;width:180px;background:#fff;padding:20px;box-sizing:border-box}.view{margin:24px 24px 24px 204px;background:white;min-height:400px}@media(max-width:520px){aside{display:none}.view{margin:16px}}</style><header>Magister · synthetic test fixture</header><aside>Cijfers</aside><div class="view ng-scope"><div id="cijfers-laatst-behaalde-resultaten-container"><button title="8,3">Native spoiler: 8,3</button></div></div><script>window.begin=()=>fetch('/api/personen/17/cijfers/laatste?top=25&skip=0',{headers:{Authorization:'synthetic-'+'test-token'}});setTimeout(window.begin,300);</script></html>`;
async function ax(cdp){return (await cdp.send('Accessibility.getFullAXTree')).nodes.filter(node=>!node.ignored);}
async function click(cdp,name){const node=(await ax(cdp)).find(n=>n.role?.value==='button'&&n.name?.value===name);if(!node?.backendDOMNodeId)throw Error(`Missing button: ${name}`);const {object}=await cdp.send('DOM.resolveNode',{backendNodeId:node.backendDOMNodeId});await cdp.send('Runtime.callFunctionOn',{objectId:object.objectId,functionDeclaration:'function(){this.click()}',returnByValue:true});}
async function expandDebug(cdp){await cdp.send('Runtime.evaluate',{expression:"window['enable-magister-debug']()"});await expect.poll(async()=>JSON.stringify(await ax(cdp))).toContain('Debug logs (');const node=(await ax(cdp)).find(n=>n.name?.value?.startsWith('Debug logs (')&&n.backendDOMNodeId);if(!node)throw Error('Debug toggle missing');const {object}=await cdp.send('DOM.resolveNode',{backendNodeId:node.backendDOMNodeId});await cdp.send('Runtime.callFunctionOn',{objectId:object.objectId,functionDeclaration:'function(){this.click()}',returnByValue:true});}
test('Magister recent grades, concealment, opening and responsive placement',async()=>{
 const directory=await mkdtemp(resolve(tmpdir(),'magister-extension-'));
 const context=await chromium.launchPersistentContext(directory,{channel:'chromium',headless:true,args:[`--disable-extensions-except=${resolve(buildRoot)}`,`--load-extension=${resolve(buildRoot)}`],viewport:{width:1280,height:850},reducedMotion:'reduce'});
 try{
  const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker');
  // Replay synthetic API data in the worker; exercise actual capture, messaging,
  // packaged content script, storage worker and opening UI without a live login.
  await worker.evaluate(payload=>{globalThis.fetch=async()=>new Response(JSON.stringify(payload),{status:200,headers:{'content-type':'application/json'}});},fixture);
  await context.route('https://school.magister.net/**',route=>route.fulfill({status:200,contentType:route.request().url().includes('/api/')?'application/json':'text/html',body:route.request().url().includes('/api/')?JSON.stringify(fixture):html}));
  const page=await context.newPage();await page.goto('https://school.magister.net/#/cijfers');const cdp=await context.newCDPSession(page);
  await expect.poll(async()=>JSON.stringify(await ax(cdp)),{timeout:12000}).toContain('Open cijfer');
  await expect(page.locator('#po-magister-debug')).toHaveCount(0);const before=JSON.stringify(await ax(cdp));expect(before).not.toContain('8,3');expect(before).not.toContain('synthetic-test-token');
  expect(await page.locator('#cijfers-laatst-behaalde-resultaten-container').evaluate(node=>({display:getComputedStyle(node).display,inert:node.inert,aria:node.getAttribute('aria-hidden')}))).toEqual({display:'none',inert:true,aria:'true'});
  const bounds=await page.locator('#po-magister-panel').boundingBox();expect(bounds.x).toBe(204);expect(bounds.y).toBe(88);
  await mkdir('verification',{recursive:true});await page.screenshot({path:'verification/magister-desktop.png'});
  await page.setViewportSize({width:390,height:844});const mobile=await page.locator('#po-magister-panel').boundingBox();expect(mobile.x).toBe(16);expect(mobile.width).toBeLessThanOrEqual(358);await page.screenshot({path:'verification/magister-mobile.png'});
  await click(cdp,'Open cijfer');await expect.poll(async()=>JSON.stringify(await ax(cdp))).toContain('Cijfer openen');
  await page.keyboard.press('Enter');await expect.poll(async()=>JSON.stringify(await ax(cdp)),{timeout:12000}).toContain('8,3');
  await expect.poll(async()=>JSON.stringify(await ax(cdp))).toContain('Terug naar Magister');
  await page.keyboard.press('Escape');await expect(page.locator('.po-experience-host')).toHaveCount(0);
  expect((await ax(cdp)).some(node=>node.role?.value==='button'&&node.name?.value==='Inventory')).toBe(false);
  const stored=await worker.evaluate(async()=> (await chrome.storage.local.get('poState')).poState);
  expect(stored.collection).toHaveLength(1);expect(JSON.stringify(stored)).not.toContain('synthetic-test-token');
  await expandDebug(cdp);await page.screenshot({path:'verification/magister-debug-mobile.png'});
  const downloadPromise=page.waitForEvent('download');await click(cdp,'Download logs (.txt)');const download=await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/CijferReveal-Magister-debug-.*\.txt$/);
  const exported=await readFile(await download.path(),'utf8');
  expect(exported).toContain('auth.session-captured');expect(exported).toContain('parser.completed');expect(exported).toContain('opening.phase');expect(exported).toContain('storage.command-completed');
  for(const secret of ['synthetic-test-token','8,3','Wiskunde','school.magister.net','Hoofdstuk 3'])expect(exported).not.toContain(secret);
  await page.reload();await expect.poll(async()=>JSON.stringify(await ax(cdp))).toContain('Opnieuw openen');await expandDebug(cdp);
  const secondPromise=page.waitForEvent('download');await click(cdp,'Download logs (.txt)');const second=await secondPromise;expect(await readFile(await second.path(),'utf8')).toContain('opening.phase');
  await page.evaluate(()=>{location.hash='#/vandaag';});await expect(page.locator('#po-magister-panel')).toHaveCount(0);
  expect(await page.locator('#cijfers-laatst-behaalde-resultaten-container').evaluate(node=>node.inert)).toBe(false);
  const source=await readFile('src/state/migrations.ts','utf8');expect(source).toContain('migrate');
 }finally{await context.close();}
});

test('Magister plays the packaged Stadionopening and Escape leaves the result unopened',async()=>{
 const directory=await mkdtemp(resolve(tmpdir(),'magister-stadion-'));
 const context=await chromium.launchPersistentContext(directory,{channel:'chromium',headless:true,args:[`--disable-extensions-except=${resolve(buildRoot)}`,`--load-extension=${resolve(buildRoot)}`,'--enable-unsafe-swiftshader']});
 try{
  const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker');
  await worker.evaluate(async payload=>{
   globalThis.fetch=async()=>new Response(JSON.stringify(payload),{status:200});
   await chrome.storage.local.set({poOpeningStyle:'fut'});
  },fixture);
  await context.route('https://school.magister.net/**',route=>{
   const api=route.request().url().includes('/api/');
   return route.fulfill({status:200,contentType:api?'application/json':'text/html',body:api?JSON.stringify(fixture):html});
  });
  const page=await context.newPage();await page.goto('https://school.magister.net/#/cijfers');
  const cdp=await context.newCDPSession(page);
  await expect.poll(async()=>JSON.stringify(await ax(cdp))).toContain('Open cijfer');
  await click(cdp,'Open cijfer');await click(cdp,'Open Cijfer');
  await expect.poll(async()=>{
   const {root}=await cdp.send('DOM.getDocument',{depth:-1,pierce:true});
   return JSON.stringify(root).includes('"data-renderer","three"');
  }).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.locator('.po-experience-host')).toHaveCount(0);
  expect(await worker.evaluate(async()=> (await chrome.storage.local.get('poState')).poState.collection)).toEqual([]);
  await expect.poll(async()=>JSON.stringify(await ax(cdp))).toContain('Open cijfer');
 }finally{await context.close();}
});

test('debug export works when native containers are missing and the API fails',async()=>{
 const directory=await mkdtemp(resolve(tmpdir(),'magister-debug-failure-'));
 const context=await chromium.launchPersistentContext(directory,{channel:'chromium',headless:true,args:[`--disable-extensions-except=${resolve(buildRoot)}`,`--load-extension=${resolve(buildRoot)}`],viewport:{width:1280,height:850}});
 try{
  const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker');await worker.evaluate(()=>{globalThis.fetch=async()=>new Response('{}',{status:401});});
  const missing=html.replace('<div class="view ng-scope">','<div class="unknown-layout">').replace('id="cijfers-laatst-behaalde-resultaten-container"','id="unknown-grade-container"');
  await context.route('https://school.magister.net/**',route=>route.fulfill({status:200,contentType:'text/html',body:missing}));
  const page=await context.newPage();await page.goto('https://school.magister.net/#/cijfers');const cdp=await context.newCDPSession(page);
  await expect(page.locator('#po-magister-debug')).toHaveCount(0);await page.evaluate(()=>window['enable-magister-debug']());await expect(page.locator('#po-magister-debug')).toHaveCount(1);await expect(page.locator('#po-magister-panel')).toHaveCount(0);
  await expect.poll(async()=>await worker.evaluate(async()=>JSON.stringify((await chrome.storage.local.get('poMagisterDebugLog')).poMagisterDebugLog)),{timeout:10000}).toContain('dom.mount-check');
  await page.evaluate(()=>{const native=document.createElement('div');native.id='cijfers-container';document.querySelector('.unknown-layout').append(native);window.begin();});
  await expect.poll(async()=>await worker.evaluate(async()=>JSON.stringify((await chrome.storage.local.get('poMagisterDebugLog')).poMagisterDebugLog)),{timeout:10000}).toContain('api.recent-failed');
  await expandDebug(cdp);await page.screenshot({path:'verification/magister-debug-desktop.png'});
  const promise=page.waitForEvent('download');await click(cdp,'Download logs (.txt)');const exported=await readFile(await (await promise).path(),'utf8');
  expect(exported).toContain('api.recent-failed');expect(exported).toContain('"status":401');expect(exported).toContain('"parentFound":false');expect(exported).not.toContain('synthetic-test-token');
 }finally{await context.close();}
});
test('login with the extension active and a retained grade hash stays visible and transitions safely',async()=>{
 const directory=await mkdtemp(resolve(tmpdir(),'magister-login-'));
 const context=await chromium.launchPersistentContext(directory,{channel:'chromium',headless:true,args:[`--disable-extensions-except=${resolve(buildRoot)}`,`--load-extension=${resolve(buildRoot)}`]});
 try{
  const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker');
  await worker.evaluate(payload=>{globalThis.fixtureApiCalls=0;globalThis.fetch=async()=>{globalThis.fixtureApiCalls++;return new Response(JSON.stringify(payload),{status:200});};},fixture);
  const login=`<!doctype html><html lang="nl"><div class="view ng-scope"><div id="cijfers-container"><form id="login"><label>Gebruiker<input name="username"></label><label>Wachtwoord<input type="password"></label><button>Inloggen</button></form></div></div><script>document.querySelector('form').onsubmit=async event=>{event.preventDefault();await fetch('/api/personen/17/cijfers/laatste',{headers:{Authorization:'synthetic-'+'login'}});document.querySelector('#cijfers-container').innerHTML='<p>Native cijfer</p>';};</script></html>`;
  await context.route('https://school.magister.net/**',route=>route.fulfill({status:200,contentType:route.request().url().includes('/api/')?'application/json':'text/html',body:route.request().url().includes('/api/')?JSON.stringify(fixture):login}));
  const page=await context.newPage();await page.goto('https://school.magister.net/#/cijfers');const cdp=await context.newCDPSession(page);
  await expect(page.getByRole('button',{name:'Inloggen'})).toBeVisible();await expect(page.locator('#po-magister-panel')).toHaveCount(0);await expect(page.locator('#po-magister-debug')).toHaveCount(0);
  expect(await page.locator('#cijfers-container').evaluate(node=>({display:getComputedStyle(node).display,inert:node.inert,aria:node.getAttribute('aria-hidden')}))).toEqual({display:'block',inert:false,aria:null});
  expect(await worker.evaluate(()=>globalThis.fixtureApiCalls)).toBe(0);
  await page.getByRole('button',{name:'Inloggen'}).click();await expect.poll(async()=>JSON.stringify(await ax(cdp))).toContain('Open cijfer');
  expect(await worker.evaluate(()=>globalThis.fixtureApiCalls)).toBeGreaterThan(0);
  // Returning to a login form in the same SPA restores native visibility/inertness.
  await page.evaluate(()=>{document.querySelector('#cijfers-container').innerHTML='<form><label>Wachtwoord<input type="password"></label><button>Opnieuw inloggen</button></form>';});
  await expect(page.locator('#po-magister-panel')).toHaveCount(0);await expect(page.getByRole('button',{name:'Opnieuw inloggen'})).toBeVisible();
  expect(await page.locator('#cijfers-container').evaluate(node=>node.inert)).toBe(false);
 }finally{await context.close();}
});
test('store build never checks GitHub or shows an update notice in Magister',async()=>{
 const directory=await mkdtemp(resolve(tmpdir(),'magister-store-'));
 const context=await chromium.launchPersistentContext(directory,{channel:'chromium',headless:true,args:[`--disable-extensions-except=${resolve(buildRoot)}`,`--load-extension=${resolve(buildRoot)}`]});
 try{
  const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker');
  await worker.evaluate(payload=>{globalThis.githubRequests=0;globalThis.fetch=async url=>{if(String(url).includes('github.com'))globalThis.githubRequests++;return new Response(JSON.stringify(payload),{status:200});};},fixture);
  await context.route('https://school.magister.net/**',route=>route.fulfill({status:200,contentType:route.request().url().includes('/api/')?'application/json':'text/html',body:route.request().url().includes('/api/')?JSON.stringify(fixture):html}));
  const page=await context.newPage();await page.goto('https://school.magister.net/#/cijfers');const cdp=await context.newCDPSession(page);
  await expect.poll(async()=>JSON.stringify(await ax(cdp))).toContain('Open cijfer');await page.reload();await expect.poll(async()=>JSON.stringify(await ax(cdp))).toContain('Open cijfer');
  expect((await ax(cdp)).some(node=>node.name?.value==='Update bekijken')).toBe(false);
  expect(await worker.evaluate(()=>globalThis.githubRequests)).toBe(0);
 }finally{await context.close();}
});

test('Magister direct overview restores only visible individual grades and shares exact recent history',async()=>{
 const directory=await mkdtemp(resolve(tmpdir(),'magister-overview-'));
 const context=await chromium.launchPersistentContext(directory,{channel:'chromium',headless:true,args:[`--disable-extensions-except=${resolve(buildRoot)}`,`--load-extension=${resolve(buildRoot)}`],reducedMotion:'reduce'});
 try{
  const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker');
  await worker.evaluate(async payload=>{globalThis.fetch=async()=>new Response(JSON.stringify(payload),{status:200});},fixture);
  const api='/api/personen/17/aanmeldingen/95/cijfers/cijferoverzichtvooraanmelding';
  const base={Vak:{Omschrijving:'Wiskunde',Afkorting:'wi'},DatumIngevoerd:'2026-10-06T10:00:00+02:00'};
  const row=(id,column,value,type=1)=>({...base,CijferId:id,CijferStr:value,CijferKolom:{Id:column,KolomSoort:type,KolomNummer:column,KolomOmschrijving:column===42?'Hoofdstuk 3':'Hoofdstuk 2',Weging:2}});
  const overview={Items:[row(400,42,'8,3'),row(401,41,'6,7'),row(402,50,'7,5',2),row(403,99,'9,9')]};
  const pageHtml=`<!doctype html><meta charset="UTF-8"><div class="view ng-scope"><div id="cijfers-container"><select id="aanmeldingenSelect"><option value="95">2026</option></select><div id="cijferoverzichtgrid" class="cijfers-k-grid k-grid"><table><tr><td><span class="text">Wiskunde</span></td><td><span class="grade" id="wi_42_42" title="8,3">8,3</span></td><td><span class="grade" id="wi_41_41" title="6,7">6,7</span></td><td><span class="grade" id="wi_50_50">7,5</span></td><td hidden><span class="grade" id="wi_99_99">9,9</span></td><td><span class="grade" id="wi_other">10</span></td></tr></table></div></div></div><script>window.showRecent=()=>{location.hash='#/cijfers';document.querySelector('.view').innerHTML='<div id="cijfers-laatst-behaalde-resultaten-container"></div>';};setTimeout(()=>fetch('${api}',{headers:{Authorization:'synthetic-'+'test-token'}}),200)</script>`;
  await context.route('https://school.magister.net/**',route=>route.fulfill({status:200,contentType:route.request().url().includes('/api/')?'application/json':'text/html',body:route.request().url().includes('/api/')?JSON.stringify(overview):pageHtml}));
  const page=await context.newPage();await page.goto('https://school.magister.net/#/cijfers/cijferoverzicht');
  const grid=page.locator('#cijferoverzichtgrid'),recentCell=grid.locator('td').filter({has:page.locator('#wi_42_42')});
  await expect(grid.getByRole('button',{name:'Open cijfer'})).toHaveCount(2);
  await expect(page.locator('#aanmeldingenSelect')).toBeVisible();
  await expect(page.locator('#wi_42_42')).toBeHidden();
  await expect(page.locator('#wi_42_42')).not.toHaveAttribute('title');
  await expect(page.locator('#wi_50_50')).toBeVisible();
  await expect(page.locator('#wi_other')).toBeVisible();
  await expect(page.locator('#wi_99_99')).toBeHidden();
  await expect(page.locator('#po-magister-panel')).toHaveCount(0);
  await recentCell.getByRole('button',{name:'Open cijfer'}).click();
  const cdp=await context.newCDPSession(page);
  await expect.poll(async()=>JSON.stringify(await ax(cdp))).toContain('Cijfer openen');
  await page.keyboard.press('Enter');
  await expect.poll(async()=>JSON.stringify(await ax(cdp)),{timeout:12000}).toContain('8,3');
  await page.keyboard.press('Escape');
  await expect(recentCell.getByRole('button',{name:'Opnieuw openen'})).toBeVisible();
  await expect(page.locator('#wi_42_42')).toHaveAttribute('title','8,3');
  await page.evaluate(()=>window.showRecent());
  await expect.poll(async()=>JSON.stringify(await ax(cdp))).toContain('Opnieuw openen');
  await expect(page.locator('#cijfers-laatst-behaalde-resultaten-container')).toBeHidden();
 }finally{await context.close();}
});

test('Study Tools grade table supports visible assessments without modifying its averages or controls',async()=>{
 const directory=await mkdtemp(resolve(tmpdir(),'magister-study-tools-'));
 const context=await chromium.launchPersistentContext(directory,{channel:'chromium',headless:true,args:[`--disable-extensions-except=${resolve(buildRoot)}`,`--load-extension=${resolve(buildRoot)}`],reducedMotion:'reduce'});
 try{
  const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker');
  await worker.evaluate(async payload=>{globalThis.fetch=async()=>new Response(JSON.stringify(payload),{status:200});},fixture);
  const grades=`<!doctype html><meta charset="UTF-8"><div class="view ng-scope"><div id="cijfers-container" style="display:none"></div><div id="st-grades"><button id="st-grade-cc-button">Calculator</button><div id="st-grades-container"><table class="st st-grade-table"><tr><th>Engels</th><td id="150" class="column-type-1" title="5 oktober 2026&#10;Toets&#10;E, 1&#10;&#10;7,6 (2x)">7,6</td><td id="151" class="column-type-2">8,1</td><td id="152" class="column-type-1 column-underlying">9,2</td><td id="153" class="column-type-1" hidden>9,5</td></tr></table></div></div></div><script>setTimeout(()=>fetch('/api/personen/17/cijfers/laatste?top=25&skip=0',{headers:{Authorization:'synthetic-'+'test-token'}}),200);</script>`;
  await context.route('https://school.magister.net/**',route=>route.fulfill({status:200,contentType:route.request().url().includes('/api/')?'application/json':'text/html',body:route.request().url().includes('/api/')?JSON.stringify(fixture):grades}));
  const page=await context.newPage();await page.goto('https://school.magister.net/#/cijfers/cijferoverzicht');
  const table=page.locator('.st-grade-table');
  await expect(table.getByRole('button',{name:'Open cijfer'})).toHaveCount(1);
  await expect(table.locator('[id="150"]')).not.toHaveAttribute('title');
  await expect(table.locator('[data-po-magister-wrapped]')).toBeHidden();
  await expect(table.getByText('8,1')).toBeVisible();await expect(table.getByText('9,2')).toBeVisible();
  await expect(page.getByRole('button',{name:'Calculator'})).toBeVisible();
  await expect(page.locator('#cijfers-container')).toBeHidden();
  await table.getByRole('button',{name:'Open cijfer'}).click();
  const cdp=await context.newCDPSession(page);
  await expect.poll(async()=>JSON.stringify(await ax(cdp))).toContain('Cijfer openen');
  await page.keyboard.press('Enter');
  await expect.poll(async()=>JSON.stringify(await ax(cdp)),{timeout:12000}).toContain('7,6');
  await page.keyboard.press('Escape');
  await expect(table.getByRole('button',{name:'Opnieuw openen'})).toBeVisible();
  await expect(table.locator('[id="150"]')).toHaveAttribute('title',/7,6/);
  await page.evaluate(()=>{location.hash='#/vandaag';});
  await expect(table.locator('.po-magister-cell-button')).toHaveCount(0);
  await expect(table.getByText('7,6')).toBeVisible();
 }finally{await context.close();}
});
