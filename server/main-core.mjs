// How the server process starts and ends. systemd restarts the service after any exit
// (Restart=always); the exit code tells why it ended, without logging any data:
//   0  normal stop (SIGTERM / SIGINT), 1 stop whose close failed,
//   70 crash after start (fatal runtime error, uncaught error or heartbeat helper lost on its own),
//   71 refused start.
// Every end has a time limit below TimeoutStopSec=5s, so systemd never has to SIGKILL us.
export const EXIT_FATAL = 70;
export const EXIT_START_REFUSED = 71;
const CLOSE_LIMIT_MS = 4000;

export async function runMain({
  loadManifest, createPersonal, createLegacy, startWatchdog,
  proc = process, log = console, closeLimitMs = CLOSE_LIMIT_MS,
}) {
  let runtime, watchdog, manifest, stopping = false, ending = false, started = false;

  // Close with a time limit; true only if the close finished without an error in time.
  const closeWithin = () => new Promise(resolve => {
    // Not unref'd: an idle event loop must not end the process early with the wrong code.
    const timer = setTimeout(() => resolve(false), closeLimitMs);
    Promise.resolve().then(() => runtime?.close()).then(() => true, () => false)
      .then(ok => { clearTimeout(timer); resolve(ok); });
  });

  const crash = code => {
    if (ending) return;
    ending = true;
    proc.exitCode = code; // even if something else ends the loop first
    try { watchdog?.close(); } catch {}
    void closeWithin().then(() => proc.exit(code));
  };

  const stop = () => {
    if (stopping || ending) return;
    stopping = true;
    ending = true;
    // Heartbeat first: the helper ending after this is expected, not a crash.
    try { watchdog?.close(); } catch {}
    // During the start nothing is serving yet: close what exists and end now, as before stage 2,
    // instead of waiting out a 13-15 s start against TimeoutStopSec=5s.
    void closeWithin().then(ok => {
      const code = ok || !started ? 0 : 1;
      proc.exitCode = code;
      proc.exit(code);
    });
  };
  // Installed before the start, so a stop during the start ends cleanly with 0.
  proc.once('SIGTERM', stop);
  proc.once('SIGINT', stop);
  // A real Node crash would otherwise exit 1, which reads as a failed close.
  proc.on('uncaughtException', () => crash(EXIT_FATAL));
  proc.on('unhandledRejection', () => crash(EXIT_FATAL));

  try {
    manifest = await loadManifest();
    if (manifest.version === 3) {
      watchdog = startWatchdog({ onLost: () => { if (!stopping) crash(EXIT_FATAL); } });
      runtime = await createPersonal(manifest, { onFatal: () => crash(EXIT_FATAL) });
      if (!stopping) await runtime.listen();
      if (!stopping) watchdog.ready();
    } else {
      runtime = await createLegacy(manifest);
      await runtime.listen();
    }
  } catch {
    if (ending) return; // a stop or a crash already owns the end and its code
    try { watchdog?.close(); } catch {}
    log.error(JSON.stringify({ event: 'server_start_refused' }));
    ending = true;
    proc.exitCode = EXIT_START_REFUSED;
    await closeWithin();
    proc.exit(EXIT_START_REFUSED);
    return;
  }
  started = true;
  if (ending) return;
  log.log(JSON.stringify({ event: 'server_ready', inferenceEnabled: manifest.liveEnabled }));
}
