"""録音のファイル名。画面側（app/ui.js の audioName）と同じ計算（cyrb53）。中身の文字から決まるので、名前の一覧はいらない"""


def _i32(x):
    x &= 0xFFFFFFFF
    return x - (1 << 32) if x >> 31 else x


def _imul(a, b):
    return _i32((a & 0xFFFFFFFF) * (b & 0xFFFFFFFF))


def _shr(a, n):
    return (a & 0xFFFFFFFF) >> n


def audio_name(s):
    a, b = _i32(0xDEADBEEF), 0x41C6CE57
    u = s.encode("utf-16-le")
    for i in range(0, len(u), 2):
        c = u[i] | u[i + 1] << 8
        a, b = _imul(a ^ c, 2654435761), _imul(b ^ c, 1597334677)
    a = _imul(a ^ _shr(a, 16), 2246822507) ^ _imul(b ^ _shr(b, 13), 3266489909)
    b = _imul(b ^ _shr(b, 16), 2246822507) ^ _imul(a ^ _shr(a, 13), 3266489909)
    x = format(4294967296 * (2097151 & b) + (a & 0xFFFFFFFF), "x").rjust(14, "0")
    return f"{x[-2:]}/{x[:-2]}.mp3"
