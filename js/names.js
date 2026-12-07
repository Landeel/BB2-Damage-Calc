"use strict";
/* Match Boundless Black 2 names (from the ROM) to the names the Smogon calc engine knows, so its
   ability, item and move mechanics apply. The ROM's own numbers (stats, types, power...) always win. */
(function () {
  const toID = (s) => calc.toID(s);

  /** a's letters appear in order in b, same first letter (the ROM cuts names to 10 letters: "FluttrMane"). */
  function abbrevOf(a, b) {
    if (!a || !b || a[0] !== b[0] || a.length > b.length) return false;
    let j = 0;
    for (const ch of b) if (ch === a[j]) j++;
    return j === a.length;
  }

  /** Map of id -> canonical name, with a fallback for cut-short or older spellings. */
  function makeLookup(names, aliases = {}) {
    const byId = new Map();
    for (const n of names) byId.set(toID(n), n);
    const ids = [...byId.keys()];
    return (name) => {
      let id = toID(name);
      id = aliases[id] || id;
      if (byId.has(id)) return byId.get(id);
      if (id.length >= 7) {
        const hits = ids.filter((x) => abbrevOf(id, x) && x.length <= id.length + 4);
        if (hits.length) return byId.get(hits.sort((x, y) => x.length - y.length)[0]);
      }
      return null;
    };
  }

  // Older Gen 5 spellings -> current names
  const MOVE_ALIASES = { faintattack: "feintattack", hijumpkick: "highjumpkick", vicegrip: "visegrip",
    smellingsalt: "smellingsalts", ancientpower: "ancientpower" };

  // Form words, as in the save editor's Showdown import
  const FORM_WORD_ALIASES = { alola: "alolan", galar: "galarian", hisui: "hisuian", paldea: "paldean", gmax: "gigantamax",
    f: "female", m: "male", mane: "", wings: "" };
  const FORM_FILLER = new Set(["form", "forme", "mask", "breed", "type", "standard", "mode"]);
  const words = (text) => text.toLowerCase().split(/[\s-]+/).map((t) => t.replace(/[^a-z0-9%]/g, "")).filter(Boolean);
  /** Which of `choices` ([[key, romFormName]]) fits Showdown form words like ['Mega', 'X'], or null. */
  function matchForm(choices, speciesName, parts) {
    const want = words(parts.join(" ")).map((w) => (w in FORM_WORD_ALIASES ? FORM_WORD_ALIASES[w] : w)).filter(Boolean);
    if (!want.length) return null;
    const own = new Set(words(speciesName));
    let best = null;
    for (const [key, name] of choices) {
      const ws = words(name), used = new Set();
      let ok = true;
      for (const w of want) {
        const hit = ws.findIndex((n, i) => !used.has(i) && (n === w || (w.length >= 3 && n.startsWith(w))));
        if (hit < 0) { ok = false; break; }
        used.add(hit);
      }
      if (!ok) continue;
      const extra = ws.filter((n, i) => !used.has(i) && !own.has(n) && !FORM_FILLER.has(n)).length;
      if (!best || extra < best[0]) best = [extra, key];
    }
    return best ? best[1] : null;
  }

  /** Adds .sd (engine species name or null) to every BB2 species entry. */
  function mapSpecies(list, SPECIES) {
    const sdNames = Object.keys(SPECIES);
    const baseNames = sdNames.filter((n) => !SPECIES[n].baseSpecies || SPECIES[n].baseSpecies === n);
    const findBase = makeLookup(baseNames);
    const bySp = new Map();
    for (const e of list) { if (!bySp.has(e.sp)) bySp.set(e.sp, []); bySp.get(e.sp).push(e); }
    for (const entries of bySp.values()) {
      const base = entries.find((e) => e.form === 0);
      let sdBase = base ? findBase(base.name) : null;
      if (base && !sdBase) {  // Showdown only lists some species by a form ("Aegislash-Shield")
        const id = calc.toID(base.name), cands = sdNames.filter((n) => calc.toID(SPECIES[n].baseSpecies || "") === id);
        sdBase = cands.find((n) => /-(Shield|Average|Altered|Incarnate|Land|Normal|Ordinary|Aria|Baile|Red-Striped|Plant|Overcast|West)$/.test(n)) || cands[0] || null;
      }
      if (base) base.sd = sdBase;
      const forms = entries.filter((e) => e.form !== 0);
      forms.forEach((f) => (f.sd = null));
      if (!sdBase || !forms.length) continue;
      const root = SPECIES[sdBase].baseSpecies || sdBase;
      const choices = forms.map((f) => [f.form, f.name]);
      for (const n of sdNames) {
        const d = SPECIES[n];
        if (d.baseSpecies !== root || n === sdBase) continue;
        const forme = n.slice(root.length + 1);
        const f = matchForm(choices, base.name, forme.split("-"));
        const e = f !== null && forms.find((x) => x.form === f);
        if (e && !e.sd) e.sd = n;
      }
    }
  }

  window.BB2C = Object.assign(window.BB2C || {}, { makeLookup, mapSpecies, MOVE_ALIASES, matchForm });
})();
