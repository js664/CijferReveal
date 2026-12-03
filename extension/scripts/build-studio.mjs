import {fileURLToPath} from 'node:url';
import {build} from 'vite';

const local=path=>fileURLToPath(new URL(path,import.meta.url));

// Generate one local bundle for the website and the offline extension copy.
await build({
 configFile:false,
 publicDir:false,
 define:{'process.env.NODE_ENV':JSON.stringify('production')},
 resolve:{dedupe:['react','react-dom','motion']},
 build:{
  outDir:local('../../website/team-creator/'),
  emptyOutDir:false,
  sourcemap:false,
  lib:{entry:local('../src/studio/controls.tsx'),name:'SquadStudioControls',formats:['iife'],fileName:()=> 'controls.js'},
  rollupOptions:{
   onwarn(warning,warn){if(warning.code!=='MODULE_LEVEL_DIRECTIVE')warn(warning);},
   output:{inlineDynamicImports:true},
  },
 },
});
