import { EventEmitter } from 'node:events';
import { CHANGEABLE_TYPES, canChangeType } from '../public/model.js';
import { TextError, errorText, localize, text } from '../public/i18n.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Prüft die Wunschliste aus dem Browser gegen den aktuellen Stand bei Alexa. */
export function validateChanges(input, devices, groups) {
  if (!Array.isArray(input) || !input.length) throw new TextError('e.nothingToSave');
  if (input.length > 1000) throw new TextError('e.tooMany');
  const byId = new Map(devices.map((d) => [d.id, d]));
  const groupIds = new Set(groups.map((g) => g.id));
  const clean = (value, what) => {
    const s = String(value).replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim();
    if (!s) throw new TextError(`e.${what}Empty`);
    if (s.length > 100) throw new TextError(`e.${what}Long`, { text: s.slice(0, 20) });
    return s;
  };
  const seen = new Set();
  return input.map((c) => {
    const device = byId.get(c?.id);
    if (!device) throw new TextError('e.deviceGone');
    if (seen.has(c.id)) throw new TextError('e.duplicate', { name: device.name });
    seen.add(c.id);
    const change = { device, name: null, type: null, addTo: null, createRoom: null, removeFrom: [] };
    if (c.name != null) change.name = clean(c.name, 'name');
    if (c.type != null) {
      if (!CHANGEABLE_TYPES.includes(c.type) || !canChangeType(device)) throw new TextError('e.badType', { name: device.name });
      change.type = c.type;
    }
    if (c.createRoom != null) change.createRoom = clean(c.createRoom, 'room');
    else if (c.addTo != null) change.addTo = c.addTo;
    change.removeFrom = [...new Set(Array.isArray(c.removeFrom) ? c.removeFrom : [])];
    for (const id of [change.addTo, ...change.removeFrom].filter(Boolean)) {
      if (!groupIds.has(id)) throw new TextError('e.roomGone');
    }
    if (change.name == null && !change.type && !change.addTo && !change.createRoom && !change.removeFrom.length) {
      throw new TextError('e.nothingFor', { name: device.name });
    }
    return change;
  });
}

/** Der Zwischenstand in einer Sprache, so wie ihn der Browser bekommt. */
export function localizeState(state, lang) {
  return {
    ...state,
    note: localize(lang, state.note),
    items: Object.fromEntries(Object.entries(state.items).map(([id, item]) => [id, { ...item, message: localize(lang, item.message) }])),
  };
}

/** Arbeitet Änderungen nacheinander ab und meldet jeden Zwischenstand. */
export class SaveJob extends EventEmitter {
  constructor(client, changes, groups, { delayMs, verifyDelays = [1500, 5000] }) {
    super();
    Object.assign(this, { client, changes, delayMs, verifyDelays });
    this.createdRooms = new Map(groups.map((g) => [g.name.toLowerCase(), g.id]));
    this.cancelled = false;
    this.first = true;
    this.state = {
      id: Date.now().toString(36),
      running: true,
      phase: 'saving',
      total: changes.length,
      done: 0,
      current: null,
      note: '',
      items: Object.fromEntries(changes.map((c) => [c.device.id, { status: 'waiting', message: '' }])),
    };
  }

  update(patch = {}) {
    Object.assign(this.state, patch);
    this.emit('update', this.state);
  }

  set(change, status, message = '') {
    this.state.items[change.device.id] = { status, message };
  }

  cancel() {
    this.cancelled = true;
    this.update({ note: text('job.cancelling') });
  }

  async paced(action) {
    if (!this.first) await sleep(this.delayMs);
    this.first = false;
    return action();
  }

  async apply(change) {
    const { client } = this;
    const { device } = change;
    const problems = [];
    let succeeded = 0;
    const step = async (label, action) => {
      try {
        const result = await this.paced(action);
        succeeded += 1;
        return result ?? true;
      } catch (err) {
        if (err.code === 'unauthorized' || err.code === 'throttled') {
          err.partly = succeeded > 0;
          throw err;
        }
        problems.push([problems.length ? ' ' : '', label, ': ', errorText(err)]);
        return null;
      }
    };

    if (change.name != null) await step(text('step.name'), () => client.rename(device, change.name));
    if (change.type) await step(text('step.type'), () => client.setType(device, change.type));
    // Erst in den neuen Raum, dann aus dem alten: Scheitert der erste Schritt, bleibt alles, wie es war.
    let arrived = true;
    let target = change.addTo;
    if (change.createRoom) {
      const key = change.createRoom.toLowerCase();
      target = this.createdRooms.get(key);
      if (!target) {
        arrived = await step(text('step.newRoom', { name: change.createRoom }), () => client.createGroup(change.createRoom, device.id));
        if (arrived) this.createdRooms.set(key, arrived);
        change.roomId = arrived;
        target = null;
      }
    }
    if (target) {
      arrived = await step(text('step.room'), () => client.changeMember(target, device.id, 'ADD'));
      change.roomId = target;
    }
    if (arrived) {
      for (const id of change.removeFrom) await step(text('step.oldRoom'), () => client.changeMember(id, device.id, 'REMOVE'));
    }
    if (problems.length) this.set(change, succeeded ? 'partial' : 'failed', problems);
    else this.set(change, 'ok');
  }

  async run() {
    this.client.onWait = (ms) => this.update({ note: ms ? text('job.throttleWait', { n: Math.round(ms / 1000) }) : '' });
    let stop = '';
    this.problem = '';
    try {
      for (const change of this.changes) {
        if (this.cancelled && !stop) stop = text('job.skipCancel');
        if (stop) {
          this.set(change, 'skipped', stop);
          continue;
        }
        this.set(change, 'running');
        this.update({ current: change.device.name });
        try {
          await this.apply(change);
        } catch (err) {
          this.set(change, err.partly ? 'partial' : 'failed', errorText(err));
          if (err.code === 'unauthorized') stop = text('job.skipAuth');
          else if (err.code === 'throttled') stop = text('job.skipThrottle');
        }
        this.update({ done: this.state.done + 1 });
      }
      await this.verify();
    } catch (err) {
      this.problem = text('job.unexpected', { msg: errorText(err) });
    } finally {
      this.client.onWait = null;
      const note = stop || this.problem;
      this.update({ running: false, phase: 'finished', current: null, note });
      this.emit('end', this.state);
    }
  }

  /** Liest den Stand neu ein, denn Amazon meldet manchmal Erfolg, ohne etwas zu ändern. */
  async verify() {
    let open = this.changes.filter((c) => this.state.items[c.device.id].status === 'ok');
    if (!open.length) return;
    this.update({ phase: 'checking', current: null });
    try {
      for (const wait of this.verifyDelays) {
        await sleep(wait);
        const [devices, groups] = [await this.client.getDevices(), await this.client.getGroups()];
        const now = new Map(devices.map((d) => [d.id, d]));
        const isIn = (gid, did) => groups.find((g) => g.id === gid)?.members.includes(did);
        open = open.filter((c) => (c.name != null && now.get(c.device.id)?.name !== c.name)
          || (c.type && now.get(c.device.id)?.category !== c.type)
          || (c.roomId && !isIn(c.roomId, c.device.id))
          || c.removeFrom.some((gid) => isIn(gid, c.device.id)));
        if (!open.length) return;
      }
      for (const c of open) this.set(c, 'unconfirmed', text('job.unconfirmed'));
    } catch (err) {
      this.problem = text('job.verifyFailed', { msg: errorText(err) });
    }
  }
}
