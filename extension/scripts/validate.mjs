import {readFile,access,readdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {unzipSync} from 'fflate';
const build=process.env.PO_BUILD_DIR??'dist',archive=process.env.PO_BUILD_ZIP??'CijferReveal-Universal.zip';
const m=JSON.parse(await readFile(`${build}/manifest.json`,'utf8'));assert.equal(m.manifest_version,3);assert.deepEqual(m.permissions,['storage','webRequest']);assert.deepEqual(m.host_permissions,['https://leerling.somtoday.nl/*','https://*.magister.net/*']);
assert.equal(m.version,JSON.parse(await readFile('manifest.json','utf8')).version);
assert.equal(m.version,JSON.parse(await readFile('package.json','utf8')).version);
assert.equal(m.version,JSON.parse(await readFile('package-lock.json','utf8')).version);
assert.equal(m.name,'CijferReveal voor SOMtoday en Magister');
if(m.browser_specific_settings){
 assert.deepEqual(m.background,{scripts:['worker.js']});
 assert.equal(m.browser_specific_settings.gecko.id,'cijferreveal@js664.github.io');
 assert.deepEqual(m.browser_specific_settings.gecko.data_collection_permissions,{required:['none']});
 assert.equal(m.browser_specific_settings.gecko.strict_min_version,'140.0');
 assert.equal(m.browser_specific_settings.gecko_android.strict_min_version,'142.0');
}else assert.equal(m.background.service_worker,'worker.js');
for(const size of [16,32,48,128]){assert.equal(m.icons[size],`assets/icons/icon-${size}.png`);await access(`${build}/${m.icons[size]}`);}
for(const name of ['LICENSE','THIRD_PARTY_NOTICES.txt'])assert.equal(await readFile(`${build}/${name}`,'utf8'),await readFile(name,'utf8'));
assert.equal(m.content_scripts.length,5);
const scriptEntry=name=>m.content_scripts.find(entry=>entry.js.includes(name));
const lineup=scriptEntry('lineup.js');
assert.deepEqual(lineup,{matches:['https://leerling.somtoday.nl/*'],css:['lineup.css'],js:['lineup.js'],run_at:'document_idle'});
assert.equal(scriptEntry('magister-content.js').world,'ISOLATED');
assert.deepEqual(scriptEntry('magister-content.js').css,['magister-shield.css']);
assert.equal(scriptEntry('debug-console.js').world,'MAIN');
assert.equal(scriptEntry('observer.js').world,'MAIN');
for(const c of m.content_scripts){
 if(c!==lineup){
  assert.equal(c.run_at,'document_start');
  const magister=c.js.includes('magister-content.js')||c.js.includes('debug-console.js');
  assert.deepEqual(c.matches,[magister?'https://*.magister.net/*':'https://leerling.somtoday.nl/*']);
  if(!magister)assert(c.exclude_matches?.includes('https://leerling.somtoday.nl/cijfers/vakgemiddelden*'),'vakgemiddelden must not receive grade scripts or styles');
 }
 for(const f of [...c.js,...(c.css??[])])await access(`${build}/${f}`);
}
for(const f of ['worker.js','popup.html','assets/case-opening.mp3','assets/high-grade-accent.mp3','assets/tuco-get-out.mp3','assets/meme-violin-sad-violin.mp3'])await access(`${build}/${f}`);
const content=await readFile(`${build}/content.js`,'utf8');assert(!content.includes('po/diagnostics'));
for(const script of ['content.js','magister-content.js','worker.js']){
 const source=await readFile(`${build}/${script}`,'utf8');
 for(const marker of ['api.github.com','po/check-update','po/check-magister-update','poUniversalUpdateCache','poMagisterUpdateCache','poUpdateCheckCache'])assert(!source.includes(marker),`Store build contains an update detector: ${script}`);
}
assert(!(await readFile(`${build}/magister-content.js`,'utf8')).includes('po/diagnostics'));
assert.deepEqual(m.web_accessible_resources[0].matches,['https://leerling.somtoday.nl/*','https://*.magister.net/*']);
assert(m.web_accessible_resources[0].resources.includes('walkout-scene.js'));
assert(m.web_accessible_resources[0].resources.includes('assets/grade-cards/*.webp'));
assert.deepEqual((await readdir(`${build}/assets/grade-cards`)).sort(),['bronze.webp','crimson.webp','electric.webp','gold.webp','iridescent.webp','steel.webp']);
assert.deepEqual(m.web_accessible_resources[1],{resources:['team-creator/index.html'],matches:['https://leerling.somtoday.nl/*']});
assert.deepEqual((await readdir(`${build}/team-creator`)).sort(),['controls.js','futgg','index.html','script.js','styles.css']);
assert.deepEqual((await readdir(`${build}/team-creator/futgg`)).sort(),['card-frame-focused.png','field-2025.webp']);
const scene=await readFile(`${build}/walkout-scene.js`,'utf8');
assert(scene.includes('createWalkoutScene')&&scene.includes('WebGLRenderer'));
assert(!content.includes('THREE.WebGLRenderer'),'Three.js belongs in the on-demand scene');
assert(!(await readdir(build)).includes('tester.html'));
const zip=unzipSync(new Uint8Array(await readFile(archive)));
const builtFiles=[];
async function collect(directory,prefix=''){for(const entry of await readdir(directory,{withFileTypes:true})){if(entry.isDirectory())await collect(`${directory}/${entry.name}`,`${prefix}${entry.name}/`);else builtFiles.push(prefix+entry.name);}}
await collect(build);assert.deepEqual(Object.keys(zip).sort(),builtFiles.sort());
assert.deepEqual(JSON.parse(new TextDecoder().decode(zip['manifest.json'])),m);
for(const [name,bytes] of Object.entries(zip)){
 assert(!/^(?:dist\/|tester\.html)|\.map$|(?:test-results|node_modules|\.env)/.test(name));
 assert.deepEqual(Buffer.from(bytes),await readFile(`${build}/${name}`));
}
console.log('Manifest, permissions, packaged files and production diagnostic exclusion: PASS');
