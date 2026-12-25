(() => {
  'use strict';
  const day = 864e5, lifetime = 14 * day, freshness = 6 * 36e5;
  const cacheKey = 'tot.catalog-status.v1';
  const api = 'https://api.github.com/repos/arcaro123/';
  const now = Date.now();
  const seed = {
    nova: { updated: '2026-12-23T07:37:02Z' },
    bees: { updated: '2026-12-18T22:05:41Z' },
    ratlla: { count: 12, bundle: 'assets/index-DpmPM_AN.js', updated: '2026-12-20T12:17:03Z' },
    polirol: { count: 7, updated: '2026-12-21T08:02:21Z' },
    crownbound: { updated: '2026-12-02T11:09:46Z' },
    quest: { updated: '2026-12-20T08:55:51Z' },
    shangri: { updated: '2026-12-25T08:31:56Z' },
  };
  const deployments = {
    bees: ['BattleBees', 'dynamic/pages/pages-build-deployment', 'gh-pages'],
    ratlla: ['ratlla', 'dynamic/pages/pages-build-deployment', 'gh-pages'],
    polirol: ['PoliRol', 'dynamic/pages/pages-build-deployment', 'gh-pages'],
    quest: ['PokemonQuest', '.github/workflows/pages.yml', 'main'],
    shangri: ['Shangri-la-Frontier', '.github/workflows/pages.yml', 'main'],
  };
  const localGames = { nova: 'naus-roguelite', crownbound: 'crownbound' };
  const get = path => document.querySelectorAll(path);
  const cards = [...get('#game-grid .card[data-catalog-id]')];
  let cache;
  try { cache = JSON.parse(localStorage.getItem(cacheKey)) || {}; } catch { cache = {}; }
  if (typeof cache !== 'object' || Array.isArray(cache)) cache = {};
  const dateOK = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) && Date.parse(value) <= now + day;
  const isRecent = value => dateOK(value) && Date.parse(value) <= now && now - Date.parse(value) < lifetime;
  const validCount = n => Number.isInteger(n) && n > 0 && n <= 200;
  const fields = data => ({
    ...(dateOK(data?.updated) ? { updated: data.updated } : {}),
    ...(validCount(data?.count) ? { count: data.count } : {}),
    ...(typeof data?.bundle === 'string' && /^assets\/[\w.-]+\.js$/.test(data.bundle) ? { bundle: data.bundle } : {}),
  });
  const state = Object.fromEntries(cards.map(card => {
    const id = card.dataset.catalogId;
    return [id, { ...seed[id], ...fields(cache?.[id]) }];
  }));
  function render() {
    for (const card of cards) {
      const row = card.querySelector('.badges');
      if (!row) continue;
      const data = state[card.dataset.catalogId];
      const status = isRecent(card.dataset.catalogAdded) ? ['Nou', 'badge-new'] :
        isRecent(data.updated) ? ['Actualitzat', 'badge-upd'] : null;
      row.querySelectorAll('[data-auto-badge]').forEach(node => node.remove());
      for (const pair of [validCount(data.count) ? [data.count + (data.count === 1 ? ' joc' : ' jocs'), 'badge-count'] : null, status]) {
        if (!pair) continue;
        const span = document.createElement('span');
        span.className = 'badge ' + pair[1];
        span.dataset.autoBadge = '';
        span.textContent = pair[0];
        row.insertBefore(span, row.querySelector('.desktop-only-mark'));
      }
    }
  }
  async function obtain(url, kind = 'json') {
    const controller = new AbortController(), limit = setTimeout(() => controller.abort(), 6500);
    try {
      const response = await fetch(url, { signal: controller.signal, credentials: 'omit' });
      if (!response.ok) throw Error('Catalog source unavailable');
      return await response[kind]();
    } finally { clearTimeout(limit); }
  }
  async function latestDeploy([repo, path, branch]) {
    const res = await obtain(api + repo + '/actions/runs?status=success&per_page=20&branch=' + branch);
    const run = res?.workflow_runs?.find(r => r.path === path && r.head_branch === branch && r.conclusion === 'success');
    if (!run || !dateOK(run.updated_at) || !/^[0-9a-f]{40}$/.test(run.head_sha)) throw Error('Missing published version');
    return run;
  }
  const parse = html => new DOMParser().parseFromString(html, 'text/html');
  async function polirolCount() {
    const html = await obtain('/PoliRol/', 'text');
    const slots = [...parse(html).querySelectorAll('[data-game][data-path]')];
    const count = new Set(slots.filter(n => !n.matches('[disabled], [aria-disabled="true"], [hidden]')).map(n => n.dataset.game)).size;
    if (!validCount(count)) throw Error('PoliRol library unavailable');
    return { count };
  }
  function countRatlla(code) {
    // Read the three live shelves, not the legacy launcher; never execute the bundle.
    const board = /"library-grid board-library"[\s\S]{0,800}?for\(const [\w$]+ of ([\w$]+)\)/.exec(code);
    const cards = /"library-grid card-library"[\s\S]{0,500}?for\(const [\w$]+ of ([\w$]+)\)/.exec(code);
    const library = /"library-grid board-library"([\s\S]+?)"Altres jocs i serveis"/.exec(code)?.[1];
    if (!board || !cards || !library) throw Error('RATLLA shelf format changed');
    function list(name, expr) {
      const safe = name.replace(/[$]/g, '\\$');
      return new RegExp('(?:^|[^\\w$])' + safe + '=\\[(' + expr + ')\\]').exec(code)?.[1];
    }
    const ids = list(board[1], '"[a-z0-9_-]+"(?:,"[a-z0-9_-]+")*');
    const faces = list(cards[1], '\\{id:"[a-z0-9_-]+",[^{}]*\\}(?:,\\{id:"[a-z0-9_-]+",[^{}]*\\})*');
    if (!ids || !faces) throw Error('RATLLA manifest format changed');
    const boards = new Set(ids.match(/[a-z0-9_-]+/g));
    const deck = new Set([...faces.matchAll(/\bid:"([a-z0-9_-]+)"/g)].map(m => m[1]));
    const other = new Set([...library.matchAll(/"([\w-]+)_card\.(?:svg|jpg|webp|png)"/g)].map(m => m[1]).filter(x => !boards.has(x) && !deck.has(x)));
    if (!boards.size || !deck.size || !other.size) throw Error('Incomplete RATLLA shelves');
    return boards.size + deck.size + other.size;
  }
  async function ratllaCount() {
    const html = await obtain('/ratlla/', 'text');
    const bundle = parse(html).querySelector('script[type="module"][src^="./assets/index-"]')?.getAttribute('src')?.slice(2);
    if (!bundle || !/^assets\/index-[\w-]+\.js$/.test(bundle)) throw Error('RATLLA bundle unavailable');
    if (bundle === state.ratlla.bundle && validCount(state.ratlla.count)) return { bundle, count: state.ratlla.count };
    const count = countRatlla(await obtain('/ratlla/' + bundle, 'text'));
    if (!validCount(count)) throw Error('Invalid RATLLA count');
    return { count, bundle };
  }
  function save(key, patch) {
    Object.assign(state[key], fields(patch));
    cache[key] = { ...state[key], checked: Date.now() };
    render();
    try { localStorage.setItem(cacheKey, JSON.stringify(cache)); } catch {}
  }
  render();
  Promise.resolve().then(() => {
    const needs = id => Object.hasOwn(state, id) && !(Number.isFinite(cache[id]?.checked) && now - cache[id].checked < freshness && now >= cache[id].checked);
    const collectors = { ratlla: ratllaCount, polirol: polirolCount };
    for (const [id, config] of Object.entries(deployments)) {
      if (!needs(id)) continue;
      const requests = [latestDeploy(config).then(run => ({ updated: run.updated_at }))];
      if (collectors[id]) requests.push(collectors[id]());
      Promise.allSettled(requests).then(results => {
        const patches = results.filter(r => r.status === 'fulfilled').map(r => r.value);
        if (patches.length) save(id, Object.assign({}, ...patches));
      });
    }
    const localIds = Object.keys(localGames).filter(needs);
    if (localIds.length) latestDeploy(['Tot', 'dynamic/pages/pages-build-deployment', 'main']).then(run => {
      for (const id of localIds) obtain(api + 'Tot/commits?per_page=1&sha=' + run.head_sha + '&path=' + localGames[id]).then(commits => {
        const updated = commits?.[0]?.commit?.committer?.date;
        if (dateOK(updated)) save(id, { updated });
      }).catch(() => {});
    }).catch(() => {});
  });
})();
