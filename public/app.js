import {
  CHANGEABLE_TYPES, canChangeType, compare, defaultLeave, devicesToCsv, importCsv, planChange, roomsByDevice, speakableSuggestion,
} from './model.js';
import { pickLang, t as translate, typeLabel as labelIn } from './i18n.js';

const $ = (id) => document.getElementById(id);
const STORE = 'rufname-entwurf';
const LANG_STORE = 'rufname-sprache';

// --- Sprache ------------------------------------------------------------------
/** Erst die im Umschalter gewählte Sprache, sonst die des Browsers. */
let lang = (() => {
  try { return localStorage.getItem(LANG_STORE); } catch { return null; }
})() || pickLang(...(navigator.languages || []), navigator.language);
const t = (key, params) => translate(lang, key, params);
const typeLabel = (d) => labelIn(d, lang);

/** Füllt die festen Texte der Seite. Platzhalter wie {link} nehmen das Element mit data-slot="link" auf. */
function applyStaticTexts() {
  document.documentElement.lang = lang;
  document.title = t('ui.title');
  for (const node of document.querySelectorAll('[data-i18n]')) {
    node.slots ||= Object.fromEntries([...node.querySelectorAll('[data-slot]')].map((s) => [s.dataset.slot, s]));
    const parts = t(node.dataset.i18n).split(/\{(\w+)\}/);
    node.replaceChildren(...parts.map((part, i) => (i % 2 ? node.slots[part] || '' : part)));
  }
  for (const node of document.querySelectorAll('[data-i18n-placeholder]')) node.placeholder = t(node.dataset.i18nPlaceholder);
  for (const node of document.querySelectorAll('[data-i18n-aria]')) node.setAttribute('aria-label', t(node.dataset.i18nAria));
}
const state = {
  status: { state: 'connecting' }, devices: [], groups: [], rooms: new Map(),
  edits: new Map(), results: {}, selected: new Set(), newRooms: new Set(),
  sort: { key: 'name', dir: 1 }, job: null, loaded: false, loading: false,
};
const rowRefs = new Map();

// --- Hilfen -----------------------------------------------------------------
function el(tag, { dataset = {}, ...props } = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  Object.assign(node.dataset, dataset);
  node.append(...children.filter((c) => c != null));
  return node;
}
const currentRooms = (id) => state.rooms.get(id) || [];
const planFor = (d) => planChange(d, state.edits.get(d.id), currentRooms(d.id));
const allPlans = () => state.devices.map(planFor).filter(Boolean);
const saving = () => Boolean(state.job?.running);

async function api(path, body) {
  const headers = { 'X-Rufname-Lang': lang };
  const options = body === undefined ? { headers } : { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
  let res;
  try {
    res = await fetch(`/api${path}`, options);
  } catch {
    throw new Error(t('net.down'));
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error || t('net.status', { status: res.status })), { code: json.code });
  return json;
}

function notify(text, { error = false, list = [] } = {}) {
  $('notice').hidden = !text;
  $('notice').classList.toggle('error', error);
  $('notice-text').replaceChildren(text || '', ...(list.length ? [el('ul', {}, ...list.map((t) => el('li', {}, t)))] : []));
}

function storeDraft() {
  try {
    if (state.edits.size) localStorage.setItem(STORE, JSON.stringify([...state.edits]));
    else localStorage.removeItem(STORE);
  } catch { /* ohne Speicher geht nur der Entwurf beim Neuladen verloren */ }
}
function loadDraft() {
  try {
    const known = new Set(state.devices.map((d) => d.id));
    const groupIds = new Set(state.groups.map((g) => g.id));
    for (const [id, edit] of JSON.parse(localStorage.getItem(STORE) || '[]')) {
      if (!known.has(id)) continue;
      if (edit.room?.startsWith('id:') && !groupIds.has(edit.room.slice(3))) delete edit.room;
      if (edit.room?.startsWith('new:')) state.newRooms.add(edit.room.slice(4));
      state.edits.set(id, edit);
    }
  } catch { /* kein brauchbarer Entwurf */ }
}

// --- Verbindung ---------------------------------------------------------------
function renderConnection() {
  const s = state.status;
  const connected = s.state === 'connected';
  const texts = {
    connecting: t('conn.connecting'),
    login: t('conn.login'),
    disconnected: t('conn.disconnected'),
    connected: s.demo ? t('conn.demo') : t('conn.connected', { page: s.amazonPage }),
  };
  $('connection').textContent = state.loading ? t('conn.loading') : texts[s.state];
  for (const id of ['reload', 'export', 'import']) { $(id).hidden = !connected; $(id).disabled = saving() || state.loading || !state.loaded; }
  $('reload').disabled = saving() || state.loading;
  $('logout').hidden = !connected || s.demo;
  $('logout').disabled = saving();
  $('setup').hidden = connected || s.state === 'connecting';
  $('work').hidden = !connected || !state.loaded;
  $('login-wait').hidden = s.state !== 'login';
  $('login-start').hidden = s.state === 'login';
  if (s.loginUrl) $('login-link').href = s.loginUrl;
  $('cookie-page').href = `https://alexa.${s.amazonPage || 'amazon.de'}/`;
  $('cookie-page').textContent = `alexa.${s.amazonPage || 'amazon.de'}`;
  renderRing();
}

function renderRing() {
  const ring = $('ring');
  const light = ring.querySelector('.ring-light');
  let mode = { connecting: 'busy', login: 'busy', disconnected: 'error', connected: 'connected' }[state.status.state];
  light.style.strokeDasharray = '';
  if (state.loading) mode = 'busy';
  if (mode === 'connected') {
    if (saving()) {
      mode = 'saving';
      light.style.strokeDasharray = `${(state.job.done / state.job.total) * 100} 100`;
    } else if (allPlans().length) mode = 'changed';
  }
  ring.dataset.state = mode;
}

async function refreshStatus() {
  const before = state.status.state;
  state.status = await api('/status');
  if (state.status.job?.running && !state.job) followJob(state.status.job);
  renderConnection();
  if (state.status.state === 'connected' && !state.loaded && !state.loading) await loadDevices();
  if (state.status.state === 'disconnected' && before !== 'disconnected' && state.status.message) notify(state.status.message, { error: true });
}
async function poll() {
  try {
    if (['connecting', 'login'].includes(state.status.state)) await refreshStatus();
  } catch (err) { notify(err.message, { error: true }); }
  setTimeout(poll, 1500);
}

async function loadDevices() {
  state.loading = true;
  renderConnection();
  try {
    const { devices, groups, incomplete } = await api('/devices');
    const first = !state.loaded;
    state.devices = devices;
    state.groups = groups;
    state.rooms = roomsByDevice(groups);
    state.loaded = true;
    if (first) loadDraft();
    // Ein gerade angelegter Raum ist jetzt ein normaler Raum.
    for (const [id, edit] of state.edits) {
      const name = edit.room?.startsWith('new:') && edit.room.slice(4).toLowerCase();
      const group = name && groups.find((g) => g.name.toLowerCase() === name);
      if (group) edit.room = `id:${group.id}`;
      if (edit.room?.startsWith('id:') && !groups.some((g) => `id:${g.id}` === edit.room)) { delete edit.room; delete edit.leave; }
      if (!devices.some((d) => d.id === id)) state.edits.delete(id);
    }
    state.newRooms = new Set([...state.edits.values()].filter((e) => e.room?.startsWith('new:')).map((e) => e.room.slice(4)));
    if (incomplete) notify(t('devices.incomplete'));
    renderAll();
  } catch (err) {
    if (err.code === 'unauthorized') state.status = { ...state.status, state: 'disconnected' };
    notify(err.message, { error: true });
  } finally {
    state.loading = false;
    renderConnection();
  }
}

// --- Tabelle ------------------------------------------------------------------
function fillSelect(select, options, value = select.value) {
  select.replaceChildren(...options.map(([v, label]) => el('option', { value: v, textContent: label })));
  select.value = options.some(([v]) => v === value) ? value : options[0][0];
}
const typeChoices = () => CHANGEABLE_TYPES.map((t) => [t, typeLabel({ category: t })]).sort((a, b) => compare(a[1], b[1]));
const roomOptions = () => [
  ...state.groups.map((g) => [`id:${g.id}`, g.name]),
  ...[...state.newRooms].sort(compare).map((n) => [`new:${n}`, t('room.newSuffix', { name: n })]),
];

function renderFilters() {
  const types = [...new Set(state.devices.map(typeLabel))].sort(compare);
  fillSelect($('filter-type'), [['', t('filter.allTypes')], ...types.map((label) => [label, label])]);
  fillSelect($('filter-room'), [['', t('filter.allRooms')], ['none', t('filter.noRoom')], ...state.groups.map((g) => [g.id, g.name])]);
  fillSelect($('bulk-type'), [['', t('bulk.chooseType')], ...typeChoices()], '');
  fillSelect($('bulk-room'), [['', t('bulk.chooseRoom')], ...roomOptions(), ['+', t('room.new')], ['none', t('room.removeAll')]], '');
}

const hasProblem = (id) => ['failed', 'partial', 'skipped', 'unconfirmed'].includes(state.results[id]?.status);

function visibleDevices() {
  const words = $('search').value.toLowerCase().split(/\s+/).filter(Boolean);
  const type = $('filter-type').value;
  const room = $('filter-room').value;
  const only = $('filter-state').value;
  const roomText = (d) => currentRooms(d.id).map((g) => g.name).join(', ');
  const key = { name: (d) => d.name, type: (d) => `${typeLabel(d)} ${d.manufacturer}`, room: (d) => roomText(d) || '\uffff' }[state.sort.key];
  return state.devices.filter((d) => {
    const hay = [d.name, state.edits.get(d.id)?.name, typeLabel(d), d.manufacturer, roomText(d)].join(' ').toLowerCase();
    return words.every((w) => hay.includes(w))
      && (!type || typeLabel(d) === type)
      && (!room || (room === 'none' ? !currentRooms(d.id).length : currentRooms(d.id).some((g) => g.id === room)))
      && (!only || (only === 'changed' ? planFor(d) : hasProblem(d.id)));
  }).sort((a, b) => state.sort.dir * compare(key(a), key(b)) || compare(a.name, b.name));
}

function setEdit(id, patch) {
  const edit = { ...state.edits.get(id), ...patch };
  for (const k of Object.keys(edit)) if (edit[k] === undefined) delete edit[k];
  const device = state.devices.find((d) => d.id === id);
  if (edit.name === device.name) delete edit.name;
  if (edit.type === device.category) delete edit.type;
  if (!edit.room) delete edit.leave;
  if (Object.keys(edit).length) state.edits.set(id, edit);
  else state.edits.delete(id);
  delete state.results[id];
  storeDraft();
}

function buildRow(d) {
  const refs = {};
  refs.check = el('input', { type: 'checkbox', ariaLabel: t('row.select', { name: d.name }) });
  refs.check.addEventListener('change', () => {
    state.selected[refs.check.checked ? 'add' : 'delete'](d.id);
    renderBulk();
  });
  refs.name = el('input', { type: 'text', maxLength: 100, autocomplete: 'off', spellcheck: false, ariaLabel: t('row.newName', { name: d.name }) });
  refs.name.addEventListener('input', () => {
    setEdit(d.id, { name: refs.name.value.trim() ? refs.name.value : undefined });
    updateRow(d);
    renderNameHints();
    renderSavebar();
  });
  refs.name.addEventListener('blur', () => { if (!refs.name.value.trim()) updateRow(d, true); });
  refs.name.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { setEdit(d.id, { name: undefined }); updateRow(d, true); renderNameHints(); renderSavebar(); }
    const step = { Enter: e.shiftKey ? -1 : 1, ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step || e.isComposing) return;
    e.preventDefault();
    const inputs = [...document.querySelectorAll('.td-new input')];
    const next = inputs[inputs.indexOf(refs.name) + step];
    next?.focus();
    next?.select();
  });
  if (canChangeType(d)) {
    refs.type = el('select', { ariaLabel: t('row.type', { name: d.name }) });
    const choices = typeChoices();
    if (!CHANGEABLE_TYPES.includes(d.category)) choices.unshift([d.category, typeLabel(d)]);
    fillSelect(refs.type, choices, d.category);
    refs.type.addEventListener('change', () => { setEdit(d.id, { type: refs.type.value }); updateRow(d); renderSavebar(); });
  }
  refs.tip = el('div', { className: 'tip', hidden: true });
  refs.room = el('select', { ariaLabel: t('row.newRoom', { name: d.name }) });
  refs.room.addEventListener('change', async () => {
    const value = await resolveRoom(refs.room.value);
    if (value !== null) setEdit(d.id, { room: value || undefined, leave: undefined });
    updateRow(d);
    renderSavebar();
  });
  refs.leaveSelect = el('select', { ariaLabel: t('row.leaveAria', { name: d.name }) });
  refs.leaveSelect.addEventListener('change', () => { setEdit(d.id, { leave: refs.leaveSelect.value }); updateRow(d); renderSavebar(); });
  refs.leave = el('label', { className: 'leave', hidden: true }, t('row.leave'), refs.leaveSelect);
  refs.status = el('div', { className: 'status' });

  const rooms = currentRooms(d.id).map((g) => g.name).join(', ');
  refs.row = el('tr', {},
    el('td', { className: 'td-check' }, el('div', { className: 'line' }, refs.check)),
    el('td', { className: 'td-old' }, el('div', { className: 'stack' }, d.name)),
    el('td', { className: 'td-new' }, refs.name, refs.tip),
    el('td', { className: 'td-type' }, refs.type || null, el('div', { className: 'stack' }, refs.type ? null : typeLabel(d), el('small', {}, d.manufacturer || ''))),
    el('td', { className: 'td-room' }, el('div', { className: 'stack', dataset: { label: t('th.room') } }, rooms || el('small', {}, t('row.noRoom')))),
    el('td', { className: 'td-newroom' }, refs.room, refs.leave),
    el('td', { className: 'td-status' }, refs.status));
  return refs;
}

const STATUS = {
  waiting: 'idle', running: 'idle', ok: 'ok', failed: 'failed', partial: 'failed', skipped: 'warn', unconfirmed: 'warn',
};

function updateRow(d, forceName = false) {
  const refs = rowRefs.get(d.id);
  if (!refs) return;
  const edit = state.edits.get(d.id) || {};
  const current = currentRooms(d.id);
  const plan = planFor(d);
  const result = state.results[d.id];
  const locked = saving();

  refs.check.checked = state.selected.has(d.id);
  if (forceName || document.activeElement !== refs.name) refs.name.value = edit.name ?? d.name;
  refs.name.classList.toggle('edited', Boolean(plan?.name));
  refs.name.disabled = locked;
  if (refs.type) {
    refs.type.value = edit.type || d.category;
    refs.type.classList.toggle('edited', Boolean(plan?.type));
    refs.type.disabled = locked;
  }

  fillSelect(refs.room, [['', t('room.unchanged')], ...roomOptions(), ['+', t('room.new')], ...(current.length ? [['none', t(current.length > 1 ? 'room.removeAll' : 'room.remove')]] : [])], edit.room || '');
  refs.room.classList.toggle('edited', Boolean(plan && (plan.addTo || plan.createRoom || plan.removeFrom)));
  refs.room.disabled = locked;

  const others = current.filter((g) => `id:${g.id}` !== edit.room);
  refs.leave.hidden = !edit.room || edit.room === 'none' || !others.length;
  if (!refs.leave.hidden) {
    const single = others.length === 1;
    const options = [...(single ? [] : [['all', t('leave.all')]]), ...others.map((g) => [single ? 'all' : g.id, g.name]), ['none', t('leave.none')]];
    let value = edit.leave ?? defaultLeave(current);
    if (single && value === others[0].id) value = 'all';
    fillSelect(refs.leaveSelect, options, value);
    refs.leaveSelect.disabled = locked;
  }

  const [cls, label] = result ? [STATUS[result.status], t(`status.${result.status}`)]
    : plan ? ['warn', t('status.changed')] : ['idle', d.disabled ? t('status.disabled') : ''];
  refs.status.className = `status ${cls}`;
  refs.status.replaceChildren(label, ...(result?.message ? [el('small', {}, result.message)] : []));
  refs.row.className = ['failed', 'partial'].includes(result?.status) ? 'failed' : result?.status === 'running' ? 'running' : plan ? 'changed' : '';
}

/** Hinweise hängen von allen Namen ab (Doppelte), deshalb getrennt von updateRow. */
function renderNameHints() {
  const finals = new Map();
  for (const d of state.devices) {
    const key = (planFor(d)?.name || d.name).toLowerCase();
    finals.set(key, (finals.get(key) || 0) + 1);
  }
  for (const d of state.devices) {
    const refs = rowRefs.get(d.id);
    if (!refs) continue;
    const name = planFor(d)?.name;
    const suggestion = name && speakableSuggestion(name);
    refs.tip.hidden = true;
    if (suggestion) {
      const take = el('button', { type: 'button', textContent: t('hint.take', { name: suggestion }) });
      take.addEventListener('click', () => { setEdit(d.id, { name: suggestion }); updateRow(d, true); renderNameHints(); renderSavebar(); });
      refs.tip.replaceChildren(t('hint.special'), take);
      refs.tip.hidden = false;
    } else if (finals.get((name || d.name).toLowerCase()) > 1) {
      refs.tip.replaceChildren(t('hint.duplicate'));
      refs.tip.hidden = false;
    }
  }
}

function renderTable() {
  const list = visibleDevices();
  rowRefs.clear();
  for (const d of list) rowRefs.set(d.id, buildRow(d));
  $('rows').replaceChildren(...[...rowRefs.values()].map((r) => r.row));
  for (const d of list) updateRow(d);
  renderNameHints();
  $('count').textContent = list.length === state.devices.length ? t('count.all', { n: list.length }) : t('count.some', { n: list.length, total: state.devices.length });
  $('empty').hidden = list.length > 0;
  $('empty').textContent = t(state.devices.length ? 'empty.filter' : 'empty.none');
  for (const th of document.querySelectorAll('th[data-sort]')) {
    if (th.dataset.sort === state.sort.key) th.setAttribute('aria-sort', state.sort.dir > 0 ? 'ascending' : 'descending');
    else th.removeAttribute('aria-sort');
  }
  renderBulk();
}

function renderAll() {
  renderFilters();
  renderTable();
  renderSavebar();
}

// --- Auswahl und Massenbearbeitung ----------------------------------------------
/** Nur sichtbare Auswahl wird bearbeitet, damit nichts Verstecktes mitgeht. */
const selectedVisible = () => state.devices.filter((d) => state.selected.has(d.id) && rowRefs.has(d.id));

function renderBulk() {
  const chosen = selectedVisible().length;
  $('bulk').hidden = !chosen || saving();
  $('bulk-count').textContent = t('bulk.selected', { n: chosen });
  $('check-all').checked = chosen > 0 && chosen === rowRefs.size;
  $('check-all').indeterminate = chosen > 0 && chosen < rowRefs.size;
}
function afterBulk() {
  renderFilters();
  for (const d of state.devices) updateRow(d, true);
  renderNameHints();
  renderSavebar();
}
const effectiveName = (d) => state.edits.get(d.id)?.name ?? d.name;

/** Fragt bei „Neuer Raum …“ nach dem Namen. null = abgebrochen. */
function resolveRoom(value) {
  if (value !== '+') return Promise.resolve(value);
  const dialog = $('room-dialog');
  $('room-name').value = '';
  dialog.returnValue = 'no';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      const name = $('room-name').value.replace(/\s+/g, ' ').trim();
      if (dialog.returnValue !== 'yes' || !name) return resolve(null);
      const group = state.groups.find((g) => g.name.toLowerCase() === name.toLowerCase());
      if (group) return resolve(`id:${group.id}`);
      const known = [...state.newRooms].find((n) => n.toLowerCase() === name.toLowerCase()) || name;
      state.newRooms.add(known);
      renderFilters();
      for (const d of state.devices) updateRow(d);
      return resolve(`new:${known}`);
    }, { once: true });
  });
}

// --- Speichern --------------------------------------------------------------------
function renderSavebar() {
  const bar = $('savebar');
  const plans = allPlans();
  const job = state.job;
  const busy = saving();
  const finished = job && !busy && !job.dismissed;
  bar.hidden = !busy && !plans.length && !finished;
  bar.classList.toggle('saving', busy);
  bar.classList.toggle('done', !busy && !plans.length);
  $('save').hidden = busy || !plans.length;
  $('discard').hidden = busy || !plans.length;
  $('cancel').hidden = !busy || job.phase !== 'saving';
  $('progress').hidden = !busy;
  if (busy) {
    $('progress').max = job.total;
    $('progress').value = job.done;
    $('save-title').textContent = t('save.progress', { done: job.done, total: job.total });
    $('save-sub').textContent = job.note || (job.phase === 'checking' ? t('save.checking') : job.current ? t('save.current', { name: job.current }) : '');
  } else if (finished) {
    const counts = Object.values(job.items).reduce((acc, i) => ({ ...acc, [i.status]: (acc[i.status] || 0) + 1 }), {});
    const good = (counts.ok || 0) + (counts.unconfirmed || 0);
    const bad = job.total - good;
    $('save-title').textContent = t('save.done', { good, total: job.total });
    $('save-sub').textContent = [bad ? t('save.open', { n: bad }) : '', job.note].filter(Boolean).join('. ');
  } else {
    const names = plans.filter((p) => p.name).length;
    const types = plans.filter((p) => p.type).length;
    const rooms = plans.filter((p) => p.addTo || p.createRoom || p.removeFrom).length;
    $('save-title').textContent = t('save.changed', { n: plans.length });
    $('save-sub').textContent = [names && t('save.names', { n: names }), types && t('save.types', { n: types }), rooms && t('save.rooms', { n: rooms })].filter(Boolean).join(', ');
  }
  renderRing();
}

async function save() {
  const plans = allPlans();
  if (!plans.length) return;
  const requests = plans.reduce((n, p) => n + (p.name ? 1 : 0) + (p.type ? 1 : 0) + (p.addTo || p.createRoom ? 1 : 0) + (p.removeFrom?.length || 0), 0);
  const seconds = Math.ceil((requests * ((state.status.delayMs || 900) + 500)) / 1000) + 5;
  const names = plans.filter((p) => p.name);
  const moves = plans.filter((p) => p.addTo || p.createRoom || p.removeFrom);
  const types = plans.filter((p) => p.type);
  const fresh = [...new Set(plans.map((p) => p.createRoom).filter(Boolean))];
  const risky = names.filter((p) => speakableSuggestion(p.name));
  const items = [
    names.length && t('confirm.names', { n: names.length }),
    types.length && t('confirm.types', { n: types.length }),
    moves.length && t('confirm.moves', { n: moves.length }),
    fresh.length && t('confirm.fresh', { list: fresh.join(', ') }),
    risky.length && t('confirm.risky', { n: risky.length }),
  ].filter(Boolean);
  $('confirm-body').replaceChildren(
    el('ul', {}, ...items.map((t) => el('li', {}, t))),
    el('p', { className: 'hint' }, [
      seconds < 90 ? t('confirm.seconds', { n: seconds }) : t('confirm.minutes', { n: Math.round(seconds / 60) }),
      names.length ? t('confirm.routines') : '',
    ].filter(Boolean).join(' ')));
  const dialog = $('confirm');
  dialog.returnValue = 'no';
  dialog.showModal();
  await new Promise((resolve) => { dialog.addEventListener('close', resolve, { once: true }); });
  if (dialog.returnValue !== 'yes') return;
  notify('');
  $('save').disabled = true;
  try {
    followJob(await api('/jobs', { changes: plans }));
  } catch (err) {
    if (err.code === 'unauthorized') state.status = { ...state.status, state: 'disconnected' };
    notify(err.message, { error: true });
    renderConnection();
  } finally {
    $('save').disabled = false;
  }
}

function followJob(initial) {
  const show = (job) => {
    const started = !state.job || state.job.id !== job.id;
    const before = started ? {} : state.job.items;
    state.job = job;
    state.results = { ...job.items };
    if (started) { renderTable(); renderConnection(); } else {
      for (const d of state.devices) {
        if (job.items[d.id] && JSON.stringify(before[d.id]) !== JSON.stringify(job.items[d.id])) updateRow(d);
      }
    }
    renderSavebar();
  };
  show(initial);
  const events = new EventSource(`/api/jobs/events?lang=${lang}`);
  events.onmessage = async (e) => {
    const job = JSON.parse(e.data);
    if (job.running) { show(job); return; }
    events.close();
    state.job = job;
    state.results = { ...job.items };
    // Erledigtes ist kein Entwurf mehr; Fehlgeschlagenes bleibt zum Nachbessern stehen.
    for (const [id, item] of Object.entries(job.items)) if (['ok', 'unconfirmed'].includes(item.status)) state.edits.delete(id);
    state.selected.clear();
    storeDraft();
    await loadDevices();
    renderAll();
  };
}

// --- CSV --------------------------------------------------------------------------
function exportCsv() {
  const blob = new Blob([devicesToCsv(state.devices, state.groups, state.edits, lang)], { type: 'text/csv;charset=utf-8' });
  const link = el('a', { href: URL.createObjectURL(blob), download: `${t('csv.file')}-${new Date().toISOString().slice(0, 10)}.csv` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
async function importFile(file) {
  const bytes = await file.arrayBuffer();
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    text = new TextDecoder('windows-1252').decode(bytes); // so speichert Excel „CSV (Trennzeichen-getrennt)“
  }
  try {
    if (text.startsWith('PK')) throw new Error(t('import.excel'));
    const { edits, problems, newRooms, rows } = importCsv(text, state.devices, state.groups, lang);
    for (const n of newRooms) state.newRooms.add(n);
    for (const [id, edit] of edits) { state.edits.set(id, edit); delete state.results[id]; }
    if (state.job) state.job.dismissed = true;
    storeDraft();
    $('filter-state').value = edits.size ? 'changed' : '';
    renderAll();
    notify(edits.size
      ? t('import.done', { changes: t('import.changes', { n: edits.size }), rows: t('import.rows', { n: rows }) })
      : t('import.nothing'), { list: problems });
  } catch (err) {
    notify(err.message, { error: true });
  }
}

// --- Ereignisse -------------------------------------------------------------------
const guarded = (fn) => async (...args) => { try { await fn(...args); } catch (err) { notify(err.message, { error: true }); } };

$('login-start').addEventListener('click', async () => {
  // Tab sofort öffnen, sonst hält der Browser ihn für ein Popup.
  const tab = window.open('', '_blank');
  try {
    notify('');
    state.status = await api('/login/start', {});
    renderConnection();
    if (tab) { tab.opener = null; tab.location = state.status.loginUrl; }
  } catch (err) {
    tab?.close();
    notify(err.message, { error: true });
  }
});
$('login-cancel').addEventListener('click', guarded(async () => { state.status = await api('/login/cancel', {}); renderConnection(); }));
$('cookie-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = e.submitter;
  button.disabled = true;
  notify('');
  try {
    state.status = await api('/login/cookie', { cookie: $('cookie').value, csrf: $('csrf').value });
    $('cookie').value = '';
    $('csrf').value = '';
    await refreshStatus();
  } catch (err) {
    notify(err.message, { error: true });
  } finally {
    button.disabled = false;
  }
});
$('logout').addEventListener('click', guarded(async () => {
  state.status = await api('/logout', {});
  Object.assign(state, { devices: [], groups: [], loaded: false, job: null, results: {} });
  state.edits.clear();
  state.selected.clear();
  storeDraft();
  renderSavebar();
  renderConnection();
}));
$('reload').addEventListener('click', () => {
  if (state.job) state.job.dismissed = true;
  state.results = {};
  notify('');
  loadDevices();
});
$('export').addEventListener('click', exportCsv);
$('import').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', () => { const [file] = $('file').files; if (file) importFile(file); $('file').value = ''; });
$('notice-close').addEventListener('click', () => notify(''));
for (const id of ['search', 'filter-type', 'filter-room', 'filter-state']) $(id).addEventListener('input', renderTable);
for (const th of document.querySelectorAll('th[data-sort]')) {
  th.firstElementChild.addEventListener('click', () => {
    state.sort = { key: th.dataset.sort, dir: state.sort.key === th.dataset.sort ? -state.sort.dir : 1 };
    renderTable();
  });
}
$('check-all').addEventListener('change', () => {
  for (const id of rowRefs.keys()) state.selected[$('check-all').checked ? 'add' : 'delete'](id);
  for (const d of state.devices) updateRow(d);
  renderBulk();
});
$('bulk').addEventListener('submit', (e) => e.preventDefault());
$('bulk-room').addEventListener('change', async () => {
  const room = await resolveRoom($('bulk-room').value);
  if (room) for (const d of selectedVisible()) setEdit(d.id, { room, leave: undefined });
  afterBulk();
});
$('bulk-type').addEventListener('change', () => {
  const type = $('bulk-type').value;
  const chosen = selectedVisible();
  const fitting = chosen.filter(canChangeType);
  if (type) for (const d of fitting) setEdit(d.id, { type });
  notify(type && fitting.length < chosen.length ? t('bulk.skipped', { n: chosen.length - fitting.length }) : '');
  afterBulk();
});
$('bulk-apply').addEventListener('click', () => {
  const find = $('bulk-find').value;
  if (!find) { $('bulk-find').focus(); return; }
  const pattern = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  let hits = 0;
  for (const d of selectedVisible()) {
    const before = effectiveName(d);
    const after = before.replace(pattern, () => $('bulk-replace').value).replace(/\s+/g, ' ').trim();
    if (after && after !== before) { setEdit(d.id, { name: after.slice(0, 100) }); hits += 1; }
  }
  notify(hits ? '' : t('bulk.noHit', { find }));
  afterBulk();
});
$('bulk-prefix-apply').addEventListener('click', () => {
  const prefix = $('bulk-prefix').value.trim();
  if (!prefix) { $('bulk-prefix').focus(); return; }
  for (const d of selectedVisible()) setEdit(d.id, { name: `${prefix} ${effectiveName(d)}`.slice(0, 100) });
  afterBulk();
});
$('bulk-reset').addEventListener('click', () => {
  for (const d of selectedVisible()) { state.edits.delete(d.id); delete state.results[d.id]; }
  storeDraft();
  afterBulk();
});
$('discard').addEventListener('click', () => {
  state.edits.clear();
  state.results = {};
  state.newRooms.clear();
  if (state.job) state.job.dismissed = true;
  storeDraft();
  renderAll();
});
$('save').addEventListener('click', save);
$('cancel').addEventListener('click', guarded(() => api('/jobs/cancel', {})));
$('room-no').addEventListener('click', () => $('room-dialog').close('no'));
$('lang').addEventListener('click', async () => {
  lang = lang === 'de' ? 'en' : 'de';
  try { localStorage.setItem(LANG_STORE, lang); } catch { /* gilt dann nur bis zum Neuladen */ }
  applyStaticTexts();
  notify('');
  if (state.loaded) renderAll();
  // Meldungen des Servers in der neuen Sprache holen.
  await guarded(refreshStatus)();
  if (state.job && !state.job.running) {
    const job = (await api('/status').catch(() => ({}))).job;
    if (job) { state.job = { ...job, dismissed: state.job.dismissed }; state.results = { ...job.items }; renderAll(); }
  }
});

applyStaticTexts();
guarded(refreshStatus)().finally(poll);
