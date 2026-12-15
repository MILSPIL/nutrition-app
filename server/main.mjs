import {readFile} from 'node:fs/promises';
import {createServerRuntime} from './runtime.mjs';
import {runMain} from './main-core.mjs';
import {startSystemdWatchdog} from './trainer/systemd-watchdog.mjs';
await runMain({
 loadManifest:async()=>JSON.parse(await readFile(new URL('./deployment.json',import.meta.url),'utf8')),
 createPersonal:async(manifest,options)=>{const {createPersonalServerRuntime}=await import('./personal-runtime.mjs');return createPersonalServerRuntime(manifest,options);},
 startWatchdog:startSystemdWatchdog,
 createLegacy:async manifest=>{
  const proposal=JSON.parse(await readFile(new URL('../workers/meal-parser/pilot-proposal.json',import.meta.url),'utf8'));
  return createServerRuntime(manifest,{proposal});
 },
});
