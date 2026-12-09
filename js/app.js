"use strict";
/* BB2 Damage Calc: Boundless Black 2 numbers (from the ROM) on the Smogon calc engine (Gen 9 rules). */
(function () {
  const D = window.BB2DATA, gen = calc.Generations.get(9), $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const STATS = ["hp", "atk", "def", "spa", "spd", "spe"], LABELS = ["HP", "Atk", "Def", "SpA", "SpD", "Spe"];
  const STATUS = [["", "Healthy"], ["brn", "Burned"], ["par", "Paralyzed"], ["psn", "Poisoned"], ["tox", "Badly poisoned"], ["slp", "Asleep"], ["frz", "Frozen"]];
  const store = {
    get(k, d) { try { const v = localStorage.getItem("bb2calc." + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("bb2calc." + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };

  /* ---------- data ---------- */
  BB2C.mapSpecies(D.species, calc.SPECIES[9]);
  const speciesByName = new Map(D.species.map((s) => [s.name.toLowerCase(), s]));
  const movesByName = new Map(D.moves.map((m) => [m.name.toLowerCase(), m]));
  const findMove = BB2C.makeLookup(Object.keys(calc.MOVES[9]), BB2C.MOVE_ALIASES);
  D.moves.forEach((m) => (m.sd = findMove(m.name)));
  const findAbility = BB2C.makeLookup([...gen.abilities].map((a) => a.name));
  const findItem = BB2C.makeLookup([...gen.items].map((i) => i.name));
  const NATURES = Object.keys(calc.NATURES).sort();

  function speciesEntry(name) { return speciesByName.get(String(name).trim().toLowerCase()) || null; }

  /* ---------- trainers ---------- */
  const TRAINERS = D.trainers || [];
  const hasSets = (t) => t.team.some((m) => m.evs);
  const trainerLabel = (t) => `${t.cls ? t.cls + " " : ""}${t.name}${t.mode ? " — " + t.mode : ""}${t.place ? " · " + t.place : ""} · IVs ${hasSets(t) ? "set" : t.iv}${hasSets(t) ? " · natures & EVs" : ""}${t.double ? " · Double" : ""} (#${t.id})`;
  /** Levels the game adds (Challenge Mode) or takes away (Easy Mode) for where this trainer is fought.
      A trainer's own "Challenge Mode" copy is only used in Challenge Mode, so it always gets the bonus. */
  function levelShift(t) {
    if (t.cm === null || t.cm === undefined) return 0;
    if (/Challenge/.test(t.mode)) return t.cm;
    const d = state.difficulty || "Normal";
    return d === "Challenge" ? t.cm : d === "Easy" ? -t.cm : 0;
  }
  const trainerByLabel = new Map(TRAINERS.map((t) => [trainerLabel(t).toLowerCase(), t]));
  const trainerById = new Map(TRAINERS.map((t) => [t.id, t]));
  function loadTrainerMon(n, t, k) {
    const m = t.team[k], e = speciesEntry(m.s), s = state.sides[n];
    const lv = Math.max(1, m.lv + levelShift(t));
    s.species = m.s; s.level = lv; s.listedLevel = lv !== m.lv ? m.lv : null; s.nature = m.nat || "Hardy"; s.item = m.item || ""; s.status = ""; s.hpPct = 100;
    s.ability = e ? (m.ab >= 1 && m.ab <= 3 && e.abilities[m.ab - 1]) || e.abilities.find(Boolean) || "" : "";
    s.ivs = m.ivs ? m.ivs.slice() : [0, 1, 2, 3, 4, 5].map(() => m.iv);
    s.evs = m.evs ? m.evs.slice() : [0, 0, 0, 0, 0, 0]; s.boosts = [0, 0, 0, 0, 0, 0];
    s.moves = [0, 1, 2, 3].map((i) => m.moves[i] || ""); s.crit = [false, false, false, false]; s.hits = [0, 0, 0, 0];
    s.trainer = t.id; s.trainerMon = k; s.fromSave = null;
  }
  function renderTeam(n) {
    const s = state.sides[n], t = trainerById.get(s.trainer), box = $(`s${n}-team`);
    $(`s${n}-trainer`).value = t ? trainerLabel(t) : "";
    box.innerHTML = "";
    if (BB2C.renderMyTeam) BB2C.renderMyTeam(n);
    if (!t) return;
    t.team.forEach((m, k) => {
      const b = document.createElement("button");
      b.className = "team-mon" + (s.trainerMon === k && s.species === m.s ? " on" : "");
      b.innerHTML = `${esc(m.s)} <small>Lv ${Math.max(1, m.lv + levelShift(t))}</small>`;
      b.title = [m.nat && m.nat + " nature", m.evs && "EVs " + m.evs.map((v, i) => v && v + " " + ["HP", "Atk", "Def", "SpA", "SpD", "Spe"][i]).filter(Boolean).join(" / "),
        m.item && "@ " + m.item, m.moves.join(" / ")].filter(Boolean).join(" · ");
      b.onclick = () => { loadTrainerMon(n, t, k); fillSide(n); run(); };
      box.appendChild(b);
    });
  }

  /* ---------- building engine objects ---------- */
  function makePokemon(st) {
    const e = speciesEntry(st.species);
    if (!e) return null;
    const bs = Object.fromEntries(STATS.map((k, i) => [k, e.bs[i]]));
    // A form Showdown doesn't know borrows its base species' entry (weight etc.); the ROM's numbers still apply.
    const tmpl = e.sd || (D.species.find((x) => x.sp === e.sp && x.form === 0) || {}).sd || null;
    const overrides = tmpl ? { baseStats: bs } : { name: e.name, baseStats: bs, types: e.types.slice(), weightkg: 50, abilities: { 0: e.abilities[0] || "No Ability" } };
    const opts = {
      level: st.level, nature: st.nature, ability: findAbility(st.ability) || st.ability || undefined,
      item: st.item ? findItem(st.item) || st.item : undefined, status: st.status || "",
      ivs: Object.fromEntries(STATS.map((k, i) => [k, st.ivs[i]])),
      evs: Object.fromEntries(STATS.map((k, i) => [k, st.evs[i]])),
      boosts: Object.fromEntries(STATS.slice(1).map((k, i) => [k, st.boosts[i + 1]])),
      abilityOn: st.abilityOn, overrides,
    };
    const p = new calc.Pokemon(gen, tmpl || e.name, opts);
    p.types = e.types.slice(); p.species.types = e.types.slice();
    p.name = e.name;
    p.originalCurHP = Math.max(1, Math.round((p.maxHP() * st.hpPct) / 100));
    return p;
  }

  function makeMove(name, side, attacker) {
    const m = movesByName.get(String(name).trim().toLowerCase());
    if (!m) return null;
    const overrides = { basePower: m.bp, type: m.type, category: m.cat };
    if (!m.sd) Object.assign(overrides, { name: m.name, target: "normal", flags: {}, priority: m.prio });
    if (!m.sd && m.hits) overrides.multihit = m.hits;
    const opts = { ability: attacker.ability, item: attacker.item, species: attacker.name, isCrit: side.crit[side.moves.indexOf(name)] || false, overrides };
    const mv = new calc.Move(gen, m.sd || m.name, opts);
    const i = side.moves.indexOf(name);
    if (side.hits[i] && mv.hits > 1) mv.hits = side.hits[i];
    return mv;
  }

  function makeField(attackerIdx) {
    const f = state.field, sideOf = (i) => new calc.Side({
      isReflect: f.sides[i].reflect, isLightScreen: f.sides[i].lightscreen, isAuroraVeil: f.sides[i].veil,
      isHelpingHand: f.sides[i].helping, isFriendGuard: f.sides[i].friendguard, isSR: f.sides[i].sr, spikes: f.sides[i].spikes,
      isProtected: false,
    });
    return new calc.Field({
      gameType: f.doubles ? "Doubles" : "Singles", weather: f.weather || undefined, terrain: f.terrain || undefined,
      isGravity: f.gravity, attackerSide: sideOf(attackerIdx), defenderSide: sideOf(1 - attackerIdx),
    });
  }

  /* ---------- state ---------- */
  function defaultSide(species, moves) {
    const e = speciesEntry(species);
    return { species, level: 50, nature: "Hardy", ability: e ? e.abilities.find(Boolean) || "" : "", item: "", status: "", hpPct: 100,
      ivs: [31, 31, 31, 31, 31, 31], evs: [0, 0, 0, 0, 0, 0], boosts: [0, 0, 0, 0, 0, 0], moves, crit: [false, false, false, false],
      hits: [0, 0, 0, 0], abilityOn: false };
  }
  const state = store.get("state", null) || {
    sides: [defaultSide("Garchomp", ["Earthquake", "Dragon Claw", "Stone Edge", "Fire Fang"]),
      defaultSide("Gallade", ["Close Combat", "Psycho Cut", "Leaf Blade", "Shadow Sneak"])],
    field: { doubles: false, weather: "", terrain: "", gravity: false,
      sides: [0, 1].map(() => ({ reflect: false, lightscreen: false, veil: false, helping: false, friendguard: false, sr: false, spikes: 0 })) },
    sel: [0, 0],
  };
  const save = () => store.set("state", state);

  /* ---------- side panels ---------- */
  function sideHTML(n) {
    const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
    return `
      <div class="trainer-pick">
        <input id="s${n}-trainer" list="trainerList" spellcheck="false" autocomplete="off" placeholder="Load a trainer's team… (type a name)" aria-label="Trainer">
        <div class="team" id="s${n}-team"></div>
        ${n === 0 ? `<div class="team myteam" id="s${n}-myteam" hidden></div>` : ""}
      </div>
      <div class="mon-head">
        <img class="sprite" id="s${n}-sprite" alt="">
        <div class="mon-id">
          <input id="s${n}-species" list="speciesList" class="species" spellcheck="false" autocomplete="off" aria-label="Pokémon">
          <div class="types" id="s${n}-types"></div>
          <div class="hint" id="s${n}-note"></div>
        </div>
      </div>
      <div class="grid2">
        <label>Level</label><div class="row"><input id="s${n}-level" type="number" min="1" max="100" class="num"> <span class="muted small" id="s${n}-lvnote"></span></div>
        <label>Nature</label><select id="s${n}-nature">${NATURES.map((x) => opt(x, x + natureNote(x))).join("")}</select>
        <label>Ability</label><div class="row"><select id="s${n}-ability"></select><label class="check small" title="For abilities that need a trigger (Flash Fire, Slow Start…)"><input type="checkbox" id="s${n}-abilityOn"> on</label></div>
        <label>Item</label><input id="s${n}-item" list="itemList" spellcheck="false" autocomplete="off">
        <label>Status</label><select id="s${n}-status">${STATUS.map(([v, t]) => opt(v, t)).join("")}</select>
        <label>Current HP</label><div class="row"><input id="s${n}-hp" type="number" min="1" max="100" class="num"> <span class="muted">%</span> <span class="muted small" id="s${n}-hpabs"></span></div>
      </div>
      <table class="stats">
        <thead><tr><th></th><th>Base</th><th>IVs</th><th>EVs</th><th>Boost</th><th>Stat</th></tr></thead>
        <tbody>${LABELS.map((l, i) => `<tr><th>${l}</th><td class="base" id="s${n}-base${i}"></td>
          <td><input type="number" min="0" max="31" id="s${n}-iv${i}" class="num"></td>
          <td><input type="number" min="0" max="252" step="4" id="s${n}-ev${i}" class="num"></td>
          <td>${i ? `<select id="s${n}-boost${i}">${[6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6].map((b) => opt(b, (b > 0 ? "+" : "") + b)).join("")}</select>` : ""}</td>
          <td class="tot" id="s${n}-tot${i}"></td></tr>`).join("")}</tbody>
      </table>
      <div class="evleft small muted" id="s${n}-evleft"></div>
      <div class="moves">${[0, 1, 2, 3].map((k) => `
        <div class="move-row"><input id="s${n}-move${k}" list="moveList" spellcheck="false" autocomplete="off" aria-label="Move ${k + 1}">
          <span class="mv-info small muted" id="s${n}-mvinfo${k}"></span>
          <select id="s${n}-hits${k}" class="hits" hidden title="Hits"></select>
          <label class="check small"><input type="checkbox" id="s${n}-crit${k}"> Crit</label></div>`).join("")}
      </div>`;
  }
  function natureNote(n) {
    const nat = calc.NATURES[n];
    if (!nat || nat[0] === nat[1]) return "";
    const L = { atk: "Atk", def: "Def", spa: "SpA", spd: "SpD", spe: "Spe" };
    return ` (+${L[nat[0]]}, -${L[nat[1]]})`;
  }

  function spriteURL(e) {
    if (!e || !e.sd) return "";
    const d = calc.SPECIES[9][e.sd], base = d.baseSpecies || e.sd, forme = e.sd !== base ? e.sd.slice(base.length + 1) : "";
    return `https://play.pokemonshowdown.com/sprites/gen5/${calc.toID(base)}${forme ? "-" + calc.toID(forme) : ""}.png`;
  }

  function fillSide(n) {
    const s = state.sides[n], e = speciesEntry(s.species), g = (id) => $(`s${n}-${id}`);
    g("species").value = s.species;
    g("types").innerHTML = e ? e.types.map((t) => `<span class="type t-${t.toLowerCase()}">${t}</span>`).join("") : "";
    g("note").textContent = !e ? "Pick a Pokémon from the list." : e.sd ? "" : "Not in Showdown's data: its own abilities/moves may have no special effects here.";
    const sp = g("sprite"), url = spriteURL(e);
    // Showdown's Gen 5 sprites stop at Gen 5 Pokémon; newer ones fall back to its dex pictures.
    if (sp.dataset.want !== url) {
      sp.dataset.want = url; sp.hidden = !url; sp.removeAttribute("src");
      if (url) {
        sp.onerror = () => { if (sp.src.includes("/gen5/")) sp.src = url.replace("/gen5/", "/dex/"); else sp.hidden = true; };
        sp.src = url;
      }
    }
    g("level").value = s.level; g("nature").value = s.nature; g("status").value = s.status; g("hp").value = s.hpPct;
    g("item").value = s.item; g("abilityOn").checked = s.abilityOn;
    const own = e ? [...new Set(e.abilities.filter(Boolean))] : [];
    const others = D.abilities.filter((a) => !own.includes(a));
    g("ability").innerHTML = `<optgroup label="${esc(e ? e.name : "")}">${own.map((a) => `<option>${esc(a)}</option>`).join("")}</optgroup>` +
      `<optgroup label="All abilities">${others.map((a) => `<option>${esc(a)}</option>`).join("")}</optgroup>`;
    g("ability").value = s.ability;
    for (let i = 0; i < 6; i++) {
      g("base" + i).textContent = e ? e.bs[i] : "";
      g("iv" + i).value = s.ivs[i]; g("ev" + i).value = s.evs[i];
      if (i) g("boost" + i).value = s.boosts[i];
    }
    for (let k = 0; k < 4; k++) { g("move" + k).value = s.moves[k] || ""; g("crit" + k).checked = s.crit[k]; }
    renderTeam(n);
  }

  /** The ability for a side that just changed from Pokémon `was` to `now`: between forms of one species it
      keeps an ability both have, and coming back from a Mega restores the one it had; otherwise its first. */
  function pickAbility(s, was, now) {
    const same = was && was.sp === now.sp;
    if (!same) s.keptAbility = null;
    else if (was.abilities.includes(s.ability) && was.abilities.filter(Boolean).length > 1) s.keptAbility = s.ability;
    const keep = same ? [s.ability, s.keptAbility].find((a) => a && now.abilities.includes(a)) : null;
    s.ability = keep || now.abilities.find(Boolean) || "";
  }
  /** Setups saved before Mega abilities were right: swap in the form's own ability. */
  function fixAbility(s) {
    const e = speciesEntry(s.species), base = e && D.species.find((x) => x.sp === e.sp && x.form === 0);
    if (e && e.form && !e.abilities.includes(s.ability) && base.abilities.includes(s.ability)) pickAbility(s, base, e);
  }

  function readSide(n) {
    const s = state.sides[n], g = (id) => $(`s${n}-${id}`), num = (el, lo, hi, d) => { const v = parseInt(el.value, 10); return isNaN(v) ? d : Math.max(lo, Math.min(hi, v)); };
    const prevSpecies = s.species;
    s.species = g("species").value.trim();
    const e = speciesEntry(s.species);
    s.ability = g("ability").value;
    if (e && e.name !== prevSpecies) { s.species = e.name; pickAbility(s, speciesEntry(prevSpecies), e); }
    else if (e) s.species = e.name;
    const newLevel = num(g("level"), 1, 100, 50);
    if (newLevel !== s.level || s.species !== prevSpecies) s.listedLevel = null;
    s.level = newLevel; s.nature = g("nature").value; s.status = g("status").value;
    s.hpPct = num(g("hp"), 1, 100, 100); s.item = g("item").value.trim(); s.abilityOn = g("abilityOn").checked;
    for (let i = 0; i < 6; i++) {
      s.ivs[i] = num(g("iv" + i), 0, 31, 31); s.evs[i] = num(g("ev" + i), 0, 252, 0);
      if (i) s.boosts[i] = num(g("boost" + i), -6, 6, 0);
    }
    for (let k = 0; k < 4; k++) {
      const v = g("move" + k).value.trim(), m = movesByName.get(v.toLowerCase());
      s.moves[k] = m ? m.name : v; s.crit[k] = g("crit" + k).checked;
      const h = g("hits" + k); s.hits[k] = h.hidden ? 0 : parseInt(h.value, 10) || 0;
    }
  }

  /* ---------- field panel ---------- */
  function fillField() {
    const f = state.field;
    $("f-doubles").checked = f.doubles; $("f-weather").value = f.weather; $("f-terrain").value = f.terrain; $("f-gravity").checked = f.gravity;
    for (let i = 0; i < 2; i++) for (const k of ["reflect", "lightscreen", "veil", "helping", "friendguard", "sr"]) $(`f${i}-${k}`).checked = f.sides[i][k];
    for (let i = 0; i < 2; i++) $(`f${i}-spikes`).value = f.sides[i].spikes;
  }
  function readField() {
    const f = state.field;
    f.doubles = $("f-doubles").checked; f.weather = $("f-weather").value; f.terrain = $("f-terrain").value; f.gravity = $("f-gravity").checked;
    for (let i = 0; i < 2; i++) {
      for (const k of ["reflect", "lightscreen", "veil", "helping", "friendguard", "sr"]) f.sides[i][k] = $(`f${i}-${k}`).checked;
      f.sides[i].spikes = parseInt($(`f${i}-spikes`).value, 10) || 0;
    }
  }

  /* ---------- results ---------- */
  function run() {
    const mons = [0, 1].map((n) => { try { return makePokemon(state.sides[n]); } catch (e) { console.error(e); return null; } });
    for (let n = 0; n < 2; n++) {
      const p = mons[n], g = (id) => $(`s${n}-${id}`);
      for (let i = 0; i < 6; i++) g("tot" + i).textContent = p ? p.stats[STATS[i]] : "";
      const left = 510 - state.sides[n].evs.reduce((a, b) => a + b, 0);
      g("evleft").textContent = left >= 0 ? `${left} EVs left` : `${-left} EVs over the 510 limit`;
      g("evleft").classList.toggle("bad", left < 0);
      g("hpabs").textContent = p ? `${p.originalCurHP}/${p.maxHP()} HP` : "";
      // Boundless Black 2 gives Easy/Challenge Mode trainer Pokémon full stats at the adjusted level.
      const sl = state.sides[n].listedLevel, lvl = state.sides[n].level;
      g("lvnote").textContent = sl && sl !== lvl ? `${lvl > sl ? "+" : ""}${lvl - sl} for ${lvl > sl ? "Challenge" : "Easy"} Mode (listed Lv ${sl})` : "";
      for (let k = 0; k < 4; k++) {
        const m = movesByName.get((state.sides[n].moves[k] || "").toLowerCase()), info = g("mvinfo" + k), hs = g("hits" + k);
        const typed = state.sides[n].moves[k];
        info.innerHTML = m ? `<span class="type t-${m.type.toLowerCase()}">${m.type}</span> ${m.cat === "Status" ? "Status" : m.cat.slice(0, 4) + ". " + m.bp}`
          : typed ? '<span class="warn">Not in Boundless Black 2</span>' : "";
        const range = m && (m.sd ? calc.MOVES[9][m.sd]?.multihit : m.hits);
        const multi = Array.isArray(range) ? range : null;
        hs.hidden = !multi;
        if (multi) {
          const cur = state.sides[n].hits[k] || (multi[1] >= 5 ? 3 : multi[1]);
          hs.innerHTML = Array.from({ length: multi[1] - multi[0] + 1 }, (_, j) => multi[0] + j).map((h) => `<option value="${h}">${h} hits</option>`).join("");
          hs.value = cur; state.sides[n].hits[k] = +hs.value;
        }
      }
    }
    const results = [[], []];
    for (let n = 0; n < 2; n++) {
      const box = $(`res${n}`);
      box.innerHTML = "";
      for (let k = 0; k < 4; k++) {
        const name = state.sides[n].moves[k];
        let r = null, label = name || "—", pct = "";
        if (mons[0] && mons[1] && name && movesByName.has(name.toLowerCase())) {
          try {
            const mv = makeMove(name, state.sides[n], mons[n]);
            r = calc.calculate(gen, mons[n], mons[1 - n], mv, makeField(n));
            const [lo, hi] = r.range(), hp = mons[1 - n].maxHP();
            pct = hi ? `${(100 * lo / hp).toFixed(1)} – ${(100 * hi / hp).toFixed(1)}%` : "0%";
          } catch (e) { console.error(e); pct = "error"; }
        }
        results[n].push(r);
        const b = document.createElement("button");
        b.className = "mvres" + (state.sel[0] === n && state.sel[1] === k ? " on" : "");
        b.innerHTML = `<span>${esc(label)}</span><b>${esc(pct)}</b>`;
        b.disabled = !r;
        b.onclick = () => { state.sel = [n, k]; save(); run(); };
        box.appendChild(b);
      }
    }
    $("res0-title").textContent = mons[0] ? mons[0].name + "'s moves" : "Pokémon 1";
    $("res1-title").textContent = mons[1] ? mons[1].name + "'s moves" : "Pokémon 2";
    let [sn, sk] = state.sel, r = results[sn] && results[sn][sk];
    if (!r) { const any = [0, 1].flatMap((n) => [0, 1, 2, 3].map((k) => [n, k])).find(([n, k]) => results[n][k]); if (any) { [sn, sk] = any; r = results[sn][sk]; } }
    if (!r) { $("mainResult").textContent = "Pick two Pokémon and some moves."; $("rolls").textContent = ""; return; }
    let desc;
    try { desc = r.fullDesc(); } catch (e) { desc = r.moveDesc ? r.moveDesc() : ""; }
    $("mainResult").textContent = desc;
    const dmg = r.damage;
    $("rolls").textContent = "Possible damage amounts: (" + (Array.isArray(dmg) ? (Array.isArray(dmg[0]) ? dmg.map((x) => x.join(", ")).join(" | ") : dmg.join(", ")) : dmg) + ")";
    save();
  }

  /* ---------- wiring ---------- */
  function init() {
    $("speciesList").innerHTML = D.species.map((s) => `<option value="${esc(s.name)}">`).join("");
    $("moveList").innerHTML = D.moves.filter((m) => m.cat !== "Status" || m.bp).map((m) => `<option value="${esc(m.name)}">${esc(m.type)} · ${m.cat === "Status" ? "Status" : m.bp}</option>`).join("");
    $("itemList").innerHTML = D.items.map((i) => `<option value="${esc(i)}">`).join("");
    $("trainerList").innerHTML = TRAINERS.map((t) => `<option value="${esc(trainerLabel(t))}">${esc(t.team.map((m) => m.s).join(", "))}</option>`).join("");
    for (let n = 0; n < 2; n++) {
      const el = $(`side${n}`);
      fixAbility(state.sides[n]);
      el.insertAdjacentHTML("beforeend", sideHTML(n));
      fillSide(n);
      el.addEventListener("change", (e) => {
        if (e.target.id === `s${n}-trainer`) {
          const t = trainerByLabel.get(e.target.value.trim().toLowerCase());
          if (t) { loadTrainerMon(n, t, 0); fillSide(n); run(); }
          return;
        }
        readSide(n);
        if (e.target.id === `s${n}-species`) fillSide(n);
        if (e.target.id.startsWith(`s${n}-move`)) { const k = +e.target.id.slice(-1); state.sel = [n, k]; }
        run();
      });
      el.addEventListener("input", (e) => {
        if (e.target.id === `s${n}-trainer`) {
          const t = trainerByLabel.get(e.target.value.trim().toLowerCase());
          if (t && state.sides[n].trainer !== t.id) { loadTrainerMon(n, t, 0); fillSide(n); run(); }
          return;
        }
        if (e.target.type === "number") { readSide(n); run(); }
        if (e.target.id === `s${n}-species` && speciesEntry(e.target.value)) { readSide(n); fillSide(n); run(); }
      });
    }
    fillField();
    const dif = $("difficulty");
    dif.value = state.difficulty || "Normal";
    dif.onchange = () => {
      state.difficulty = dif.value;
      for (let n = 0; n < 2; n++) {  // reload a trainer Pokémon that's on screen, at the new level
        const s = state.sides[n], t = trainerById.get(s.trainer);
        if (t && s.trainerMon !== undefined && t.team[s.trainerMon] && t.team[s.trainerMon].s === s.species) loadTrainerMon(n, t, s.trainerMon);
        fillSide(n);
      }
      run();
    };
    $("field").addEventListener("change", () => { readField(); run(); });
    $("swap").onclick = () => { state.sides.reverse(); state.field.sides.reverse(); state.sel = [1 - state.sel[0], state.sel[1]]; fillSide(0); fillSide(1); fillField(); run(); };
    $("reset").onclick = () => { try { localStorage.removeItem("bb2calc.state"); } catch (e) { /* ignore */ } location.reload(); };
    run();
  }

  window.BB2C.app = { state, run, fillSide, makePokemon, makeMove, speciesEntry };
  init();
})();
