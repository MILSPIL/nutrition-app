// How the server process starts and ends. systemd restarts the service after any exit
// (Restart=always); the exit code tells why it ended, without logging any data:
//   0  normal stop (SIGTERM / SIGINT), 1 stop whose close failed,
//   70 crash after start (fatal runtime error or heartbeat helper lost on its own),
//   71 refused start.
export const EXIT_FATAL = 70;
export const EXIT_START_REFUSED = 71;
const CLOSE_LIMIT_MS = 5000;

export async function runMain({
  loadManifest, createPersonal, createLegacy, startWatchdog,
  proc = process, log = console, closeLimitMs = CLOSE_LIMIT_MS,
}) {
  let runtime, watchdog, manifest, stopping = false, ending = false, started = false;

  // Close with a time limit: a crash must end the process even if closing hangs.
  const closeWithin = () => new Promise(resolve => {
    // Not unref'd: an idle event loop must not end the process early with the wrong code.
    const timer = setTimeout(resolve, closeLimitMs);
    Promise.resolve().then(() => runtime?.close()).catch(() => {}).finally(() => { clearTimeout(timer); resolve(); });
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
    // Heartbeat first: the helper ending after this is expected, not a crash.
    try { watchdog?.close(); } catch {}
    if (!started) return; // the start finishes first, then closes (below)
    ending = true;
    Promise.resolve().then(() => runtime?.close()).then(
      () => { proc.exitCode = 0; },
      () => { proc.exitCode = 1; },
    );
  };
  // Installed before the start: a stop during the 13-15 s start is honoured, not lost.
  proc.once('SIGTERM', stop);
  proc.once('SIGINT', stop);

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
    try { watchdog?.close(); } catch {}
    log.error(JSON.stringify({ event: 'server_start_refused' }));
    ending = true;
    proc.exitCode = EXIT_START_REFUSED;
    await closeWithin();
    proc.exit(EXIT_START_REFUSED);
    return;
  }
  started = true;
  if (stopping) {
    stopping = false;
    stop();
    return;
  }
  log.log(JSON.stringify({ event: 'server_ready', inferenceEnabled: manifest.liveEnabled }));
}
