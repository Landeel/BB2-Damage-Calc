"""Pull the numbers the calculator needs out of a Boundless Black 2 ROM into data/bb2data.js.

    python tools/extract.py "path/to/Boundless Black 2.nds"

Uses the ROM reader from the BB2 Save Editor (expected next to this repo, or set BB2_EDITOR_SRC).
Only names and numbers are written (stats, types, abilities, move power/type/category...), no graphics.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
EDITOR_SRC = os.environ.get("BB2_EDITOR_SRC", os.path.join(HERE, "..", "..", "BB2-Standalone-Save-Editor", "src"))
sys.path.insert(0, EDITOR_SRC)

from gamedata import GameData, MOVES_NARC  # noqa: E402
from rom import NDSRom  # noqa: E402

TYPES = ["Normal", "Fighting", "Flying", "Poison", "Ground", "Rock", "Bug", "Ghost", "Steel", "Fire",
         "Water", "Grass", "Electric", "Psychic", "Ice", "Dragon", "Dark", "Fairy"]
CATEGORY = ["Status", "Physical", "Special"]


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
        return {"sp": sp, "form": form, "name": clean(name),
                "bs": [b[0], b[1], b[2], b[4], b[5], b[3]],  # HP, Atk, Def, SpA, SpD, Spe
                "types": t if t[0] != t[1] else t[:1], "abilities": abil}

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

    items = sorted({clean(n) for i, n in enumerate(gd.items) if i and n and n not in ("???", "None")})
    abilities = sorted({clean(n) for i, n in enumerate(gd.abilities) if i and n and n != "--" and not n.startswith("#")})
    out = {"species": species, "moves": moves, "items": items, "abilities": abilities,
           "natures": [clean(n) for n in gd.natures]}
    path = os.path.join(HERE, "..", "data", "bb2data.js")
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("// Boundless Black 2 data, extracted from the ROM by tools/extract.py. Names and numbers only.\n")
        fh.write("window.BB2DATA = ")
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")
    print("species/forms %d, moves %d, items %d, abilities %d -> %s"
          % (len(species), len(moves), len(items), len(abilities), os.path.normpath(path)))


if __name__ == "__main__":
    main()
