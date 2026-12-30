import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AlexaClient } from '../lib/alexa.js';
import { createDemoAmazon } from '../lib/demo.js';
import { SaveJob, localizeState, validateChanges } from '../lib/jobs.js';
import { parseCookieInput } from '../lib/session.js';
import { createApp } from '../server.js';
import { devicesToCsv, importCsv, planChange, roomsByDevice, speakableSuggestion } from '../public/model.js';
import { MESSAGES, localize, pickLang, t } from '../public/i18n.js';

async function setup(options = {}, lang = 'de') {
  const amazon = createDemoAmazon({ latency: 0 });
  const client = new AlexaClient({ cookie: 'c=1', csrf: 'x', amazonPage: 'amazon.de' }, { transport: amazon.transport, retryDelays: [1, 1], ...options });
  await client.connect();
  const devices = await client.getDevices();
  const groups = await client.getGroups();
  const find = (name) => devices.find((d) => d.name === name);
  const room = (name) => groups.find((g) => g.name === name);
  const save = async (changes) => {
    const job = new SaveJob(client, validateChanges(changes, devices, groups), groups, { delayMs: 0, verifyDelays: [0, 0] });
    await job.run();
    return localizeState(job.state, lang);
  };
  return { amazon, client, devices, groups, find, room, save };
}

test('verbindet sich mit dem EU-Host, den Amazon nennt', async () => {
  const { client, amazon, devices } = await setup();
  assert.equal(client.host, 'eu-api-alexa.amazon.de');
  assert.equal(amazon.calls.at(-1).headers.csrf, 'x');
  assert.equal(devices.length, 70);
});

test('schickt den Cookie nie an einen fremden Host', async () => {
  const hosts = [];
  const amazon = createDemoAmazon({ latency: 0 });
  const client = new AlexaClient({ cookie: 'c', csrf: 'x', amazonPage: 'amazon.de' }, {
    transport: async (req) => {
      hosts.push(new URL(req.url).hostname);
      if (req.url.endsWith('/api/endpoints')) return { status: 200, headers: new Headers(), body: '{"websiteApiUrl":"https://amazon.de.evil.example"}' };
      return amazon.transport(req);
    },
  });
  await client.connect();
  assert.ok(hosts.every((h) => h.endsWith('.amazon.de')), hosts.join());
});

test('benennt um und verschiebt: erst hinein, dann heraus', async () => {
  const { amazon, save, find, room } = await setup();
  const d = find('Kaffeemaschine');
  const state = await save([{ id: d.id, name: 'Espresso', addTo: room('Büro').id, removeFrom: [room('Küche').id] }]);
  assert.equal(state.items[d.id].status, 'ok');
  assert.equal(amazon.endpoints.find((e) => e.id === d.id).name, 'Espresso');
  const inRooms = amazon.groups.filter((g) => g.members.includes(d.id)).map((g) => g.name);
  assert.deepEqual(inRooms, ['Büro']);
  const ops = amazon.calls.map((c) => c.data?.variables?.input?.memberDeviceIdsUpdateOperation).filter(Boolean);
  assert.deepEqual(ops, ['ADD', 'REMOVE']);
});

test('legt einen neuen Raum nur einmal an', async () => {
  const { amazon, save, find } = await setup();
  const ids = ['Smart Plug 3', 'Smart Plug 4'].map((n) => find(n).id);
  await save(ids.map((id) => ({ id, createRoom: 'Keller' })));
  const keller = amazon.groups.filter((g) => g.name === 'Keller');
  assert.equal(keller.length, 1);
  assert.deepEqual(keller[0].members, ids);
});

test('Echo-Namen laufen über die Geräteliste des Kontos', async () => {
  const { amazon, save, find } = await setup();
  const d = find('Echo Küche');
  const state = await save([{ id: d.id, name: 'Echo Herd' }]);
  assert.equal(state.items[d.id].status, 'ok');
  assert.ok(amazon.calls.some((c) => c.method === 'PUT'));
});

test('abgelehnter Name: klare Meldung, Raum klappt trotzdem, Rest läuft weiter', async () => {
  const { save, find, room } = await setup();
  const [a, b] = [find('Smart Plug 3'), find('Smart Plug 4')];
  const state = await save([{ id: a.id, name: 'Plug-3', addTo: room('Büro').id }, { id: b.id, name: 'Pumpe' }]);
  assert.equal(state.items[a.id].status, 'partial');
  assert.match(state.items[a.id].message, /Sonderzeichen/);
  assert.equal(state.items[b.id].status, 'ok');
  assert.equal(state.done, 2);
});

test('scheitert der neue Raum, bleibt das Gerät im alten', async () => {
  const { amazon, save, find, room } = await setup();
  const d = find('Kaffeemaschine');
  amazon.failNext = [{ status: 400, headers: new Headers(), body: '{}' }];
  const state = await save([{ id: d.id, addTo: room('Büro').id, removeFrom: [room('Küche').id] }]);
  assert.equal(state.items[d.id].status, 'failed');
  assert.ok(amazon.groups.find((g) => g.name === 'Küche').members.includes(d.id));
});

test('wartet bei Drosselung und macht dann weiter', async () => {
  const { amazon, save, find } = await setup();
  amazon.failNext = [{ status: 429, headers: new Headers(), body: 'Rate exceeded' }];
  const d = find('Aquarium');
  assert.equal((await save([{ id: d.id, name: 'Fische' }])).items[d.id].status, 'ok');
});

test('abgelaufene Anmeldung: erneuern, sonst sauber stoppen', async () => {
  let renewed = 0;
  const ok = await setup({ onUnauthorized: async () => { renewed += 1; return true; } });
  const expired = { status: 401, headers: new Headers(), body: '' };
  ok.amazon.failNext = [expired];
  const d = ok.find('Aquarium');
  assert.equal((await ok.save([{ id: d.id, name: 'Fische' }])).items[d.id].status, 'ok');
  assert.equal(renewed, 1);

  const bad = await setup();
  bad.amazon.failNext = [expired];
  const [a, b] = [bad.find('Aquarium'), bad.find('Werkbank')];
  const state = await bad.save([{ id: a.id, name: 'Fische' }, { id: b.id, name: 'Hobel' }]);
  assert.equal(state.items[a.id].status, 'failed');
  assert.equal(state.items[b.id].status, 'skipped');
});

test('falscher Erfolg von Amazon fällt bei der Kontrolle auf', async () => {
  const { amazon, save, find } = await setup();
  amazon.failNext = [{ status: 200, headers: new Headers(), body: '{"data":{"setEndpointFriendlyName":{}}}' }];
  const d = find('Aquarium');
  assert.equal((await save([{ id: d.id, name: 'Fische' }])).items[d.id].status, 'unconfirmed');
});

test('ändert den Typ und lehnt unpassende Typen ab', async () => {
  const { amazon, save, find } = await setup();
  const d = find('Aquarium');
  assert.equal((await save([{ id: d.id, type: 'LIGHT' }])).items[d.id].status, 'ok');
  assert.equal(amazon.endpoints.find((e) => e.id === d.id).category, 'LIGHT');
  const sent = amazon.calls.find((c) => c.data?.query?.includes('setEndpointPrimaryDisplayCategory'));
  assert.deepEqual(sent.data.variables, { input: { endpointId: d.id, primaryDisplayCategory: 'LIGHT' } });
  await assert.rejects(save([{ id: find('Haustür').id, type: 'LIGHT' }]), /lässt sich nicht/);
  await assert.rejects(save([{ id: d.id, type: 'CAMERA' }]), /lässt sich nicht/);
});

test('planChange: ein Raum wird verlassen, bei mehreren bleibt das Gerät', () => {
  const d = { id: 'd', name: 'Lampe' };
  const [a, b] = [{ id: 'a' }, { id: 'b' }];
  assert.deepEqual(planChange(d, { room: 'id:b' }, [a]), { id: 'd', addTo: 'b', removeFrom: ['a'] });
  assert.deepEqual(planChange(d, { room: 'id:c' }, [a, b]), { id: 'd', addTo: 'c' });
  assert.deepEqual(planChange(d, { room: 'id:b', leave: 'all' }, [a, b]), { id: 'd', removeFrom: ['a'] });
  assert.equal(planChange(d, { name: ' Lampe ', room: 'id:a' }, [a]), null);
  assert.equal(speakableSuggestion('switch.nspanel_bad_1'), 'switch.nspanel bad 1');
});

test('CSV: Export ist unverändert importierbar, Änderungen und Fehler kommen an', async () => {
  const { devices, groups, find } = await setup();
  const csv = devicesToCsv(devices, groups);
  assert.equal(importCsv(csv, devices, groups).edits.size, 0);

  const edited = csv
    .replace(/;Kaffeemaschine;Steckdose;Steckdose;TP-Link;Küche;Küche;/, ';"Mokka; ""gut""";Steckdose;Licht;TP-Link;Küche;Hobbyraum;')
    .concat('weg;Gibt es nicht;X;;;;;\r\n');
  const { edits, problems, newRooms } = importCsv(edited, devices, groups);
  assert.deepEqual(edits.get(find('Kaffeemaschine').id), { name: 'Mokka; "gut"', type: 'LIGHT', room: 'new:Hobbyraum' });
  assert.deepEqual(newRooms, ['Hobbyraum']);
  assert.equal(problems.length, 1);

  const comma = importCsv('Name,Neuer Raum\nStehlampe,Bad\nAquarium,(kein Raum)\nWerkbank,Bad', devices, groups);
  assert.equal(comma.edits.size, 1);
  assert.match(comma.problems[0], /mehrfach/);
});

test('CSV entschärft Formeln und liest sie unverändert zurück', () => {
  const devices = [{ id: '1', name: '=1+1', category: 'LIGHT', manufacturer: '' }];
  const csv = devicesToCsv(devices, []);
  assert.match(csv, /;'=1\+1;/);
  assert.equal(importCsv(csv, devices, []).edits.size, 0);
  assert.equal(roomsByDevice([]).size, 0);
});

test('Cookie-Eingabe: Header, Export-JSON und verständliche Fehler', () => {
  assert.equal(parseCookieInput('Cookie: at-acbde=a; csrf=12;').csrf, '12');
  assert.equal(parseCookieInput('[{"name":"at-acbde","value":"a"},{"name":"x","value":"b"}]').cookie, 'at-acbde=a; x=b');
  assert.throws(() => parseCookieInput('session-id=1'), /Anmelde-Teil/);
  assert.throws(() => parseCookieInput('hallo'), /kein gültiger/);
});

test('Server: Demo-Ablauf über HTTP, fremde Seiten werden abgewiesen', async (tt) => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rufname-'));
  const root = path.resolve(import.meta.dirname ?? '.', '..');
  const { app, restore } = createApp({ demo: true, root, dataDir, allowedHosts: [], password: '', amazonPage: 'amazon.de', delayMs: 0, loopback: true });
  await restore();
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => { server.once('listening', r); });
  tt.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

  const { devices } = await (await fetch(`${base}/api/devices`)).json();
  const changes = [{ id: devices[0].id, name: 'Leselampe' }];
  assert.equal((await post('/api/jobs', { changes }, { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await fetch(`${base}/api/jobs`, { method: 'POST', body: '{}' })).status, 403);
  assert.equal((await post('/api/jobs', { changes: [{ id: 'x', name: 'y' }] })).status, 400);
  assert.equal((await post('/api/jobs', { changes })).status, 202);
  const events = (await (await fetch(`${base}/api/jobs/events`)).text()).trim().split('\n\n');
  const last = JSON.parse(events.at(-1).slice(6));
  assert.equal(last.running, false);
  assert.equal(last.items[devices[0].id].status, 'ok');

  // Fehler kommen in der Sprache des Browsers an.
  const en = await post('/api/jobs', { changes: [{ id: devices[1].id, name: ' ' }] }, { 'X-Rufname-Lang': 'en' });
  assert.equal((await en.json()).error, 'The new name can’t be empty.');
  const de = await post('/api/jobs', { changes: [{ id: devices[1].id, name: ' ' }] }, { 'Accept-Language': 'de-DE,de;q=0.9' });
  assert.equal((await de.json()).error, 'Der neue Name darf nicht leer sein.');
});

test('Texte: beide Sprachen vollständig, jeder Schlüssel der Seite vorhanden', () => {
  const keys = (lang) => Object.keys(MESSAGES[lang]).sort();
  assert.deepEqual(keys('en'), keys('de'));
  assert.deepEqual(Object.keys(MESSAGES.en.types).sort(), Object.keys(MESSAGES.de.types).sort());
  const root = path.resolve(import.meta.dirname ?? '.', '..');
  const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
  for (const [, key] of html.matchAll(/data-i18n(?:-placeholder|-aria)?="([^"]+)"/g)) assert.ok(key in MESSAGES.de, key);
  const code = ['server.js', 'lib/alexa.js', 'lib/jobs.js', 'lib/session.js', 'lib/login.js', 'public/app.js', 'public/model.js']
    .map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
  for (const [, key] of code.matchAll(/['`]((?:e|srv|con|job|step|csv|cookie|login|conn|btn|filter|count|bulk|row|room|leave|status|hint|save|confirm|import|net|devices|ui)\.[a-zA-Z]+)['`]/g)) {
    assert.ok(key in MESSAGES.de, key);
  }
  assert.equal(t('en', 'save.changed', { n: 1 }), '1 device changed');
  assert.equal(t('de', 'save.changed', { n: 3 }), '3 Geräte geändert');
  assert.equal(pickLang('fr-FR,de;q=0.8'), 'de');
  assert.equal(pickLang('en_US.UTF-8'), 'en');
  assert.equal(pickLang('ja'), 'en');
});

test('Englisch: Meldungen beim Speichern und CSV in beide Richtungen', async () => {
  const { devices, groups, find, save } = await setup({}, 'en');
  const d = find('Smart Plug 3');
  const state = await save([{ id: d.id, name: 'Plug-3' }]);
  assert.equal(state.items[d.id].message, 'Name: Amazon rejects the name “Plug-3”. It’s usually special characters: leave out hyphens, underscores and symbols.');

  const csvEn = devicesToCsv(devices, groups, new Map(), 'en');
  assert.match(csvEn, /^\ufeffID;Current name;New name;Type;New type;Manufacturer;Current room;New room;Leaves/);
  assert.equal(importCsv(csvEn, devices, groups, 'de').edits.size, 0);
  const edited = csvEn.replace(/;Smart Plug 3;Smart Plug 3;Plug;Plug;TP-Link;;;/, ';Smart Plug 3;Pump;Plug;Light;TP-Link;;(no room);all');
  assert.deepEqual(importCsv(edited, devices, groups, 'de').edits.get(d.id), { name: 'Pump', type: 'LIGHT' });
  const german = importCsv('Name;Neuer Typ\nAquarium;Licht\nHaustür;Licht', devices, groups, 'en');
  assert.deepEqual(german.edits.get(find('Aquarium').id), { type: 'LIGHT' });
  assert.equal(german.problems[0], 'Row 3: “Haustür” can’t become type “Licht”.');
  assert.equal(localize('en', [{ key: 'step.type' }, ': ', 'raw']), 'Type: raw');
});
