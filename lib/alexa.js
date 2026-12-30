/**
 * Kleiner Client für die inoffizielle Alexa-Web-API.
 *
 * Geräte, Namen und Gruppen laufen über das GraphQL der Alexa-App (/nexus/v1/graphql).
 * Die älteren REST-Pfade unter /api/phoenix/group beantwortet Amazon nicht mehr zuverlässig.
 */
const USER_AGENT = 'AmazonWebView/Amazon Alexa/2.2.651540.0/iOS/18.3.1/iPhone';
const GRAPHQL = '/nexus/v1/graphql';
const AMAZON_HOST = /(^|\.)amazon\.(com|de|ca|es|fr|it|in|nl|se|pl|co\.uk|co\.jp|com\.au|com\.br|com\.mx|com\.tr|com\.be)$/;

const LEGACY = 'legacyAppliance { applianceId applianceTypes friendlyName friendlyDescription manufacturerName modelName entityId }';
const ALL = 'endpoints(endpointsQueryParams: { paginationParams: { disablePagination: true } })';

// Von ausführlich nach sparsam. Kennt Amazon ein Feld nicht mehr, greift die nächste Variante.
const DEVICE_QUERIES = [
  `query CustomerSmartHome { ${ALL} { items { id friendlyName enablement displayCategories { primary { value } } manufacturer { value { text } } dmsIdentifier { deviceType dsn } ${LEGACY} } } }`,
  `query CustomerSmartHome { ${ALL} { items { id friendlyName displayCategories { primary { value } } legacyIdentifiers { dmsIdentifier { deviceType { value { text } } deviceSerialNumber { value { text } } } } ${LEGACY} } } }`,
  `query CustomerSmartHome { ${ALL} { items { id friendlyNameObject { value { text } } ${LEGACY} } } }`,
];
const GROUP_QUERIES = [
  'query listDeviceGroups { listDeviceGroups(listDeviceGroupsInput: {}) { deviceGroups { id friendlyName { value { text } } memberDevices { items { id } } } completeResult paginationInfo { nextToken } } }',
  'query listDeviceGroups { listDeviceGroups(listDeviceGroupsInput: {}) { deviceGroups { id friendlyName { value { text } } memberDevices { items { id } } } } }',
];
const RENAME = 'mutation SetEndpointFriendlyName($input: SetEndpointFriendlyNameInput!) { setEndpointFriendlyName(input: $input) { __typename } }';
const SET_TYPE = 'mutation SetEndpointPrimaryDisplayCategory($input: SetEndpointPrimaryDisplayCategoryInput!) { setEndpointPrimaryDisplayCategory(input: $input) { __typename } }';
const UPDATE_GROUP = 'mutation UpdateDeviceGroup($input: UpdateDeviceGroupInput!) { updateDeviceGroup(updateDeviceGroupInput: $input) { __typename } }';
const CREATE_GROUP = 'mutation CreateDeviceGroup($input: CreateDeviceGroupInput!) { createDeviceGroup(createDeviceGroupInput: $input) { deviceGroup { id } } }';

export class AlexaError extends Error {
  constructor(code, message, detail = '') {
    super(message);
    this.code = code; // unauthorized | throttled | network | rejected | unexpected
    this.detail = detail;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const text = (node) => (typeof node === 'string' ? node : node?.value?.text ?? null);

export async function httpTransport({ url, method, headers, body }) {
  const res = await fetch(url, {
    method, headers, body,
    redirect: 'manual', // Der Cookie darf keiner Weiterleitung auf einen fremden Host folgen.
    signal: AbortSignal.timeout(30000),
  });
  return { status: res.status, headers: res.headers, body: await res.text() };
}

export class AlexaClient {
  /**
   * @param {object} session { cookie, csrf, amazonPage, apiHost? }
   * @param {object} options transport: austauschbar für Tests und Demo; onUnauthorized: erneuert die Sitzung
   */
  constructor(session, { transport = httpTransport, onUnauthorized = null, retryDelays = [10000, 30000] } = {}) {
    this.session = session;
    this.transport = transport;
    this.onUnauthorized = onUnauthorized;
    this.retryDelays = retryDelays;
    this.onWait = null;
    this.echoes = null;
  }

  get host() {
    return this.session.apiHost || `alexa.${this.session.amazonPage}`;
  }

  async raw(method, path, data, host = this.host) {
    const headers = {
      'User-Agent': USER_AGENT,
      Accept: 'application/json; charset=utf-8',
      'Accept-Language': 'de-DE',
      Referer: `https://alexa.${this.session.amazonPage}/spa/index.html`,
      Origin: `https://alexa.${this.session.amazonPage}`,
      Cookie: this.session.cookie,
    };
    if (this.session.csrf) headers.csrf = this.session.csrf;
    if (data !== undefined) headers['Content-Type'] = 'application/json; charset=utf-8';
    try {
      return await this.transport({
        url: `https://${host}${path}`, method, headers,
        body: data === undefined ? undefined : JSON.stringify(data),
      });
    } catch (err) {
      const why = err?.name === 'TimeoutError' ? 'Amazon hat nicht rechtzeitig geantwortet.' : 'Amazon ist nicht erreichbar. Prüfe deine Internetverbindung.';
      throw new AlexaError('network', why, String(err?.cause?.code || err?.message || err));
    }
  }

  /** Einzelne Anfrage, auf JSON und saubere Fehler normalisiert. */
  async once(method, path, data) {
    const res = await this.raw(method, path, data);
    if (res.status === 401 || res.status === 403 || (res.status >= 300 && res.status < 400)) {
      throw new AlexaError('unauthorized', 'Amazon akzeptiert die Anmeldung nicht mehr. Verbinde dich neu.', `HTTP ${res.status}`);
    }
    let json = null;
    try {
      json = res.body ? JSON.parse(res.body) : {};
    } catch { /* unten behandelt */ }
    const errors = Array.isArray(json?.errors) ? json.errors : [];
    const errorText = JSON.stringify(errors);
    if (res.status === 429 || /TOO_MANY_REQUESTS|Throttl|Rate exceeded|Too many requests/i.test(errorText)
      || (!json && /Throttl|Rate exceeded|Too many requests/i.test(res.body))) {
      throw new AlexaError('throttled', 'Amazon bremst: zu viele Anfragen. Versuche es in ein paar Minuten noch einmal.', `HTTP ${res.status}`);
    }
    if (res.status >= 400) {
      throw new AlexaError(res.status === 503 ? 'throttled' : 'rejected', `Amazon hat die Anfrage abgelehnt (HTTP ${res.status}).`, res.body.slice(0, 300));
    }
    if (!json) {
      throw new AlexaError('unauthorized', 'Amazon hat statt Daten eine Webseite geschickt, meist die Login-Seite. Verbinde dich neu.', res.body.slice(0, 120));
    }
    if (errors.length) {
      const first = errors[0];
      const detail = [first?.extensions?.errorCode, first?.message].filter(Boolean).join(': ') || errorText.slice(0, 300);
      throw new AlexaError('rejected', detail, errorText.slice(0, 600));
    }
    return json;
  }

  /** Wartet bei Drosselung und erneuert einmalig die Sitzung. Alle Aufrufe hier dürfen wiederholt werden. */
  async request(method, path, data) {
    let refreshed = false;
    for (let attempt = 0; ; attempt += 1) {
      try {
        return await this.once(method, path, data);
      } catch (err) {
        if (err.code === 'unauthorized' && !refreshed && this.onUnauthorized && await this.onUnauthorized()) {
          refreshed = true;
          attempt -= 1;
        } else if (err.code === 'throttled' && attempt < this.retryDelays.length) {
          const wait = this.retryDelays[attempt];
          this.onWait?.(wait);
          await sleep(wait);
          this.onWait?.(0);
        } else {
          throw err;
        }
      }
    }
  }

  async graphql(query, variables) {
    const json = await this.request('POST', GRAPHQL, variables ? { query, variables } : { query });
    if (!json.data) throw new AlexaError('unexpected', 'Amazon hat unerwartet geantwortet. Vermutlich hat sich die Schnittstelle geändert.');
    return json.data;
  }

  async firstWorking(queries, pick) {
    let last;
    for (const query of queries) {
      try {
        const result = pick(await this.graphql(query));
        if (result) return result;
        last = new AlexaError('unexpected', 'Amazon hat keine Liste geliefert. Vermutlich hat sich die Schnittstelle geändert.');
      } catch (err) {
        if (err.code !== 'rejected' && err.code !== 'unexpected') throw err;
        last = err;
      }
    }
    throw last;
  }

  /** Prüft die Sitzung, findet den passenden API-Host und holt notfalls den CSRF-Token. */
  async connect() {
    if (!this.session.csrf) await this.fetchCsrf();
    try {
      const { websiteApiUrl } = await this.once('GET', '/api/endpoints');
      const host = websiteApiUrl && new URL(websiteApiUrl).hostname;
      // Nur Amazon-Hosts bekommen den Cookie zu sehen.
      if (host && AMAZON_HOST.test(host)) this.session.apiHost = host;
    } catch (err) {
      if (err.code === 'network') throw err;
    }
    const hosts = [...new Set([this.host, `alexa.${this.session.amazonPage}`,
      ...(this.session.amazonPage === 'amazon.de' ? ['eu-api-alexa.amazon.de', 'layla.amazon.de'] : [])])];
    let last;
    for (const host of hosts) {
      this.session.apiHost = host;
      try {
        await this.once('POST', GRAPHQL, { query: GROUP_QUERIES[1] });
        return this.session;
      } catch (err) {
        if (err.code === 'network' && hosts.length === 1) throw err;
        // Eine inhaltliche Ablehnung kommt erst nach erfolgreicher Anmeldung.
        if (err.code === 'rejected' && !/^Amazon hat die Anfrage/.test(err.message)) return this.session;
        last = last?.code === 'unauthorized' ? last : err;
      }
    }
    delete this.session.apiHost;
    throw last;
  }

  async fetchCsrf() {
    for (const path of ['/api/language', '/spa/index.html', '/api/devices-v2/device?cached=false', '/api/strings']) {
      const res = await this.raw('GET', path);
      const set = res.headers?.getSetCookie?.() || [];
      const csrf = set.map((c) => /^csrf=([^;]+)/.exec(c)?.[1]).find(Boolean);
      if (csrf) {
        this.session.csrf = csrf;
        this.session.cookie = `${this.session.cookie.replace(/(^|;\s*)csrf=[^;]*/g, '')}; csrf=${csrf}`.replace(/^;\s*/, '');
        return;
      }
    }
    throw new AlexaError('unauthorized', 'Amazon hat keinen CSRF-Token herausgegeben. Der Cookie ist wahrscheinlich abgelaufen oder unvollständig.');
  }

  async getGroups() {
    return this.firstWorking(GROUP_QUERIES, (data) => {
      const list = data.listDeviceGroups;
      if (!Array.isArray(list?.deviceGroups)) return null;
      const groups = list.deviceGroups.map((g) => ({
        id: g.id,
        name: text(g.friendlyName) || '(ohne Namen)',
        members: (g.memberDevices?.items || []).map((m) => m.id),
      }));
      groups.sort((a, b) => a.name.localeCompare(b.name, 'de'));
      groups.incomplete = list.completeResult === false || Boolean(list.paginationInfo?.nextToken);
      return groups;
    });
  }

  async getDevices() {
    return this.firstWorking(DEVICE_QUERIES, (data) => {
      const items = data.endpoints?.items;
      if (!Array.isArray(items)) return null;
      return items.filter((i) => i?.id).map((i) => {
        const legacy = i.legacyAppliance || {};
        const dms = i.dmsIdentifier || i.legacyIdentifiers?.dmsIdentifier;
        const serial = dms && (text(dms.dsn) || text(dms.deviceSerialNumber));
        const types = [].concat(legacy.applianceTypes || []);
        return {
          id: i.id,
          name: text(i.friendlyName) || text(i.friendlyNameObject) || legacy.friendlyName || '(ohne Namen)',
          category: i.displayCategories?.primary?.value || types[0] || 'OTHER',
          manufacturer: text(i.manufacturer) || legacy.manufacturerName || '',
          model: legacy.modelName || legacy.friendlyDescription || '',
          disabled: Boolean(i.enablement) && i.enablement !== 'ENABLED',
          echo: serial ? { serial, type: text(dms.deviceType) } : null,
        };
      });
    });
  }

  async rename(device, name) {
    if (device.echo) {
      const echo = await this.findEcho(device.echo.serial);
      if (echo) {
        await this.request('PUT', `/api/devices-v2/device/${encodeURIComponent(echo.serialNumber)}`, {
          accountName: name,
          serialNumber: echo.serialNumber,
          deviceAccountId: echo.deviceAccountId,
          deviceType: echo.deviceType,
        });
        return;
      }
    }
    try {
      await this.graphql(RENAME, { input: { endpointId: device.id, friendlyName: name } });
    } catch (err) {
      if (err.code === 'rejected' && /DACS|invalid input|BAD_REQUEST/i.test(err.message)) {
        err.message = `Amazon lehnt den Namen „${name}“ ab. Meist liegt es an Sonderzeichen: Bindestrich, Unterstrich oder Symbole weglassen.`;
      }
      throw err;
    }
  }

  async setType(device, type) {
    await this.graphql(SET_TYPE, { input: { endpointId: device.id, primaryDisplayCategory: type } });
  }

  /** Echo-Geräte haben ihren Namen in der Geräteliste des Kontos, nicht im Smart-Home-Teil. */
  async findEcho(serial) {
    this.echoes ||= (await this.request('GET', '/api/devices-v2/device?cached=true')).devices || [];
    return this.echoes.find((d) => d.serialNumber === serial);
  }

  // Amazon übernimmt pro ADD/REMOVE nur das erste Gerät zuverlässig, deshalb immer einzeln.
  async changeMember(groupId, deviceId, operation) {
    await this.graphql(UPDATE_GROUP, {
      input: { deviceGroupId: groupId, memberDeviceIds: [deviceId], memberDeviceIdsUpdateOperation: operation },
    });
  }

  async createGroup(name, deviceId) {
    const data = await this.graphql(CREATE_GROUP, { input: { friendlyName: name, memberDeviceIds: [deviceId] } });
    const id = data.createDeviceGroup?.deviceGroup?.id;
    if (id) return id;
    const found = (await this.getGroups()).find((g) => g.name === name);
    if (!found) throw new AlexaError('unexpected', `Raum „${name}“ wurde nicht angelegt.`);
    return found.id;
  }
}
