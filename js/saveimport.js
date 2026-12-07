"use strict";
/* Load the player's party from a Boundless Black 2 save (.dsv / .sav), using the BB2 Save Editor's reader.
   The team is kept only while the page is open: loading another save replaces it, and reloading clears it. */
(function () {
  const D = window.BB2DATA, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const STORE_ORDER = [0, 1, 2, 4, 5, 3];  // calc order HP Atk Def SpA SpD Spe -> save order HP Atk Def Spe SpA SpD
  const moveName = new Map(D.moves.map((m) => [m.id, m.name]));
  const byKey = new Map(D.species.map((s) => [s.sp + "," + s.form, s]));

  function expForLevel(growth, n) {
    if (n <= 1) return 0;
    const c = n ** 3, fl = Math.floor;
    switch (growth) {
      case 0: return c;
      case 1:
        if (n < 50) return fl((c * (100 - n)) / 50);
        if (n < 68) return fl((c * (150 - n)) / 100);
        if (n < 98) return fl((c * fl((1911 - 10 * n) / 3)) / 500);
        return fl((c * (160 - n)) / 100);
      case 2:
        if (n < 15) return fl((c * (fl((n + 1) / 3) + 24)) / 50);
        if (n < 36) return fl((c * (n + 14)) / 50);
        return fl((c * (fl(n / 2) + 32)) / 50);
      case 3: return Math.max(0, fl((6 * c) / 5) - 15 * n * n + 100 * n - 140);
      case 4: return fl((4 * c) / 5);
      case 5: return fl((5 * c) / 4);
      default: return c;
    }
  }
  function levelForExp(growth, exp) {
    let lv = 1;
    while (lv < 100 && expForLevel(growth, lv + 1) <= exp) lv++;
    return lv;
  }

  let team = null;  // [{label, set}] for the loaded save, or null

  function toSet(pk) {
    const e = byKey.get(pk.species + "," + pk.form) || byKey.get(pk.species + ",0");
    if (!e) return null;
    return {
      species: e.name, level: levelForExp(e.gr || 0, pk.exp), nature: D.natures[pk.nature] || "Hardy",
      ability: D.abilityNames[pk.ability] || e.abilities.find(Boolean) || "", item: (pk.heldItem && D.itemNames[pk.heldItem]) || "",
      ivs: STORE_ORDER.map((i) => pk.getIV(i)), evs: STORE_ORDER.map((i) => pk.getEV(i)),
      moves: [0, 1, 2, 3].map((i) => moveName.get(pk.getMove(i)) || ""),
      nick: pk.isNicknamed ? pk.nickname : "",
    };
  }

  async function loadSave(file) {
    const status = $("saveState");
    try {
      if (!D.abilityNames || !D.itemNames || !BB2.BB2Save)
        throw new Error("your browser still has part of an older version of this page. Reload the page (Ctrl+F5, or pull down to refresh on a phone) and load the save again.");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const save = new BB2.BB2Save(bytes, file.name);
      const sets = save.getParty().filter((pk) => !pk.isEmpty && !pk.isEgg).map(toSet).filter(Boolean);
      if (!sets.length) throw new Error("No Pokémon found in this save's party.");
      team = sets;
      status.textContent = `${save.trainerName}'s team · ${file.name}`;
      status.className = "save-state good";
    } catch (e) {
      console.error(e);
      team = null;
      status.textContent = "Couldn't read that save: " + e.message;
      status.className = "save-state bad";
    }
    $("saveClear").hidden = !team;
    renderAll();
  }

  function clearSave() {
    team = null;
    $("saveState").textContent = ""; $("saveState").className = "save-state";
    $("saveClear").hidden = true;
    renderAll();
  }

  function render(n) {
    const box = $(`s${n}-myteam`);
    if (!box) return;
    const s = BB2C.app.state.sides[n];
    box.hidden = !team;
    box.innerHTML = "";
    if (!team) return;
    const head = document.createElement("span");
    head.className = "myteam-label"; head.textContent = "Your team";
    box.appendChild(head);
    team.forEach((set, k) => {
      const b = document.createElement("button");
      b.className = "team-mon mine" + (s.fromSave === k && s.species === set.species ? " on" : "");
      b.innerHTML = `${esc(set.nick && set.nick !== set.species ? set.nick : set.species)} <small>Lv ${set.level}</small>`;
      b.title = [set.species, set.item && "@ " + set.item, set.ability, set.moves.filter(Boolean).join(" / ")].filter(Boolean).join(" · ");
      b.onclick = () => {
        const st = BB2C.app.state.sides[n];
        Object.assign(st, { species: set.species, level: set.level, nature: set.nature, ability: set.ability, item: set.item,
          status: "", hpPct: 100, ivs: set.ivs.slice(), evs: set.evs.slice(), boosts: [0, 0, 0, 0, 0, 0],
          moves: set.moves.slice(), crit: [false, false, false, false], hits: [0, 0, 0, 0], trainer: null, fromSave: k });
        BB2C.app.fillSide(n); BB2C.app.run();
      };
      box.appendChild(b);
    });
  }
  const renderAll = () => { render(0); render(1); };

  $("saveInput").onchange = (e) => { if (e.target.files[0]) loadSave(e.target.files[0]); e.target.value = ""; };
  $("saveClear").onclick = clearSave;
  document.addEventListener("drop", (e) => {
    const f = e.dataTransfer && e.dataTransfer.files[0];
    if (f && /\.(dsv|sav)$/i.test(f.name)) { e.preventDefault(); loadSave(f); }
  });
  document.addEventListener("dragover", (e) => e.preventDefault());

  window.BB2C.renderMyTeam = render;
  window.BB2C.save = { loadSave, clearSave, levelForExp };
  renderAll();
})();
