# Peter 29.12.2026: Browser-Tests am Server laufen immer im gedeckelten Testplatz (siehe tests/node/testplatz.mjs).
# util.py importiert das als Erstes. Wirkt nur, wo es ~/.config/systemd/user/bau.slice gibt; Mac, rog und CI wie bisher.
import os, sys


def einhaengen():
    sd, skript = '/usr/bin/systemd-run', getattr(sys.modules.get('__main__'), '__file__', None)
    if not sys.platform.startswith('linux') or os.environ.get('BK_TESTPLATZ') or not skript or not os.path.isfile(skript):
        return
    lauf = f'/run/user/{os.getuid()}'
    if not all(map(os.path.exists, (os.path.expanduser('~/.config/systemd/user/bau.slice'), lauf + '/bus', sd))):
        return
    with open('/proc/self/cgroup') as f:
        if '/bau.slice/' in f.read():
            return
    sys.stdout.flush(); sys.stderr.flush()
    os.execve(sd, [sd, '--user', '--scope', '-q', '--collect', '--slice=bau.slice', '--', sys.executable, *sys.orig_argv[1:]],
              {**os.environ, 'XDG_RUNTIME_DIR': lauf, 'BK_TESTPLATZ': '1'})


einhaengen()
