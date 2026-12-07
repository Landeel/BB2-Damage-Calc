# BB2 Damage Calc

A damage calculator for the Pokémon Black 2 ROM hack **Boundless Black 2**, in the style of the
[Pokémon Showdown damage calculator](https://calc.pokemonshowdown.com).

**Use it here: https://landeel.github.io/BB2-Damage-Calc/**

- **Boundless Black 2's own numbers:** every Pokémon's and form's base stats, types and abilities, and every
  move's power, type and category, are taken from the hack's ROM (`data/bb2data.js`). For example, Gallade
  has Sharpness, and moves the hack doesn't have are flagged.
- **Battle rules:** the [Smogon damage calc](https://github.com/smogon/damage-calc) engine (MIT licence, in
  `vendor/`) with Gen 9 mechanics: Fairy type, abilities, items, weather, terrain, screens, crits and more.
  Hack-only abilities and items have no special effect in the calculation.
- **Trainer teams:** all 1,133 trainers from the ROM, with their difficulty next to the name: Normal or Challenge
  Mode (and Rematch) for Gym Leaders, the Elite Four and the Champion, plus each trainer's IVs. Pick a trainer, then
  click a team member to load its level, ability, item, moves and IVs.
- **Hand-made sets:** 53 trainers (Challenge Mode Gym Leaders, Elite Four and Champion, N, and bosses such as Red
  and Cynthia) get natures, IVs and EVs from the hack's extra trainer data: one 16-byte record per Pokémon in files appended
  to the trainer-team archive, with the list of those trainers kept in the ARM9 binary.
- **Difficulty:** pick Easy, Normal or Challenge Mode. As in the game, trainers' levels go up (Challenge) or down (Easy) by
  the amount the game sets for the map where you fight them (zone header, top 3 bits of the u16 at 0x22), and (unlike
  the original Black 2) they get the full stats of the new level. Battle places come from the map NPCs and the maps' trainer-battle scripts.
- **Your team:** "Load your save" reads your party from your `.dsv` / `.sav` (with the BB2 Save Editor's reader, in
  `js/save/`), right in the page. Click a Pokémon to load its level, nature, ability, item, IVs, EVs and moves. The
  team is only kept while the page is open: loading another save replaces it, and Clear or a reload removes it.
- Forms and Megas (Mega Charizard X, White Kyurem, Hisuian Samurott, …), level, nature, IVs/EVs, boosts,
  status, current HP, multi-hit moves, double battles, and a swap button.

## Updating the data

```
python tools/extract.py "path/to/Boundless Black 2.nds"
```

This needs the [BB2 Save Editor](https://github.com/Landeel/BB2-Standalone-Save-Editor)'s `src` folder next to
this repo (or set `BB2_EDITOR_SRC`). Only names and numbers are written; no graphics. Sprites shown on the page
come from Pokémon Showdown.

Created by MRLN. Also see the [BB2 Save Editor](https://landeel.github.io/BB2-Standalone-Save-Editor/) and the
[BB2 Randomizer](https://landeel.github.io/BB2-Randomizer/).
