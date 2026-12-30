/** Reine Logik ohne Browser- oder Node-Bezug, damit Oberfläche, Server und Tests dasselbe rechnen. */
import { LANGS, MESSAGES, t, typeLabel } from './i18n.js';

export { typeLabel };
/** Ein Wort in allen Sprachen, damit eine CSV aus der einen Sprache auch in der anderen gelesen wird. */
const anyLang = (key) => LANGS.map((lang) => MESSAGES[lang][key]);
const collator = new Intl.Collator('de', { numeric: true, sensitivity: 'base' });
export const compare = (a, b) => collator.compare(a, b);
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Diese Typen lässt Amazon zu (AssignableDisplayCategory). Sensoren, Heizungen, Rollos usw. gehören nicht dazu. */
export const CHANGEABLE_TYPES = [
  'LIGHT', 'SMARTPLUG', 'SWITCH', 'FAN', 'HEATER', 'AIR_CONDITIONER', 'TV', 'SPEAKER', 'COMPUTER',
  'COFFEE_MAKER', 'CHARGER', 'FIREPLACE', 'FOUNTAIN', 'CHRISTMAS_TREE',
];
export const canChangeType = (device) => !device.isEcho && !device.echo && [...CHANGEABLE_TYPES, 'OTHER'].includes(device.category);

/** Gruppen-Mitgliedschaften je Gerät: Map(deviceId → [Gruppe]). */
export function roomsByDevice(groups) {
  const map = new Map();
  for (const g of groups) for (const id of g.members) map.set(id, [...(map.get(id) || []), g]);
  return map;
}

/**
 * edit: { name?, type?, room?, leave? }
 *   room:  'id:<gruppe>' | 'new:<name>' | 'none'
 *   leave: 'all' | 'none' | <gruppe>  – welche bisherige Gruppe das Gerät verlässt
 * Ohne Angabe verlässt ein Gerät seinen einzigen Raum; steckt es in mehreren, bleibt es dort.
 */
export function defaultLeave(current) {
  return current.length === 1 ? 'all' : 'none';
}

/** Macht aus einer Bearbeitung die nötigen Schritte, oder null, wenn sich nichts ändert. */
export function planChange(device, edit, current) {
  if (!edit) return null;
  const change = { id: device.id };
  const name = edit.name?.replace(/\s+/g, ' ').trim();
  if (name && name !== device.name) change.name = name;
  if (edit.type && edit.type !== device.category) change.type = edit.type;
  if (edit.room === 'none') {
    if (current.length) change.removeFrom = current.map((g) => g.id);
  } else if (edit.room) {
    const target = edit.room.startsWith('id:') ? edit.room.slice(3) : null;
    if (!target) change.createRoom = edit.room.slice(4);
    else if (!current.some((g) => g.id === target)) change.addTo = target;
    const leave = edit.leave ?? defaultLeave(current);
    const out = current.filter((g) => g.id !== target && (leave === 'all' || leave === g.id)).map((g) => g.id);
    if (out.length) change.removeFrom = out;
  }
  return Object.keys(change).length > 1 ? change : null;
}

/** Amazon lehnt Namen mit Binde- und Unterstrichen ab. Liefert einen sprechbaren Vorschlag oder null. */
export function speakableSuggestion(name) {
  if (!/[-_–—/\\|#*<>[\]{}]/.test(name)) return null;
  return name.replace(/[-_–—/\\|#*<>[\]{}]+/g, ' ').replace(/\s+/g, ' ').trim() || null;
}

// --- CSV --------------------------------------------------------------------

// Excel führt Zellen, die so beginnen, als Formel aus.
const guard = (s) => (/^[=+\-@\t\r]/.test(s) ? `'${s}` : s);
const unguard = (s) => (/^'[=+\-@\t\r]/.test(s) ? s.slice(1) : s);
const cell = (value) => {
  const s = guard(String(value ?? ''));
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function devicesToCsv(devices, groups, edits = new Map(), lang = 'de') {
  const label = (d) => typeLabel(d, lang);
  const rooms = roomsByDevice(groups);
  const nameOf = (id) => groups.find((g) => g.id === id)?.name || '';
  const lines = devices.map((d) => {
    const current = rooms.get(d.id) || [];
    const edit = edits.get(d.id) || {};
    let room = current.length === 1 ? current[0].name : '';
    if (edit.room === 'none') room = t(lang, 'csv.noRoom');
    else if (edit.room) room = edit.room.startsWith('id:') ? nameOf(edit.room.slice(3)) : edit.room.slice(4);
    const leave = { all: t(lang, 'csv.all'), none: t(lang, 'csv.none') }[edit.leave] || (edit.leave ? nameOf(edit.leave) : '');
    return [d.id, d.name, edit.name ?? d.name, label(d), canChangeType(d) ? label(edit.type ? { category: edit.type } : d) : '', d.manufacturer, current.map((g) => g.name).join(' | '), room, leave];
  });
  return `\ufeff${[t(lang, 'csv.columns'), ...lines].map((row) => row.map(cell).join(';')).join('\r\n')}\r\n`;
}

export function parseCsv(input) {
  const text = input.replace(/^\ufeff/, '').replace(/^sep=(.)\r?\n/i, '');
  const firstLine = text.split(/\r?\n/, 1)[0];
  const delimiter = [';', '\t', ','].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows = [];
  let row = [];
  let value = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { value += '"'; i += 1; } else if (ch === '"') quoted = false;
      else value += ch;
    } else if (ch === '"' && value === '') quoted = true;
    else if (ch === delimiter) { row.push(value); value = ''; } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(value); rows.push(row); row = []; value = '';
    } else value += ch;
  }
  if (value || row.length) { row.push(value); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

/** Überträgt eine CSV auf die Geräteliste. Schickt nichts an Alexa, liefert nur Bearbeitungen. */
export function importCsv(text, devices, groups, lang = 'de') {
  const say = (key, params) => t(lang, key, params);
  // Spaltennamen beider Sprachen, damit eine deutsche CSV auch in der englischen Oberfläche passt.
  const col = (i) => anyLang('csv.columns').map((names) => names[i]);
  const [head = [], ...rows] = parseCsv(text);
  const column = (...names) => head.findIndex((h) => names.flat().some((n) => same(h, n)));
  const at = {
    id: column(col(0)), old: column(col(1), 'Name'), name: column(col(2)),
    type: column(col(4)), room: column(col(7), 'Neue Gruppe', 'New group'), leave: column(col(8)),
  };
  if (at.id < 0 && at.old < 0) throw new Error(say('csv.missingId'));
  if (at.name < 0 && at.room < 0 && at.type < 0) throw new Error(say('csv.missingChange'));

  const rooms = roomsByDevice(groups);
  const byId = new Map(devices.map((d) => [d.id, d]));
  const edits = new Map();
  const problems = [];
  const newRooms = new Map();
  const seen = new Set();
  const findRoom = (name) => groups.find((g) => g.name === name) || groups.find((g) => same(g.name, name));

  rows.forEach((r, index) => {
    const line = index + 2;
    const get = (i) => (i < 0 ? '' : unguard((r[i] ?? '').trim()));
    const old = get(at.old);
    let device = byId.get(get(at.id));
    if (!device && old) {
      const hits = devices.filter((d) => same(d.name, old));
      if (hits.length > 1) { problems.push(say('csv.ambiguous', { line, name: old })); return; }
      [device] = hits;
    }
    if (!device) { problems.push(say('csv.notFound', { line, name: old || get(at.id) })); return; }
    if (seen.has(device.id)) { problems.push(say('csv.duplicate', { line, name: device.name })); return; }
    seen.add(device.id);

    const current = rooms.get(device.id) || [];
    const edit = {};
    const name = get(at.name);
    if (name.length > 100) problems.push(say('csv.tooLong', { line }));
    else if (name && name !== device.name) edit.name = name;

    const type = get(at.type);
    const isType = (category) => LANGS.some((l) => same(typeLabel({ ...device, category }, l), type));
    if (type && !isType(device.category)) {
      const option = CHANGEABLE_TYPES.find((c) => isType(c));
      if (option && canChangeType(device)) edit.type = option;
      else problems.push(say('csv.badType', { line, name: device.name, type }));
    }

    const room = get(at.room);
    if (anyLang('csv.noRoom').some((w) => same(room, w))) edit.room = 'none';
    else if (room) {
      const group = findRoom(room);
      if (group) edit.room = `id:${group.id}`;
      else {
        const key = room.toLowerCase();
        if (!newRooms.has(key)) newRooms.set(key, room);
        edit.room = `new:${newRooms.get(key)}`;
      }
      const leave = get(at.leave);
      if (anyLang('csv.all').some((w) => same(leave, w))) edit.leave = 'all';
      else if (anyLang('csv.none').some((w) => same(leave, w))) edit.leave = 'none';
      else if (leave) {
        const from = current.find((g) => same(g.name, leave));
        if (from) edit.leave = from.id;
        else problems.push(say('csv.notInRoom', { line, name: device.name, room: leave }));
      }
    }
    const change = planChange(device, edit, current);
    if (!change) return;
    if (!change.addTo && !change.createRoom && !change.removeFrom) { delete edit.room; delete edit.leave; }
    edits.set(device.id, edit);
  });
  return { edits, problems, newRooms: [...newRooms.values()], rows: rows.length };
}
