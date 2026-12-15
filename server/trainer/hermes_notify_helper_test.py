"""Stage 2: the heartbeat helper outlives a stop signal and ends only when Node closes its stdin.

systemd stops the API with SIGTERM to the whole control group. If the helper died at once, Node
would see its heartbeat lost before its own stop handler ran and could report a crash on a normal
stop. The helper therefore ignores SIGTERM and exits with code 0 when its input ends.
"""
import os
from pathlib import Path
import signal
import socket
import subprocess
import sys
import tempfile
import time
import unittest

HELPER = Path(__file__).with_name('hermes_notify_helper.py')


class NotifyHelperTest(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.address = os.path.join(self.directory.name, 'notify')
        self.channel = socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM)
        self.channel.bind(self.address)
        self.channel.settimeout(5)
        self.helper = subprocess.Popen([sys.executable, '-I', str(HELPER)], stdin=subprocess.PIPE,
                                       env={'NOTIFY_SOCKET': self.address, 'PATH': '/usr/bin:/bin'})

    def tearDown(self):
        if self.helper.poll() is None:
            self.helper.kill()
            self.helper.wait(5)
        self.channel.close()
        self.directory.cleanup()

    def ready(self):
        self.helper.stdin.write(b'R')
        self.helper.stdin.flush()
        self.assertEqual(self.channel.recv(64), b'READY=1\nWATCHDOG=1')

    def test_sigterm_is_ignored_until_input_ends(self):
        self.ready()
        self.helper.send_signal(signal.SIGTERM)
        time.sleep(0.3)
        self.assertIsNone(self.helper.poll(), 'helper died on SIGTERM')
        self.helper.stdin.write(b'W')
        self.helper.stdin.flush()
        self.assertEqual(self.channel.recv(64), b'WATCHDOG=1')
        self.helper.stdin.close()
        self.assertEqual(self.helper.wait(5), 0)

    def test_input_end_without_signal_exits_zero(self):
        self.ready()
        self.helper.stdin.close()
        self.assertEqual(self.helper.wait(5), 0)


if __name__ == '__main__':
    unittest.main()
