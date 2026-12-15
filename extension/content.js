(function () {
  'use strict';
  if (window.__rfLoaded) return;
  window.__rfLoaded = true;

  const list = document.querySelector('#item-restoration-list-container');
  if (!list) return;
  const pager = document.querySelector('.st-pagination');
  const totalPages = pager ? parseInt(pager.dataset.totalPages, 10) || 1 : 1;
  const totalCount = pager ? pager.dataset.totalCount : null;

  const QUALITIES = { 0: 'Poor', 1: 'Common', 2: 'Uncommon', 3: 'Rare', 4: 'Epic', 5: 'Legendary', 6: 'Artifact', 7: 'Heirloom' };
  const QCOLOR = { 0: '#9d9d9d', 1: '#fff', 2: '#1eff00', 3: '#0070dd', 4: '#a335ee', 5: '#ff8000', 6: '#e6cc80', 7: '#00ccff' };

  // ---------- UI ----------
  const css = `
  #rf-panel{background:#15171e;border:1px solid #2b2f3a;border-radius:4px;padding:12px;margin:0 0 12px;color:#ddd;font-size:13px}
  #rf-panel .rf-row{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;margin-bottom:8px}
  #rf-panel label{display:flex;flex-direction:column;gap:3px;font-size:11px;color:#9aa;text-transform:uppercase;letter-spacing:.03em}
  #rf-panel input,#rf-panel select{background:#0b0c10;color:#eee;border:1px solid #3a3f4d;border-radius:3px;padding:5px 7px;font-size:13px;min-width:0}
  #rf-panel input[type=text]{width:220px}
  #rf-panel input[type=number]{width:80px}
  #rf-panel input[type=date]{width:140px}
  #rf-panel button{background:#148eff;color:#fff;border:0;border-radius:3px;padding:6px 12px;cursor:pointer;font-size:13px}
  #rf-panel button.rf-sec{background:#2b2f3a}
  #rf-panel button:disabled{opacity:.5;cursor:default}
  #rf-status{font-size:12px;color:#9aa}
  .rf-hidden{display:none!important}`;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const panel = document.createElement('div');
  panel.id = 'rf-panel';
  panel.innerHTML = `
    <div class="rf-row">
      <label>Name<input type="text" id="rf-name" placeholder="e.g. cloak, of the bear"></label>
      <label>Min quality<select id="rf-quality"><option value="-1">Any</option>${Object.entries(QUALITIES).map(([k, v]) => `<option value="${k}" style="color:${QCOLOR[k]}">${v}</option>`).join('')}</select></label>
      <label>Category<select id="rf-category"><option value="">Any</option></select></label>
      <label>Reason<select id="rf-reason"><option value="">Any</option></select></label>
    </div>
    <div class="rf-row">
      <label>Removed from<input type="date" id="rf-from"></label>
      <label>Removed to<input type="date" id="rf-to"></label>
      <label>Max COD (gold)<input type="number" id="rf-cod" min="0" step="1" placeholder="any"></label>
      <label>Sort<select id="rf-sort">
        <option value="">Site order (newest)</option>
        <option value="name">Name A–Z</option>
        <option value="quality">Quality (best first)</option>
        <option value="cod">COD (highest first)</option>
        <option value="dateAsc">Date (oldest first)</option>
      </select></label>
      <button class="rf-sec" id="rf-clear">Clear</button>
    </div>
    <div class="rf-row" style="margin-bottom:0;align-items:center">
      <button id="rf-load">Load all ${totalPages} pages${totalCount ? ` (${totalCount} items)` : ''}</button>
      <span id="rf-status"></span>
    </div>`;
  list.parentElement.insertBefore(panel, list);

  const $ = (id) => document.getElementById(id);
  const status = $('rf-status');

  // ---------- data helpers ----------
  function info(li) {
    if (li._rf) return li._rf;
    const reasonText = (li.querySelector('.item-reason')?.textContent || '').replace(/\s+/g, ' ').trim();
    const m = reasonText.match(/^(.*?)\s+on\s+(\d{1,2})\/(\d{1,2})\/(\d{4})/i);
    const cod = li.querySelector('[id^="cod-cost-"]');
    const copper = cod ? (+cod.dataset.gold || 0) * 10000 + (+cod.dataset.silver || 0) * 100 + (+cod.dataset.copper || 0) : 0;
    const cat = (li.querySelector('.item-category')?.textContent || '').replace(/\s+/g, ' ').trim();
    return (li._rf = {
      name: (li.dataset.itemName || '').toLowerCase(),
      quality: parseInt(li.dataset.itemQualityId, 10) || 0,
      category: cat,
      reason: m ? m[1] : reasonText,
      date: m ? `${m[4]}-${m[3].padStart(2, '0')}-${m[2].padStart(2, '0')}` : '', // site shows DD/MM/YYYY
      copper,
    });
  }
  const items = () => [...list.querySelectorAll(':scope > li.restoration-item-container')];
  items().forEach((li, i) => (li.dataset.rfOrder = i));

  function refreshOptions() {
    for (const [id, key] of [['rf-category', 'category'], ['rf-reason', 'reason']]) {
      const sel = $(id);
      const cur = sel.value;
      const vals = [...new Set(items().map((li) => info(li)[key]).filter(Boolean))].sort();
      sel.innerHTML = '<option value="">Any</option>' + vals.map((v) => `<option>${v.replace(/</g, '&lt;')}</option>`).join('');
      sel.value = vals.includes(cur) ? cur : '';
    }
  }

  // ---------- filtering ----------
  function apply() {
    const words = $('rf-name').value.toLowerCase().split(/\s*,\s*/).filter(Boolean);
    const q = +$('rf-quality').value;
    const cat = $('rf-category').value;
    const reason = $('rf-reason').value;
    const from = $('rf-from').value;
    const to = $('rf-to').value;
    const codMax = $('rf-cod').value === '' ? Infinity : +$('rf-cod').value * 10000;

    let shown = 0;
    const all = items();
    for (const li of all) {
      const d = info(li);
      const ok =
        (!words.length || words.some((w) => d.name.includes(w))) &&
        d.quality >= q &&
        (!cat || d.category === cat) &&
        (!reason || d.reason === reason) &&
        (!from || (d.date && d.date >= from)) &&
        (!to || (d.date && d.date <= to)) &&
        d.copper <= codMax;
      li.classList.toggle('rf-hidden', !ok);
      if (ok) shown++;
    }

    const sort = $('rf-sort').value;
    const cmp = {
      '': (a, b) => a.dataset.rfOrder - b.dataset.rfOrder,
      name: (a, b) => info(a).name.localeCompare(info(b).name),
      quality: (a, b) => info(b).quality - info(a).quality,
      cod: (a, b) => info(b).copper - info(a).copper,
      dateAsc: (a, b) => info(a).date.localeCompare(info(b).date) || b.dataset.rfOrder - a.dataset.rfOrder,
    }[sort];
    all.sort(cmp).forEach((li) => list.appendChild(li));

    const noRes = $('item-filter-no-results');
    if (noRes) noRes.style.display = shown ? 'none' : 'block';
    status.textContent = `Showing ${shown} of ${all.length} loaded items` + (loadedAll ? '' : ` (only this page is loaded; use “Load all” to filter everything)`);
  }

  let t;
  const debounced = () => { clearTimeout(t); t = setTimeout(apply, 150); };
  panel.querySelectorAll('input,select').forEach((el) => el.addEventListener('input', debounced));
  $('rf-clear').addEventListener('click', () => {
    panel.querySelectorAll('input').forEach((el) => (el.value = ''));
    panel.querySelectorAll('select').forEach((el) => (el.selectedIndex = 0));
    apply();
  });

  // ---------- load every page ----------
  let loadedAll = totalPages <= 1;
  async function loadAll() {
    const btn = $('rf-load');
    btn.disabled = true;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    // Blizzard's server is unreliable here: parallel requests sometimes come back empty,
    // and its paging order isn't stable, so an item can show up on two pages while
    // another item is never shown. So: one page at a time, retry empty pages,
    // then re-read the pages around duplicates until every item has been found.
    async function fetchPage(p) {
      const url = new URL(location.href);
      url.searchParams.set('page', p);
      for (let attempt = 0; attempt < 4; attempt++) {
        // Firefox content scripts: content.fetch makes the request as the page itself (with its login)
        const pageFetch = typeof content !== 'undefined' && content && content.fetch ? content.fetch.bind(content) : fetch;
        const html = await pageFetch(url.href, { credentials: 'include' }).then((r) => r.text());
        const lis = [...new DOMParser().parseFromString(html, 'text/html')
          .querySelectorAll('#item-restoration-list-container > li.restoration-item-container')];
        if (lis.length) return lis;
        await sleep(800 * (attempt + 1));
      }
      return [];
    }

    const existing = Object.fromEntries(items().map((li) => [li.dataset.instanceId, li]));
    const found = new Map(); // instanceId -> { node, rank }
    const suspect = new Set();
    const add = (p, lis) => lis.forEach((node, i) => {
      const id = node.dataset.instanceId;
      if (found.has(id)) { suspect.add(p); suspect.add(found.get(id).page); return; }
      found.set(id, { node, page: p, rank: p * 1000 + i });
    });

    try {
      for (let p = 1; p <= totalPages; p++) {
        status.textContent = `Loading page ${p}/${totalPages}…`;
        add(p, await fetchPage(p));
      }
      const want = parseInt(totalCount, 10) || 0;
      for (let pass = 1; pass <= 4 && want && found.size < want && suspect.size; pass++) {
        const pages = [...suspect].sort((a, b) => a - b);
        for (const p of pages) {
          if (found.size >= want) break;
          status.textContent = `Found ${found.size}/${want}. Re-checking page ${p} (pass ${pass})…`;
          add(p, await fetchPage(p));
        }
      }
    } catch (e) {
      status.textContent = 'Loading failed: ' + e.message;
      btn.disabled = false;
      return;
    }

    let order = 0;
    for (const [id, { node }] of [...found].sort((a, b) => a[1].rank - b[1].rank)) {
      const li = existing[id] || document.importNode(node, true);
      li.dataset.rfOrder = order++;
      list.appendChild(li);
    }
    if (pager) (pager.closest('nav') || pager).style.display = 'none';
    loadedAll = true;
    const want = parseInt(totalCount, 10) || 0;
    btn.textContent = want && found.size < want
      ? `Loaded ${found.size}/${want} (Blizzard hid ${want - found.size}; click to retry)`
      : 'All pages loaded';
    btn.disabled = !(want && found.size < want);
    refreshOptions();
    apply();
  }
  $('rf-load').addEventListener('click', loadAll);
  if (loadedAll) $('rf-load').style.display = 'none';

  refreshOptions();
  apply();
})();
