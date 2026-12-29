#!/usr/bin/env python3
"""Test api/status.php z udawanym serwerem gry na localhost."""
import json, shutil, socket, subprocess, tempfile, threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HEAD = b"\xff\xff\xff\xff"


def run(reply, challenge=False):
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    sock.bind(("127.0.0.1", 0))
    sock.settimeout(5)

    def serve():
        _, addr = sock.recvfrom(1024)
        if challenge:
            sock.sendto(HEAD + b"A\x01\x02\x03\x04", addr)
            data, addr = sock.recvfrom(1024)
            assert data.endswith(b"\x01\x02\x03\x04")
        sock.sendto(reply, addr)

    thread = threading.Thread(target=serve, daemon=True)
    thread.start()
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / "api").mkdir()
        shutil.copy(ROOT / "public/api/status.php", Path(tmp) / "api")
        (Path(tmp) / "config.json").write_text(json.dumps({"server": {"ip": "127.0.0.1", "port": sock.getsockname()[1]}}))
        out = subprocess.run(["php", str(Path(tmp) / "api/status.php")], capture_output=True, text=True, timeout=15).stdout
    sock.close()
    return json.loads(out)


info = HEAD + b"I\x30Test\0de_dust2\0cstrike\0CS\0\x0a\x00" + bytes([12, 32, 2]) + b"dl\0"
expected = {"online": True, "players": 10, "max": 32, "map": "de_dust2"}
assert run(info) == expected
assert run(info, challenge=True) == expected
assert run(HEAD + b"Zjunk") == {"online": False}
print("OK")
