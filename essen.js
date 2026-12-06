/* Buff-Food-Rechner: Daten + Logik (Stand Update 1.0)
   Regel: pro Essenstyp zählt nur ein Gericht → beste N Typen mit je ihrem besten Gericht.
   Ausrüstung: K Küche · S Kochstation · O Ofen · G Meeresfrüchtegrill · A Almanach */
(function () {
  const STATS = {
    mel: ['Nahkampfschaden', '%'], rng: ['Fernkampfschaden', '%'], dag: ['Dolchschaden', '%'], mag: ['Magieschaden', '%'],
    hp: ['Leben', ''], mana: ['Mana', ''], sta: ['Ausdauer', ''],
    hpr: ['Lebens-Regeneration', ''], mpr: ['Mana-Regeneration', ''], spr: ['Ausdauer-Regeneration', ''],
    frost: ['Frostresistenz', ''], ice: ['Eisresistenz', '%'], oxy: ['Max. Sauerstoff', ''],
    wild: ['Schaden gg. Wildtiere', '%'], fell: ['Schaden gg. Verderbte (Fell)', '%']
  };
  const WKEYS = ['mel', 'rng', 'dag', 'mag', 'hp', 'mana', 'hpr', 'mpr', 'spr'];
  const EQUIP = { K: 'Küche', S: 'Kochstation', O: 'Ofen', G: 'Meeresfrüchtegrill', A: 'Almanach der Pflanzen' };
  const PRESETS = {
    melee: ['Nahkampf', { mel: 5, hp: 2, spr: 2, hpr: 1 }],
    ranged: ['Fernkampf (Bogen/Armbrust)', { rng: 5, hp: 2, spr: 2 }],
    dagger: ['Dolch', { dag: 5, hp: 2, spr: 2 }],
    magic: ['Magie (Stäbe)', { mag: 5, mana: 3, mpr: 2, hp: 1 }],
    tank: ['Tank / Leben', { hp: 5, hpr: 4 }]
  };
  // [Name, Typ, Ausrüstung, Zutaten, Buffs]
  const D = [
    ['Grandleaf Cabbage Rolls','Fleisch','K','5 Grandleaf Cabbage, 5 Raw Fatty Meat, 3 Salt','spr12 hp320'],
    ['Crab Cakes','Fleisch','KG','5 Crab Meat, 3 Eggs, 5 Salt, 2 Milk','wild21 hp280'],
    ['Beef Stew','Fleisch','KS','2 Eggs, 3 Raw Fatty Meat, 4 Tomato, 3 Frizzy Goat Milk','hpr12 hp240 frost2'],
    ['Meat Wrap','Fleisch','KO','5 Penny Bun, 3 Raw Dune Armadillo Meat, 5 Flat Bread, 5 Water','mag6 hp200'],
    ['Chicken Soup','Fleisch','KSA','3 Forest Beet, 1 Salt, 3 Raw Bird Meat, 3 Bell Pepper, 5 Water','hp160 dag6 rng6'],
    ['Plantain Salad with Aurora Beans','Gemüse','K','5 Plantain, 5 Aurora Beans, 2 Bell Pepper, 2 Salt','rng24 dag24 hpr12'],
    ['Taro Root Curry','Gemüse','KS','5 Raw Taro, 5 Cooked Rice, 3 Bell Pepper, 2 Coconut Milk, 2 Spice','rng21 mana60 dag21'],
    ['Stir-Fried Vegetables','Gemüse','KO','5 Corncob, 5 Forest Beet, 5 Tomato, 5 Bell Pepper, 3 Spice','rng15 dag15 spr12'],
    ['Pumpkin Soup','Gemüse','KS','5 Pumpkin, 3 Gentian, 3 Frizzy Goat Milk, 3 Salt','frost2 dag18 rng18 spr12'],
    ['Vegetable Soup','Gemüse','KSA','3 Forest Beet, 1 Salt, 3 Bell Pepper, 3 Tomato, 5 Water','rng12 dag12 mpr12'],
    ['Vegetable Puree','Gemüse','KS','5 Forest Beet, 1 Salt, 5 Water','dag9 spr9 rng9 sta10'],
    ['Meat and Forest Beet Skewer','Gemüse','S','Raw Skewer (1 Forest Beet, 1 Raw Game)','hp40 rng12 dag12 spr6'],
    ['Meat and Tomato Skewer','Gemüse','S','Raw Skewer (1 Tomato, 1 Raw Lean Meat)','hp30 rng9 dag9 spr3'],
    ['Thyme Tea','Flüssigkeit','KA','5 Thyme, 3 Honey, 5 Water','mpr16 sta70 frost4'],
    ['Pearlbloom Nectar','Flüssigkeit','KA','5 Bloomheart Fruit, 5 Prickle Pearl, 5 Water','sta70 hpr12'],
    ['Ginger Tea','Flüssigkeit','KSA','5 Ginger, 5 Water','ice10 sta60 frost3'],
    ['Coconana Smoothie','Flüssigkeit','KA','5 Banana, 5 Coconut Milk','hpr9 spr30 sta30'],
    ['Herbal Mountain Tea','Flüssigkeit','KSA','5 Gentian, 5 Water','sta50 mana100 spr24'],
    ['Spiced Tea','Flüssigkeit','KSA','5 Saffron, 2 Spice, 5 Water','sta40 spr21 frost1'],
    ['Rooibos Tea','Flüssigkeit','KSA','5 Rooibos, 5 Water','sta30 spr18'],
    ['Chamomile Tea','Flüssigkeit','KS','5 Chamomile, 5 Water','sta20 hpr12'],
    ['Coconut Milk','Flüssigkeit','S','5 Coconut, 2 Water','spr27 sta60'],
    ['Cooked Fae Deer Milk','Flüssigkeit','S','1 Honey, 4 Uncooked Fae Deer Milk','sta20 spr15'],
    ['Prickle Pearl Tart','Süßes','KA','5 Shortcrust Pastry Base, 5 Prickle Pearl, 5 Coconut Milk, 5 Sugar, 5 Eggs','spr75'],
    ['Candied Ginger','Süßes','KA','5 Ginger, 5 Sugar','mpr48 spr21'],
    ['Honey Baked Banana','Süßes','KA','5 Honey, 5 Banana','spr85 hpr21'],
    ['Strawberry Cake','Süßes','KAO','5 Shortcrust Pastry Base, 10 Strawberry, 5 Saffron','spr60 hpr15'],
    ['Purple Berry Cake','Süßes','KAO','5 Shortcrust Pastry Base, 10 Dried Purple Berry, 5 Gloomberry','spr55 hpr6'],
    ['Popcorn','Süßes','KS','5 Corncob, 1 Honey','spr20 mel4'],
    ['Grilled Yucca Fruit','Süßes','S','5 Yucca Fruit','spr55'],
    ['Sugar','Süßes','S','10 Sugar Cane','spr50'],
    ['Exotic Fruit Salad','Obst','K','5 Prickle Pearl, 5 Bloomheart Fruit, 5 Strawberry, 5 Date','hpr24'],
    ['Plantain Curry','Obst','KS','5 Cooked Rice, 5 Plantain, 5 Coconut Milk, 2 Spice','spr9 hpr21'],
    ['Strawberry Milkshake','Obst','KA','5 Strawberry, 5 Frizzy Goat Milk, 5 Snow, 5 Sugar','hpr18 spr12'],
    ['Fruit Bowl','Obst','KA','4 Date, 4 Strawberry, 4 Purple Berries, 5 Yucca Fruit, 4 Gloomberry, 4 Honey','hpr15 spr9'],
    ['Cabbage Mushroom Rice','Pilz','K','5 Shiitake Mushroom, 5 Cooked Rice, 5 Grandleaf Cabbage, 3 Thyme','mana140 mag24'],
    ['Algae Salad','Pilz','KA','5 Algae, 4 Ginger, 3 Sugar, 5 Shiitake Mushroom','mag21 mana120'],
    ['Yellow Glow Soup','Pilz','KSA','5 Chanterelle, 5 Gentian, 5 Water','frost2 mpr10 mana100 mag18'],
    ['Glow Soup','Pilz','KSA','4 Spice, 10 Azure Russula, 5 Water','mag15 mpr8'],
    ['Mushroom Omelette','Pilz','KO','10 Penny Bun, 5 Eggs','mag12 hpr9'],
    ['Roasted Shiitake Mushroom','Pilz','S','1 Shiitake Mushroom','mag21'],
    ['Roasted Azure Russula','Pilz','S','1 Azure Russula','mag9'],
    ['Grilled Penny Bun','Pilz','S','1 Penny Bun','mag6'],
    ['Meat and Azure Russula Skewer','Pilz','S','Raw Skewer (1 Azure Russula, 1 Raw Game)','hp40 mpr8 mag12'],
    ['Meat and Mushroom Skewer','Pilz','S','Raw Skewer (1 Penny Bun, 1 Raw Lean Meat)','hp30 mpr4 mag9'],
    ['Fish Tacos','Fisch','KA','5 Plantain, 5 Flat Bread, 5 Aurora Beans, 1 Fisch (Thornridge/Yellowfin/Shockfin/Specklefin/Cinderscale)','oxy75 spr21 hp50'],
    ['Sushi','Fisch','KA','5 Algae, 5 Cooked Rice, 2 Silverback/Crimsonback/Yellowfin','oxy40 hp30'],
    ['Grilled Fish with Coconut Rice','Fisch','KG','2 Seared Fish Filet, 5 Coconut Milk, 5 Cooked Rice, 5 Grilled Algae Buds, 2 Raw Taro','oxy60 hp100 sta30 spr30'],
    ['Fish Chowder','Fisch','KS','3 Corncob, 2 Crimsonback/Emberfin/Waveleaper/Shadowtail, 5 Forest Beet, 5 Milk, 2 Flour','hp30 oxy30 sta15 spr6'],
    ['Tomato Fish Soup','Fisch','KS','5 Tomato, 2 Stripetail/Sunscale/Whiskerfin, 5 Water','hp30 oxy20'],
    ['Glimmer Gentian Tea','Nachtpflanze','KA','3 Glimmer Gentian, 3 Stapelia Starflower, 5 Water','fell15'],
    ['Shadowbloom Wrap','Nachtpflanze','KO','2 Yucca Fruit, 3 Shadowbloom, 5 Flat Bread','hp160'],
    ['Calla Luna Soup','Nachtpflanze','KS','1 Salt, 3 Calla Luna, 5 Sage Leaves, 5 Water','mana40 mpr6'],
    ['Aurora Bean Rice','Getreide','KS','5 Cooked Rice, 5 Aurora Beans, 3 Bell Pepper, 3 Tomato','mel24 mpr12'],
    ['Fried Rice','Getreide','KS','5 Cooked Rice, 5 Eggs, 3 Bell Pepper, 3 Corncob, 2 Raw Taro','sta10 mel21'],
    ['Creamy Mushroom Spaetzle','Getreide','KS','2 Flour, 5 Eggs, 3 Frizzy Goat Milk, 5 Penny Bun','sta20 mel18 frost2 spr9'],
    ['Open Sandwich','Getreide','KO','5 Saffron, 5 Grilled Wolf Meat, 5 Flat Bread','hp80 mel15'],
    ['Cooked Rice','Getreide','S','4 Raw Rice, 1 Salt','mel21'],
    ['Roasted Corncob','Getreide','S','1 Corncob','mel6'],
    ['Meat and Hazelnut Skewer','Getreide','S','Raw Skewer (1 Hazelnut, 1 Raw Game)','hpr6 hp40 mel12'],
    ['Meat and Corncob Skewer','Getreide','S','Raw Skewer (1 Corncob, 1 Raw Lean Meat)','hpr3 hp30 mel9'],
    ['Grilled Fatty Meat','Fleisch','S','1 Raw Fatty Meat','hp200 frost1'],
    ['Grilled Dune Armadillo','Fleisch','S','1 Raw Dune Armadillo Meat','hp160'],
    ['Grilled Bird Meat','Fleisch','S','1 Raw Bird Meat','hp120'],
    ['Grilled Game','Fleisch','S','1 Raw Game','hp80'],
    ['Grilled Wolf Meat','Fleisch','S','1 Raw Wolf Meat','hp60'],
    ['Grilled Lean Meat','Fleisch','S','1 Raw Lean Meat','hp40'],
    ['Boiled Eggs','Ei','S','5 Eggs, 5 Water','spr9 hpr9']
  ].map(function (r, i) {
    const b = {};
    r[4].split(' ').forEach(function (t) { const m = t.match(/^([a-z]+)(\d+)$/); b[m[1]] = +m[2]; });
    return { id: i, name: r[0], type: r[1], eq: r[2].split(''), ingr: r[3], buffs: b };
  });

  const MAX = {};
  Object.keys(STATS).forEach(function (s) { MAX[s] = Math.max.apply(null, D.map(function (d) { return d.buffs[s] || 0; })); });

  const KEY = 'essen.v1';
  let st = { preset: 'melee', w: Object.assign({}, PRESETS.melee[1]), slots: 3, equip: 'KSOGA', off: [], type: '', q: '' };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
  const save = function () { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };
  const $ = function (id) { return document.getElementById(id); };
  const esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  const ok = function (d) { return st.off.indexOf(d.id) < 0 && d.eq.every(function (e) { return st.equip.indexOf(e) >= 0; }); };
  const score = function (d) { let s = 0; for (const k in d.buffs) s += (st.w[k] || 0) * d.buffs[k] / MAX[k]; return s; };
  const fmt = function (k, v) { return '+' + v + (STATS[k][1] === '%' ? ' %' : '') + ' ' + STATS[k][0]; };
  const buffHtml = function (d) {
    return Object.keys(d.buffs).map(function (k) {
      return '<span class="e-b' + (st.w[k] ? ' hit' : '') + '">' + esc(fmt(k, d.buffs[k])) + '</span>';
    }).join(' ');
  };
  const eqHtml = function (d) { return d.eq.map(function (e) { return EQUIP[e].split(' ')[0]; }).join(' · '); };

  function renderResult() {
    const byType = {};
    D.filter(ok).forEach(function (d) { (byType[d.type] = byType[d.type] || []).push(d); });
    const slots = Object.keys(byType).map(function (t) {
      const l = byType[t].map(function (d) { return { d: d, s: score(d) }; }).sort(function (a, b) { return b.s - a.s; });
      return { t: t, l: l };
    }).filter(function (x) { return x.l[0].s > 0; }).sort(function (a, b) { return b.l[0].s - a.l[0].s; }).slice(0, st.slots);
    if (!slots.length) { $('result').innerHTML = '<p class="e-empty">Keine passenden Gerichte — wähle oben Werte mit Wichtigkeit &gt; 0 oder schalte mehr Ausrüstung frei.</p>'; return; }
    const tot = {};
    const li = function (k, v) {
      return '<li' + (st.w[k] ? ' class="hit"' : '') + '>' + STATS[k][0] + '<span class="pct">+' + v + (STATS[k][1] === '%' ? ' %' : '') + '</span></li>';
    };
    const order = function (o) { return Object.keys(o).sort(function (x, y) { return (st.w[y] || 0) - (st.w[x] || 0); }); };
    let html = '<div class="cards">';
    slots.forEach(function (x) {
      const d = x.l[0].d;
      for (const k in d.buffs) tot[k] = (tot[k] || 0) + d.buffs[k];
      const alt = x.l.slice(1, 3).filter(function (a) { return a.s > 0; }).map(function (a) { return esc(a.d.name); }).join(', ');
      html += '<div class="card e-card"><h4>' + esc(d.name) + ' <span class="kind">' + esc(x.t) + '</span></h4><ul>' +
        order(d.buffs).map(function (k) { return li(k, d.buffs[k]); }).join('') + '</ul><div class="rec">' +
        '<div><b>Zutaten:</b> ' + esc(d.ingr) + '</div><div><b>Ausrüstung:</b> ' + esc(eqHtml(d)) + '</div>' +
        (alt ? '<div><b>Alternativen:</b> ' + alt + '</div>' : '') + '</div></div>';
    });
    html += '<div class="card e-card e-sum"><h4>Gesamt <span class="kind">' + slots.length + ' Gerichte</span></h4><ul>' +
      order(tot).map(function (k) { return li(k, tot[k]); }).join('') + '</ul></div></div>';
    if (slots.length < st.slots) html += '<p class="e-empty">Nur ' + slots.length + ' passende Essenstypen verfügbar.</p>';
    $('result').innerHTML = html;
  }

  function renderTable() {
    const q = st.q.toLowerCase();
    const rows = D.filter(function (d) {
      return (!st.type || d.type === st.type) && (!q || (d.name + ' ' + d.ingr).toLowerCase().indexOf(q) >= 0);
    }).sort(function (a, b) { return score(b) - score(a) || a.name.localeCompare(b.name); });
    const types = Array.from(new Set(D.map(function (d) { return d.type; })));
    const html = types.map(function (t) {
      const list = rows.filter(function (d) { return d.type === t; });
      if (!list.length) return '';
      return '<h3 class="e-th">' + t + ' <small>(' + list.length + ')</small></h3><div class="table-scroll"><table class="dishes">' +
        '<thead><tr><th>Kann ich</th><th>Gericht</th><th>Buffs</th><th>Zutaten</th><th>Ausrüstung</th></tr></thead><tbody>' +
        list.map(function (d) {
          const eqok = d.eq.every(function (e) { return st.equip.indexOf(e) >= 0; });
          return '<tr class="' + (ok(d) ? '' : 'e-off') + '"><td class="e-c"><input type="checkbox" data-id="' + d.id + '"' + (st.off.indexOf(d.id) < 0 ? ' checked' : '') +
            ' aria-label="Kann ich kochen: ' + esc(d.name) + '"></td><td class="e-n"><b>' + esc(d.name) + '</b></td><td data-l="Buffs">' + buffHtml(d) +
            '</td><td data-l="Zutaten">' + esc(d.ingr) + '</td><td data-l="Ausrüstung">' + esc(eqHtml(d)) + (eqok ? '' : ' <span class="gde">(nicht freigeschaltet)</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }).join('');
    $('rows').innerHTML = html || '<p class="e-empty">Keine Treffer.</p>';
  }

  function renderControls() {
    $('presets').innerHTML = Object.keys(PRESETS).map(function (k) {
      return '<button type="button" class="chip" data-p="' + k + '" aria-pressed="' + (st.preset === k) + '">' + PRESETS[k][0] + '</button>';
    }).join('') + '<button type="button" class="chip" data-p="custom" aria-pressed="' + (st.preset === 'custom') + '">Eigene</button>';
    $('slots').innerHTML = [3, 4].map(function (n) {
      return '<button type="button" class="chip" data-s="' + n + '" aria-pressed="' + (st.slots === n) + '">' + n + ' Plätze</button>';
    }).join('');
    $('weights').innerHTML = WKEYS.map(function (k) {
      const v = st.w[k] || 0;
      return '<label class="e-w"><span class="e-wl">' + STATS[k][0] + '</span><input type="range" min="0" max="5" step="1" data-w="' + k + '" value="' + v + '" style="--v:' + v * 20 + '%"><b class="e-wv">' + v + '</b></label>';
    }).join('');
    $('equip').innerHTML = Object.keys(EQUIP).map(function (k) {
      return '<label class="e-eq"><input type="checkbox" data-e="' + k + '"' + (st.equip.indexOf(k) >= 0 ? ' checked' : '') + '> ' + EQUIP[k] + '</label>';
    }).join('');
    const types = Array.from(new Set(D.map(function (d) { return d.type; })));
    $('types').innerHTML = ['<button type="button" class="chip" data-t="" aria-pressed="' + (!st.type) + '">Alle</button>'].concat(types.map(function (t) {
      return '<button type="button" class="chip" data-t="' + t + '" aria-pressed="' + (st.type === t) + '">' + t + '</button>';
    })).join('');
    $('q').value = st.q;
  }

  function update(full) { save(); if (full) renderControls(); renderResult(); renderTable(); }

  document.addEventListener('click', function (e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p) {
      st.preset = b.dataset.p;
      if (b.dataset.p !== 'custom') st.w = Object.assign({}, PRESETS[b.dataset.p][1]);
      update(true);
    } else if (b.dataset.s) { st.slots = +b.dataset.s; update(true); }
    else if (b.dataset.t !== undefined && b.closest('#types')) { st.type = b.dataset.t; update(true); }
    else if (b.id === 'all-on') { st.off = []; update(true); }
    else if (b.id === 'all-off') { st.off = D.map(function (d) { return d.id; }); update(true); }
  });
  document.addEventListener('input', function (e) {
    const t = e.target;
    if (t.dataset.w) {
      st.w[t.dataset.w] = +t.value; st.preset = 'custom';
      t.nextElementSibling.textContent = t.value; t.style.setProperty('--v', t.value * 20 + '%');
      document.querySelectorAll('#presets .chip').forEach(function (c) { c.setAttribute('aria-pressed', c.dataset.p === 'custom'); });
      update(false);
    } else if (t.id === 'q') { st.q = t.value; update(false); }
  });
  document.addEventListener('change', function (e) {
    const t = e.target;
    if (t.dataset.e) {
      const s = new Set(st.equip.split('')); t.checked ? s.add(t.dataset.e) : s.delete(t.dataset.e); st.equip = Array.from(s).join('');
      update(false);
    } else if (t.dataset.id) {
      const id = +t.dataset.id, i = st.off.indexOf(id);
      if (t.checked && i >= 0) st.off.splice(i, 1); else if (!t.checked && i < 0) st.off.push(id);
      update(false);
    }
  });

  update(true);
})();
