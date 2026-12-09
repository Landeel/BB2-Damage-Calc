"""Pull the numbers the calculator needs out of a Boundless Black 2 ROM into data/bb2data.js.

    python tools/extract.py "path/to/Boundless Black 2.nds"

Uses the ROM reader from the BB2 Save Editor (expected next to this repo, or set BB2_EDITOR_SRC).
Only names and numbers are written (stats, types, abilities, move power/type/category...), no graphics.
"""
import json
import os
import struct
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
EDITOR_SRC = os.environ.get("BB2_EDITOR_SRC", os.path.join(HERE, "..", "..", "BB2-Standalone-Save-Editor", "src"))
sys.path.insert(0, EDITOR_SRC)

from gamedata import GameData, MOVES_NARC  # noqa: E402
from rom import NDSRom, parse_narc  # noqa: E402
sys.path.insert(0, HERE)
import gen5text  # noqa: E402
from form_abilities import FORM_ABILITIES  # noqa: E402

TYPES = ["Normal", "Fighting", "Flying", "Poison", "Ground", "Rock", "Bug", "Ghost", "Steel", "Fire",
         "Water", "Grass", "Electric", "Psychic", "Ice", "Dragon", "Dark", "Fairy"]
CATEGORY = ["Status", "Physical", "Special"]
TRAINER_DATA, TRAINER_TEAMS, TXT_TRAINER_NAMES, TXT_TRAINER_CLASSES = "a/0/9/1", "a/0/9/2", 382, 383

# Black 2's difficulty copies (same layout in Boundless Black 2; ids as listed by the Universal Pokemon
# Randomizer). Gym Leaders: Normal, Challenge Mode. Elite Four / Champion: Normal, Challenge Mode,
# Rematch, Rematch (Challenge Mode).
LEADERS = [(156, 764), (157, 765), (154, 766), (153, 767), (158, 768), (155, 769), (159, 770), (160, 771)]
ELITE = [(38, 772, 143, 777), (40, 773, 145, 778), (41, 775, 146, 780), (39, 774, 144, 779), (341, 776, 536, 781)]
MODE_LABELS = {}
for normal, challenge in LEADERS:
    MODE_LABELS[normal], MODE_LABELS[challenge] = "Normal", "Challenge Mode"
for a, b, c, d in ELITE:
    MODE_LABELS.update({a: "Normal", b: "Challenge Mode", c: "Rematch", d: "Rematch, Challenge Mode"})


ZONE_HEADERS, ZONE_NPCS, SCRIPTS, TXT_MAP_NAMES = "a/0/1/2", "a/1/2/6", "a/0/5/6", 109
SCRIPT_TRAINER_BATTLE = 0x85  # script command: trainer battle (u16 trainer, u16 second trainer, ...)


def trainer_locations(rom):
    """{trainer id: (map name, Easy/Challenge level offset)} for trainers whose map can be found.

    The game adds the offset of the map (zone) the battle happens in to the trainer's levels in
    Challenge Mode and subtracts it in Easy Mode (top 3 bits of the zone header's u16 at 0x22).
    Overworld trainers are NPCs whose script is 3000 + trainer id; Gym Leaders, the Elite Four
    and some story battles use the trainer-battle script command of their map. Battles that pick
    the trainer through a variable (most rivals, some Team Plasma) are left without a location."""
    hdr = parse_narc(rom.file(ZONE_HEADERS))[0]
    zones = [hdr[i * 48:(i + 1) * 48] for i in range(len(hdr) // 48)]
    map_names = gen5text.lines(parse_narc(rom.file("a/0/0/2"))[TXT_MAP_NAMES])
    npc_files, scripts = parse_narc(rom.file(ZONE_NPCS)), parse_narc(rom.file(SCRIPTS))
    by_npc_file, by_script = {}, {}
    for z, h in enumerate(zones):
        by_npc_file.setdefault(struct.unpack_from("<H", h, 0x16)[0], []).append(z)
        by_script.setdefault(struct.unpack_from("<H", h, 6)[0], []).append(z)
    found = {}

    def add(trainer, zs):
        for z in zs:
            found.setdefault(trainer, []).append(z)
    for k, e in enumerate(npc_files):
        if len(e) < 8:
            continue
        base = 8 + e[4] * 20
        for j in range(e[5]):
            npc = e[base + j * 36:base + (j + 1) * 36]
            if len(npc) == 36:
                script = struct.unpack_from("<H", npc, 10)[0]
                if 3000 <= script < 5000:
                    add(script - 3000, by_npc_file.get(k, []))
    npc_known = set(found)
    for si, sc in enumerate(scripts):
        zs = by_script.get(si)
        if not zs:
            continue
        for p in range(len(sc) - 7):
            if sc[p] == SCRIPT_TRAINER_BATTLE and sc[p + 1] == 0:
                t1, t2, flags = struct.unpack_from("<3H", sc, p + 2)
                if flags > 0xFF or t1 >= 1300 or t2 >= 1300:  # not really a battle command
                    continue
                for t in (t1, t2):
                    if t and t not in npc_known:
                        add(t, zs)
    out = {}
    for t, zs in found.items():
        offs = [zones[z][0x23] >> 5 for z in zs]
        off = max(dict.fromkeys(offs), key=offs.count)
        names = [map_names[zones[z][26]] for z in zs if (zones[z][0x23] >> 5) == off]
        out[t] = (clean(max(dict.fromkeys(names), key=names.count)), off)
    return out


def trainer_overrides(rom, tdata, tteams):
    """{trainer id: [record or None per party slot]} from Boundless Black 2's extra trainer data.

    The hack appends one file per listed trainer to the trainer-team archive (after the normal
    teams) and keeps the list of those trainer ids, ascending, in the ARM9 binary. Each Pokemon
    has a 16-byte record: flags (7 = set nature, IVs and EVs; 0 = leave as is), nature, IVs x6,
    EVs x6 (both HP, Atk, Def, Spe, SpA, SpD), 2 unused bytes."""
    extra_first = len(tdata)
    count = len(tteams) - extra_first
    if count <= 0:
        return {}
    a9 = rom.arm9()
    best = None
    for off in range(0, len(a9) - count * 2, 2):
        ids = struct.unpack_from("<%dH" % count, a9, off)
        if ids[0] == 0 or any(b <= a for a, b in zip(ids, ids[1:])) or ids[-1] >= extra_first:
            continue
        fits = sum(1 for k, t in enumerate(ids)
                   if len(tdata[t]) > 3 and len(tteams[extra_first + k]) == 16 * tdata[t][3])
        if best is None or fits > best[0]:
            best = (fits, ids)
    if not best or best[0] < count // 2:
        print("warning: the hack's trainer override table wasn't found")
        return {}
    out = {}
    for k, t in enumerate(best[1]):
        data, recs = tteams[extra_first + k], []
        for j in range(0, len(data) - 15, 16):
            rec = data[j:j + 16]
            recs.append(None if not rec[0] else {"flags": rec[0], "nature": rec[1], "ivs": list(rec[2:8]), "evs": list(rec[8:14])})
        out[t] = recs
    return out


def trainers(gd, rom, species_name_of):
    texts = parse_narc(rom.file("a/0/0/2"))
    names = gen5text.lines(texts[TXT_TRAINER_NAMES])
    classes = gen5text.lines(texts[TXT_TRAINER_CLASSES])
    tdata, tteams = parse_narc(rom.file(TRAINER_DATA)), parse_narc(rom.file(TRAINER_TEAMS))
    where = trainer_locations(rom)
    overrides = trainer_overrides(rom, tdata, tteams)
    calc_order = [0, 1, 2, 4, 5, 3]  # save order HP Atk Def Spe SpA SpD -> calc order HP Atk Def SpA SpD Spe
    out = []
    for i in range(1, min(len(tdata), len(tteams), len(names))):
        d, raw, name = tdata[i], tteams[i], names[i].strip()
        if len(d) < 4 or not d[3] or not name or name == "--":
            continue
        flags, size = d[0], 8 + (2 if d[0] & 2 else 0) + (8 if d[0] & 1 else 0)
        team, diff = [], 0
        for k in range(d[3]):
            b = raw[k * size:(k + 1) * size]
            if len(b) < 8:
                break
            diff = max(diff, b[0])
            level, sp, form = struct.unpack_from("<HHH", b, 2)
            sp &= 0x7FF
            o, item, moves = 8, 0, []
            if flags & 2:
                item = struct.unpack_from("<H", b, o)[0]
                o += 2
            if flags & 1:
                moves = [gd.move_name(m) for m in struct.unpack_from("<4H", b, o) if m]
            mon_name = species_name_of(sp, form)
            if not mon_name:
                continue
            mon = {"s": mon_name, "lv": level, "ab": b[1] >> 4, "iv": b[0] * 31 // 255,
                   "item": clean(gd.item_name(item)) if item else "", "moves": [clean(m) for m in moves]}
            recs = overrides.get(i, [])
            rec = recs[k] if k < len(recs) else None
            if rec:
                if rec["nature"] < 25:
                    mon["nat"] = clean(gd.natures[rec["nature"]])
                mon["ivs"] = [rec["ivs"][x] for x in calc_order]
                mon["evs"] = [rec["evs"][x] for x in calc_order]
            team.append(mon)
        if not team:
            continue
        cls = classes[d[1]].strip() if d[1] < len(classes) else ""
        place, offset = where.get(i, ("", None))
        out.append({"id": i, "cls": cls, "name": name, "mode": MODE_LABELS.get(i, ""), "iv": diff * 31 // 255,
                    "double": d[2] != 0, "team": team, "place": place, "cm": offset})
    return out


def clean(s):
    return s.replace("’", "'").strip()


def main():
    rom_path = sys.argv[1]
    gd = GameData(rom_path)
    rom = NDSRom(rom_path)
    move_data = rom.narc(MOVES_NARC)

    def mon(p, name, sp, form):
        b = p.base  # HP, Atk, Def, Spe, SpA, SpD
        t = [TYPES[p.raw[6]], TYPES[p.raw[7]]]
        abil = []
        for a in p.abilities:
            n = gd.ability_name(a) if a else ""
            abil.append(clean(n) if n and n != "--" else "")
        if (sp, form) in FORM_ABILITIES:
            abil = [FORM_ABILITIES[sp, form], "", ""]
        return {"sp": sp, "form": form, "name": clean(name),
                "bs": [b[0], b[1], b[2], b[4], b[5], b[3]],  # HP, Atk, Def, SpA, SpD, Spe
                "types": t if t[0] != t[1] else t[:1], "abilities": abil, "gr": p.growth}

    species = []
    for sp in gd.species_ids():
        name = gd.species_name(sp)
        p = gd.personal[sp]
        if 650 <= sp < 710:  # Egg, Bad Egg and the Pokestar Studios props (UFO, Prop U1...)
            continue
        if not name or name.startswith("#") or not sum(p.base):
            continue
        species.append(mon(p, name, sp, 0))
        for f, fname in gd.form_choices(sp)[1:]:
            fp = gd.personal_for(sp, f)
            if fp is not None and sum(fp.base):
                species.append(mon(fp, fname, sp, f))

    moves = []
    for i, n in enumerate(gd.moves):
        if i == 0 or not n or n.startswith("---") or i >= len(move_data):
            continue
        d = move_data[i]
        hits = d[7]
        moves.append({"id": i, "name": clean(n), "type": TYPES[d[0]] if d[0] < len(TYPES) else "Normal",
                      "cat": CATEGORY[d[2]] if d[2] < 3 else "Status", "bp": d[3], "acc": d[4], "pp": d[5],
                      "prio": d[6] - 256 if d[6] > 127 else d[6],
                      "hits": [hits & 15, hits >> 4] if hits else None})

    names_by_key = {(e["sp"], e["form"]): e["name"] for e in species}

    def species_name_of(sp, form):
        return names_by_key.get((sp, form)) or names_by_key.get((sp, 0))
    trainer_list = trainers(gd, rom, species_name_of)

    items = sorted({clean(n) for i, n in enumerate(gd.items) if i and n and n not in ("???", "None")})
    abilities = sorted({clean(n) for i, n in enumerate(gd.abilities) if i and n and n != "--" and not n.startswith("#")})
    out = {"species": species, "moves": moves, "items": items, "abilities": abilities, "trainers": trainer_list,
           "natures": [clean(n) for n in gd.natures],
           # by ROM id, to read Pokemon from a save file
           "itemNames": [clean(n) if n else "" for n in gd.items],
           "abilityNames": [clean(n) if n and n != "--" else "" for n in gd.abilities]}
    path = os.path.join(HERE, "..", "data", "bb2data.js")
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("// Boundless Black 2 data, extracted from the ROM by tools/extract.py. Names and numbers only.\n")
        fh.write("window.BB2DATA = ")
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")
    print("species/forms %d, moves %d, items %d, abilities %d, trainers %d -> %s"
          % (len(species), len(moves), len(items), len(abilities), len(trainer_list), os.path.normpath(path)))


if __name__ == "__main__":
    main()
