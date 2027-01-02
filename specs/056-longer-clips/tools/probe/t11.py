"""T11: `node t11.ts <n> | python3 t11.py <out dir> <device> <plan> [<block>]`, after mpct10 is installed.
<plan> is a list of modes that take turns in blocks of <block> messages until the input ends: `free` (the whole message
written as fast as the port takes it, as T10 `max`) or `<chunk>:<ms>` (chunks of <chunk> bytes, after each one the ioctl
DRAIN, which returns when the bytes have left the computer, then a pause of <ms>). Per message: port opened, sent, answer
awaited, port closed. A message without a good answer is kept in <out dir>."""
import errno, fcntl, json, os, statistics, struct, sys, time

DRAIN = 0x40045731  # SNDRV_RAWMIDI_IOCTL_DRAIN, argument: int stream (0 = output)
out, device, plan = sys.argv[1], sys.argv[2], sys.argv[3].split(",")
block = int(sys.argv[4]) if len(sys.argv) > 4 else 500


def write_all(fd, data):
    while data:
        try:
            data = data[os.write(fd, data):]
        except BlockingIOError:
            time.sleep(0.001)


def read_some(fd):
    try:
        return os.read(fd, 4096)
    except BlockingIOError:
        return b""


def open_port():
    for _ in range(100):
        try:
            return os.open(device, os.O_RDWR | os.O_NONBLOCK)
        except OSError as e:
            if e.errno not in (errno.EBUSY, errno.EAGAIN):
                raise
            time.sleep(0.1)
    sys.exit("port busy")


stats, n, source = {}, 0, sys.stdin.buffer
while True:
    head = source.read(40)
    if len(head) < 40:
        break
    ident, message = head[:36], source.read(struct.unpack("<I", head[36:])[0])
    mode = plan[(n // block) % len(plan)]
    s = stats.setdefault(mode, dict(sent=0, ok=0, bad=0, none=0, bytes=0, send=[], total=[], drain=[], gap=[]))
    fd = open_port()
    while read_some(fd):
        pass
    start = time.monotonic()
    if mode == "free":
        write_all(fd, message)
    else:
        size, pause = int(mode.split(":")[0]), float(mode.split(":")[1]) / 1000
        drained = None
        for at in range(0, len(message), size):
            before = time.monotonic()
            if drained is not None:
                s["gap"].append(before - drained)
            write_all(fd, message[at:at + size])
            fcntl.ioctl(fd, DRAIN, struct.pack("i", 0))
            drained = time.monotonic()
            s["drain"].append(drained - before)
            if at + size < len(message):
                time.sleep(pause)
    sent = time.monotonic()
    answer, state = b"", "none"
    while time.monotonic() < sent + 5:
        answer += read_some(fd)
        if b"answer " + ident + b" ok\xf7" in answer:
            state = "ok"
        elif b"answer " + ident + b" bad\xf7" in answer:
            state = "bad"
        else:
            time.sleep(0.002)
            continue
        break
    end = time.monotonic()
    os.close(fd)
    s["sent"] += 1
    s[state] += 1
    s["bytes"] += len(message)
    s["send"].append(sent - start)
    s["total"].append(end - start)
    if state != "ok":
        with open(f"{out}/{state}-{ident.decode()}.syx", "wb") as f:
            f.write(message)
        print(f"message {n} {mode}: {state} {ident.decode()}", flush=True)
    n += 1
    if n % block == 0 or n == 20:
        print(n, {m: (v["sent"], v["bad"], v["none"]) for m, v in stats.items()}, flush=True)


def ms(values):
    if len(values) < 2:
        return None
    q = statistics.quantiles(values, n=100)
    return dict(min=round(min(values) * 1000, 2), median=round(q[49] * 1000, 2), p99=round(q[98] * 1000, 2))


for mode, s in stats.items():
    for key in ("send", "total", "drain", "gap"):
        s[key] = ms(s[key])
    print(mode, json.dumps(s), flush=True)
