import fs from 'node:fs';
import path from 'node:path';

/** Hält die Amazon-Sitzung und legt sie nur für den eigenen Benutzer lesbar auf der Platte ab. */
export class SessionStore {
  constructor(dir) {
    this.dir = dir;
    this.file = path.join(dir, 'session.json');
    this.data = null;
    try {
      this.data = JSON.parse(fs.readFileSync(this.file, 'utf8'));
    } catch { /* noch keine Sitzung gespeichert */ }
  }

  save(data) {
    this.data = data;
    fs.mkdirSync(this.dir, { recursive: true, mode: 0o700 });
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data), { mode: 0o600 });
    fs.renameSync(tmp, this.file);
  }

  clear() {
    this.data = null;
    fs.rmSync(this.file, { force: true });
  }
}

/**
 * Nimmt an, was Leute tatsächlich einfügen: einen Cookie-Header, den JSON-Export einer
 * Cookie-Erweiterung oder das Ergebnis-JSON von alexa-cookie2.
 */
export function parseCookieInput(input, csrfInput = '') {
  const text = String(input || '').trim();
  if (!text) throw new Error('Das Cookie-Feld ist leer.');
  let cookie = text;
  let csrf = String(csrfInput || '').trim();
  let registration = null;

  if (/^[[{]/.test(text)) {
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error('Das sieht nach JSON aus, ist aber unvollständig. Kopiere den Export noch einmal komplett.');
    }
    const list = Array.isArray(json) ? json : json.cookies;
    if (Array.isArray(list)) {
      cookie = list.filter((c) => c?.name && c.value != null).map((c) => `${c.name}=${c.value}`).join('; ');
    } else if (json.localCookie || json.cookie) {
      cookie = json.localCookie || json.cookie;
      csrf ||= json.csrf || '';
      if (json.refreshToken && json.loginCookie) registration = json;
    } else {
      throw new Error('In diesem JSON stehen keine Cookies.');
    }
  }

  cookie = cookie.replace(/^cookie:\s*/i, '').replace(/[\r\n]+/g, ' ').trim().replace(/;\s*$/, '');
  // Zeichen, die in einem HTTP-Header nicht stehen dürfen, deuten auf eine kaputte Kopie hin.
  if (!/^[\x20-\x7e]+$/.test(cookie) || !/[^=;\s]+=[^;]+/.test(cookie)) {
    throw new Error('Das ist kein gültiger Cookie. Erwartet wird „name=wert; name2=wert2“.');
  }
  if (!/(^|;\s*)(at-|sess-at-|x-)[a-z-]+=/i.test(cookie)) {
    throw new Error('Im Cookie fehlt der Anmelde-Teil (at-acbde bei amazon.de). Melde dich erst bei Amazon an und kopiere dann den ganzen Cookie-Header.');
  }
  csrf ||= /(?:^|;\s*)csrf=([^;]+)/.exec(cookie)?.[1] || '';
  if (csrf && !/^[\x21-\x7e]+$/.test(csrf)) throw new Error('Der CSRF-Token enthält ungültige Zeichen.');
  return { cookie, csrf, registration };
}
