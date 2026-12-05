/* ==========================================================================
   Enshrouded Fan-Guides — gemeinsame Logik aller Checklisten
   (bausteine.html, terrain.html, …)

   Jede Seite ruft Checkliste({...}) mit ihren Daten auf. Das HTML-Gerüst
   (Werkzeugleiste, Chips, #list usw.) steht in der jeweiligen Seite.

   Fortschritt: Bitfeld über die Eintragsnummern (n) → base64url, steht im
   Link als #v1=… und zusätzlich in localStorage. Neue Einträge bekommen
   immer die nächste freie Nummer, damit alte Links gültig bleiben.
   ========================================================================== */

function Checkliste(cfg) {
  const {
    items,            // [{n, s, u, de, ...}] — n: feste Nummer, s: Gruppe, u: Filter-Kategorie
    groups,           // [[s, Name, Untertitel], ...] in Anzeige-Reihenfolge
    store,            // localStorage-Schlüssel
    head,             // <th>…</th> nach der Häkchen-Spalte
    cells,            // item → <td>…</td> nach der Häkchen-Spalte
    search,           // item → durchsuchbarer Text
    counts = () => true, // zählt der Eintrag zum Fortschritt?
    groupId = s => 'set' + s,
    rowClass = it => 'u-' + it.u,
  } = cfg;

  const $ = id => document.getElementById(id);
  const BY_N = Object.fromEntries(items.map(it => [it.n, it]));
  const NBITS = Math.max(...items.map(it => it.n)) + 1;
  let found = new Set();
  let viewMode = false;

  // ---------- Kodierung: Bitfeld → base64url ----------
  function encode(set) {
    const bytes = new Uint8Array(Math.ceil(NBITS / 8));
    set.forEach(n => { bytes[n >> 3] |= 1 << (n & 7); });
    let end = bytes.length;
    while (end > 0 && bytes[end - 1] === 0) end--;
    let bin = '';
    for (let i = 0; i < end; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decode(str) {
    const set = new Set();
    if (!str) return set;
    try {
      const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
      for (let i = 0; i < bin.length; i++) {
        const byte = bin.charCodeAt(i);
        for (let k = 0; k < 8; k++) if (byte & (1 << k)) set.add(i * 8 + k);
      }
    } catch (e) { /* ungültiger Link → leere Liste */ }
    return set;
  }

  function hashState() {
    const m = location.hash.match(/(?:^#|&)v1=([A-Za-z0-9_-]*)/);
    return m ? m[1] : null;
  }

  function writeURL() {
    const code = encode(found);
    history.replaceState(null, '', location.pathname + location.search + (code ? '#v1=' + code : ''));
  }

  function save() {
    try { localStorage.setItem(store, encode(found)); } catch (e) { /* privater Modus */ }
  }

  function loadSaved() {
    try { return localStorage.getItem(store); } catch (e) { return null; }
  }

  // ---------- Aufbau der Liste ----------
  function build() {
    let html = '', jump = '';
    for (const [s, name, sub] of groups) {
      const list = items.filter(it => it.s === s);
      const id = groupId(s);
      jump += `<a href="#${id}">${Checkliste.esc(name)} <b data-jc="${s}"></b></a>`;
      html += `<section data-s="${s}" id="${id}">
        <h2>${Checkliste.esc(name)} <span class="gcount" data-gc="${s}"></span></h2>
        <p class="gsub">${Checkliste.esc(sub)}</p>
        <div class="table-scroll"><table class="blocks">
          <thead><tr><th class="c-chk"><label class="chk-all" title="Alle sichtbaren Einträge in ${Checkliste.esc(name)} abhaken">
            <input type="checkbox" data-all="${s}" aria-label="Alle in ${Checkliste.esc(name)} auswählen"><span>Alle auswählen</span></label></th>${head}</tr></thead>
          <tbody>${list.map(it => `<tr data-n="${it.n}" class="${rowClass(it)}">
            <td class="c-chk"><input type="checkbox" aria-label="${Checkliste.esc(it.de)} gefunden"></td>${cells(it)}</tr>`).join('')}</tbody>
        </table></div>
      </section>`;
    }
    $('list').innerHTML = html;
    $('jump').innerHTML = jump;
  }

  // ---------- Anzeige aktualisieren ----------
  const activeU = () => new Set([...document.querySelectorAll('#chips .chip[data-u]')]
    .filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.dataset.u));

  function render() {
    const q = $('q').value.trim().toLowerCase();
    const us = activeU();
    const hide = $('hideFound').getAttribute('aria-pressed') === 'true';
    let any = false;

    document.querySelectorAll('#list tr[data-n]').forEach(tr => {
      const it = BY_N[tr.dataset.n];
      const isFound = found.has(it.n);
      tr.classList.toggle('found', isFound);
      const cb = tr.querySelector('input');
      cb.checked = isFound;
      cb.disabled = viewMode;
      const show = us.has(it.u) && (!q || search(it).toLowerCase().includes(q)) && !(hide && isFound);
      tr.hidden = !show;
      if (show) any = true;
    });

    document.querySelectorAll('#list section').forEach(sec => {
      const rows = [...sec.querySelectorAll('tr[data-n]:not([hidden])')];
      sec.hidden = !rows.length;
      // „Alle auswählen“: an, wenn alle sichtbaren abgehakt sind; halb, wenn nur einige
      const box = sec.querySelector('[data-all]');
      const d = rows.filter(tr => found.has(+tr.dataset.n)).length;
      box.checked = rows.length > 0 && d === rows.length;
      box.indeterminate = d > 0 && d < rows.length;
      box.disabled = viewMode;
    });
    $('empty').hidden = any;

    // Fortschritt gesamt und pro Gruppe
    const all = items.filter(counts);
    const done = all.filter(it => found.has(it.n)).length;
    $('count').textContent = `${done} / ${all.length} gefunden`;
    $('bar').style.width = (100 * done / all.length) + '%';
    for (const [s] of groups) {
      const g = items.filter(it => it.s === s && counts(it));
      const d = g.filter(it => found.has(it.n)).length;
      const gc = document.querySelector(`[data-gc="${s}"]`);
      gc.textContent = `${d} / ${g.length}`;
      gc.classList.toggle('done', d === g.length);
      document.querySelector(`[data-jc="${s}"]`).textContent = `${d}/${g.length}`;
    }
    if (viewMode) $('sharedCount').textContent = `${done} / ${all.length} gefunden`;
    document.body.classList.toggle('viewmode', viewMode);
  }

  function commit() {
    save();
    writeURL();
    render();
  }

  // ---------- Laden: Link, gespeicherter Stand oder geteilte Ansicht ----------
  function init() {
    const fromURL = hashState();
    const saved = loadSaved();
    viewMode = false;
    if (fromURL === null) {
      found = decode(saved || '');
      writeURL();
    } else {
      found = decode(fromURL);
      const urlCode = encode(found);
      const savedCode = encode(decode(saved || ''));
      if (saved === null || savedCode === '' || savedCode === urlCode) {
        save(); // eigener Link oder noch keine eigene Liste → direkt übernehmen
      } else {
        viewMode = true; // fremde Liste: nur ansehen, bis der Nutzer entscheidet
      }
    }
    $('shared').classList.toggle('on', viewMode);
    render();
  }

  // ---------- Ereignisse ----------
  build();

  $('list').addEventListener('change', e => {
    if (e.target.type !== 'checkbox' || viewMode) return;
    if (e.target.dataset.all !== undefined) {
      // Alle sichtbaren Einträge der Gruppe an- bzw. abhaken
      const rows = e.target.closest('section').querySelectorAll('tr[data-n]:not([hidden])');
      rows.forEach(tr => {
        const n = +tr.dataset.n;
        e.target.checked ? found.add(n) : found.delete(n);
      });
    } else {
      const n = +e.target.closest('tr').dataset.n;
      e.target.checked ? found.add(n) : found.delete(n);
    }
    commit();
  });

  $('chips').addEventListener('click', e => {
    const c = e.target.closest('.chip');
    if (!c) return;
    c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    render();
  });

  $('q').addEventListener('input', render);

  $('share').addEventListener('click', async () => {
    if (!viewMode) writeURL();
    const url = location.href;
    const btn = $('share');
    try {
      await navigator.clipboard.writeText(url);
      btn.textContent = '✓ Link kopiert';
    } catch (e) {
      window.prompt('Link zum Kopieren:', url);
    }
    setTimeout(() => { btn.textContent = '🔗 Link kopieren'; }, 2000);
  });

  $('reset').addEventListener('click', () => {
    if (viewMode) return;
    if (!confirm('Wirklich alle Häkchen entfernen? Das lässt sich nicht rückgängig machen.')) return;
    found = new Set();
    commit();
  });

  $('adopt').addEventListener('click', () => {
    viewMode = false;
    $('shared').classList.remove('on');
    commit();
  });

  $('backMine').addEventListener('click', () => {
    viewMode = false;
    found = decode(loadSaved() || '');
    writeURL();
    $('shared').classList.remove('on');
    render();
  });

  // Sprunglinks scrollen per JS, damit der Fortschritt im Link (#v1=…) erhalten bleibt
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    const target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target || a.getAttribute('href') === '#top') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const offset = document.querySelector('.toolbar').offsetHeight + 8;
    window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - offset, behavior: 'smooth' });
  });

  // Neuer Link in denselben Tab eingefügt
  window.addEventListener('hashchange', () => { if (hashState() !== null) init(); });

  init();
}

// ---------- Hilfen für die Zeilen-Vorlagen der Seiten ----------
Checkliste.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
Checkliste.TOOLS = 'https://www.enshrouded.tools';
Checkliste.ICON_FALLBACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9Z M12 12l8-4.5 M12 12v9 M12 12 4 7.5"/></svg>';

// Icon-Zelle mit Ersatz-Symbol, falls das Bild von enshrouded.tools nicht lädt
Checkliste.icon = path => {
  const img = path
    ? `<img src="${Checkliste.TOOLS}${path}" alt="" loading="lazy" onerror="this.parentNode.classList.add('nopic');this.remove()">`
    : '';
  return `<td class="c-ico"><span class="bico${path ? '' : ' nopic'}">${img}${Checkliste.ICON_FALLBACK}</span></td>`;
};
