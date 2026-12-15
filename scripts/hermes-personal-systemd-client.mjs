// Runs only in the owned synthetic container, as the real non-root API unit.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { createInternalProcess } from '../server/trainer/internal-process.mjs';
import { createSystemdProcess, captureServiceCgroup } from '../server/trainer/systemd-process.mjs';
import { startSystemdWatchdog } from '../server/trainer/systemd-watchdog.mjs';
const {scenario,brokerGid}=JSON.parse(readFileSync('/etc/scisense/personal/scenario.json'));
const mark=value=>{writeFileSync('/var/lib/scisense/stage.tmp',JSON.stringify(value),{mode:0o600});renameSync('/var/lib/scisense/stage.tmp','/var/lib/scisense/stage.json');};
// Stage 2 scenarios: a start that never reports ready (once), and a crash exit with code 70 on request.
const once=name=>{const marker='/var/lib/scisense/once-'+name;if(existsSync(marker))return false;writeFileSync(marker,'1',{mode:0o600});return true;};
const watchdog=startSystemdWatchdog();
if(scenario==='restart-timeout'&&once('timeout'))await new Promise(()=>{});
watchdog.ready();
if(scenario==='exit-70'){const poll=setInterval(()=>{if(existsSync('/var/lib/scisense/exit-70-now')&&once('exit70'))process.exit(70);},200);poll.unref();}
let clients=[], phase='start';
try {
  for(const role of scenario==='happy'?['y','w','payer']:['y']){
    phase='start-'+role;
    const client=createInternalProcess({spawnWorker:()=>createSystemdProcess({socketPath:'/run/scisense-broker/'+role+'.sock',role,brokerGid,capture:value=>{const group=captureServiceCgroup(value);return {close:()=>group.close(),empty(){try{const result=group.empty();if(!result&&!existsSync('/sys/fs/cgroup'+value.cgroup))mark({stage:'drain-pending',phase,cgroupRemoved:true});return result;}catch(error){mark({stage:'drain-error',phase,error:error.code||error.message});throw error;}}};}}),setup:{padding:'x'.repeat(20000)},handlers:{},deadlineMs:3000,validateIdentity:value=>Number.isInteger(value?.uid)});
    clients.push(client);const identity=await client.start();
    assert.equal(identity.uid,{y:10002,w:10003,payer:10004}[role]);
    for(const key of ['execDeniedInOldThread','forkDeniedInOldThread','newThreadAllowed','nodeKeyDenied','privateTmpfs'])assert.equal(identity[key],true,key);
    if(role==='y')assert.equal(identity.foreignHomeDenied,true);
    assert.equal(identity.networkDenied,role!=='payer');
  }
  if(scenario==='happy'){
    phase='ttl';
    assert.equal((await clients[0].call('ttl')).expiredRawRemovedWhileIdle,true);
    assert.equal((await clients[2].call('timerCycle')).oldDeadlineDidNotKillNewTurn,true);
    phase='kernelTimer';
    const pending=assert.rejects(clients[2].call('killTimer'),/execution_unknown/);
    await pending;await clients[2].close();assert.equal(clients[2].exited,true);
    mark({stage:'complete',passed:true,checks:25});
  }else{
    mark({stage:'ready',passed:true});
    if(scenario==='backpressure')clients[0].call('blocked',{padding:'x'.repeat(48*1024*1024-1000)}).catch(()=>{});
    await clients[0].waitForExit();mark({stage:'drained',passed:true});
  }
}catch(error){mark({stage:'failed',passed:false,phase,error:error.message.slice(0,100)});process.exitCode=1;}
finally {await Promise.allSettled(clients.map(client=>client.close()));watchdog.close();}
