"""Gen 5 text files, including the packed 9-bit strings (0xF100) used for trainer names."""
import struct
SPECIAL = {0x246d: "♂", 0x246e: "♀", 0x2486: "PK", 0x2487: "MN"}
def raw_lines(data):
    n = struct.unpack_from("<H", data, 2)[0]; so = struct.unpack_from("<I", data, 12)[0]; out = []
    for i in range(n):
        rel, cnt = struct.unpack_from("<IH", data, so + 4 + i * 8); st = so + rel
        enc = [struct.unpack_from("<H", data, st + j * 2)[0] for j in range(cnt)]
        if not cnt: out.append([]); continue
        key = enc[-1] ^ 0xFFFF; dec = [0] * cnt
        for j in range(cnt - 1, -1, -1):
            dec[j] = enc[j] ^ key; key = ((key >> 3) | (key << 13)) & 0xFFFF
        out.append(dec)
    return out
def decode(codes):
    if codes and codes[0] == 0xF100:  # packed 9-bit characters
        bits, nb, chars = 0, 0, []
        for w in codes[1:]:
            bits |= w << nb; nb += 16
            while nb >= 9:
                c = bits & 0x1FF; bits >>= 9; nb -= 9
                if c == 0x1FF: return "".join(chars)
                chars.append(chr(c))
        return "".join(chars)
    s = ""
    i = 0
    while i < len(codes):
        c = codes[i]
        if c == 0xFFFF: break
        if c == 0xFFFE: s += "\n"
        elif c == 0xF000: i += 2 + (codes[i + 2] if i + 2 < len(codes) else 0)
        else: s += SPECIAL.get(c, chr(c))
        i += 1
    return s
def lines(data): return [decode(l) for l in raw_lines(data)]
