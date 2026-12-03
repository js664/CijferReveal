import './build-studio.mjs';
import {buildExtension} from './build-extension.mjs';
const lineupFiles=['index.html','script.js','controls.js','styles.css','futgg/field-2025.webp','futgg/card-frame-focused.png'].map(name=>[`../website/team-creator/${name}`,`team-creator/${name}`]);
const built=await buildExtension({entries:[['observer','src/page/network-observer.ts'],['content','src/content/bootstrap.ts'],['lineup','src/content/lineup.ts'],['magister-content','magister/src/magister/bootstrap.tsx'],['debug-console','magister/src/magister/debug-console.ts'],['worker','src/universal/worker.ts']],extraFiles:[...lineupFiles,['src/content/lineup.css','lineup.css'],['magister/src/spoiler/shield.css','magister-shield.css']],archiveName:'CijferReveal-Universal.zip',archivePrefix:'CijferReveal-Universal',firefoxId:'cijferreveal@js664.github.io'});
if(built.archivePath){process.env.PO_BUILD_DIR=built.out;process.env.PO_BUILD_ZIP=built.archivePath;await import('./validate.mjs');}
