// Peter 29.12.2026: Tests am Server laufen immer im gedeckelten Testplatz, damit Chat und Zeitpläne flott bleiben.
// Als ERSTE Zeile importieren (Tests und Sonden; report.mjs, run_all.mjs und run_par.mjs tun es schon). Der Prozess startet
// sich dann einmal neu in bau.slice (zusammen höchstens 4 Kerne). Wirkt nur dort, wo es diese Datei gibt:
// ~/.config/systemd/user/bau.slice. Mac, rog und CI laufen wie bisher.
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { isMainThread } from 'node:worker_threads';

const SD = '/usr/bin/systemd-run';
if (process.platform === 'linux' && isMainThread && !process.env.BK_TESTPLATZ && process.execve
  && process.argv[1] && process.argv[1] !== '-' && existsSync(process.argv[1])) {
  const lauf = `/run/user/${process.getuid()}`;
  if (existsSync(`${homedir()}/.config/systemd/user/bau.slice`) && existsSync(`${lauf}/bus`) && existsSync(SD)
    && !readFileSync('/proc/self/cgroup', 'utf8').includes('/bau.slice/')) {
    process.removeAllListeners('warning');
    process.execve(SD, [SD, '--user', '--scope', '-q', '--collect', '--slice=bau.slice', '--',
      process.execPath, ...process.execArgv, ...process.argv.slice(1)],
    { ...process.env, XDG_RUNTIME_DIR: lauf, BK_TESTPLATZ: '1' });
  }
}
