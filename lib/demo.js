/** Nachgebautes Amazon für Demo und Tests: gleiche Anfragen, erfundene Wohnung. */
const ROOMS = {
  Wohnzimmer: [['Stehlampe', 'LIGHT', 'Signify'], ['Deckenlampe Wohnzimmer', 'LIGHT', 'Signify'], ['LED Streifen TV', 'LIGHT', 'Signify'], ['TV Steckdose', 'SMARTPLUG', 'AVM'], ['Rollo links', 'INTERIOR_BLIND', 'IKEA of Sweden'], ['Rollo rechts', 'INTERIOR_BLIND', 'IKEA of Sweden'], ['Heizung WZ', 'THERMOSTAT', 'eQ-3'], ['Soundbar', 'SPEAKER', 'Sonos'], ['Echo Wohnzimmer', 'ALEXA_VOICE_ENABLED', 'Amazon']],
  Küche: [['Küchenlicht 1', 'LIGHT', 'Signify'], ['Küchenlicht 2', 'LIGHT', 'Signify'], ['Küchenlicht 3', 'LIGHT', 'Signify'], ['Unterschrank Licht', 'LIGHT', 'IKEA of Sweden'], ['Kaffeemaschine', 'SMARTPLUG', 'TP-Link'], ['Dunstabzug', 'FAN', 'Home Assistant'], ['Kühlschrank Tür', 'CONTACT_SENSOR', 'Aqara'], ['Wassermelder Küche', 'CONTACT_SENSOR', 'Aqara'], ['Echo Küche', 'ALEXA_VOICE_ENABLED', 'Amazon']],
  Schlafzimmer: [['Nachttisch links', 'LIGHT', 'Signify'], ['Nachttisch rechts', 'LIGHT', 'Signify'], ['Schlafzimmer Decke', 'LIGHT', 'Home Assistant'], ['Rollladen SZ', 'EXTERIOR_BLIND', 'eQ-3'], ['Heizung SZ', 'THERMOSTAT', 'eQ-3'], ['Luftreiniger', 'AIR_PURIFIER', 'Xiaomi'], ['Fenster SZ', 'CONTACT_SENSOR', 'Aqara']],
  Büro: [['Schreibtischlampe', 'LIGHT', 'IKEA of Sweden'], ['Monitor Licht', 'LIGHT', 'Yeelight'], ['Drucker', 'SMARTPLUG', 'AVM'], ['Büro Decke', 'LIGHT', 'Home Assistant'], ['Büro Temperatur', 'TEMPERATURE_SENSOR', 'Aqara'], ['Heizung Büro', 'THERMOSTAT', 'eQ-3']],
  Bad: [['Spiegellicht', 'LIGHT', 'Home Assistant'], ['Bad Decke', 'LIGHT', 'Home Assistant'], ['Handtuchheizung', 'SMARTPLUG', 'TP-Link'], ['Bad Lüfter', 'FAN', 'Home Assistant'], ['Waschmaschine', 'SMARTPLUG', 'AVM']],
  Flur: [['Flurlicht', 'LIGHT', 'Signify'], ['Haustür', 'SMARTLOCK', 'Nuki'], ['Bewegung Flur', 'MOTION_SENSOR', 'Aqara'], ['Garderobe', 'LIGHT', 'IKEA of Sweden']],
  Balkon: [['Lichterkette', 'SMARTPLUG', 'TP-Link'], ['Markise', 'EXTERIOR_BLIND', 'Home Assistant'], ['Balkontür', 'CONTACT_SENSOR', 'Aqara']],
};
const LOOSE = [['light.kueche_decke_2', 'LIGHT', 'Home Assistant'], ['Extended color light 7', 'LIGHT', 'Signify'], ['Extended color light 8', 'LIGHT', 'Signify'], ['Extended color light 9', 'LIGHT', 'Signify'], ['TRADFRI bulb E27', 'LIGHT', 'IKEA of Sweden'], ['Smart Plug 3', 'SMARTPLUG', 'TP-Link'], ['Smart Plug 4', 'SMARTPLUG', 'TP-Link'], ['FRITZ DECT 200 12', 'SMARTPLUG', 'AVM'], ['switch.nspanel_bad_relay_1', 'SWITCH', 'Home Assistant'], ['switch.nspanel_flur_relay_1', 'SWITCH', 'Home Assistant'], ['switch.nspanel_buero_relay_2', 'SWITCH', 'Home Assistant'], ['Ventilator', 'FAN', 'Xiaomi'], ['Saugroboter', 'VACUUM_CLEANER', 'Roborock'], ['Weihnachtsbaum', 'SMARTPLUG', 'TP-Link'], ['Filmabend', 'SCENE_TRIGGER', 'Signify'], ['Gute Nacht', 'SCENE_TRIGGER', 'Home Assistant'], ['Keller Licht', 'LIGHT', 'eQ-3'], ['Garagentor', 'GARAGE_DOOR', 'Home Assistant'], ['Außenkamera', 'CAMERA', 'Reolink'], ['Türklingel', 'DOORBELL', 'Reolink'], ['Regensensor', 'CONTACT_SENSOR', 'eQ-3'], ['Aquarium', 'SMARTPLUG', 'AVM'], ['Stehlampe', 'LIGHT', 'Home Assistant'], ['Fernseher', 'TV', 'LG Electronics'], ['Wetterstation', 'TEMPERATURE_SENSOR', 'Netatmo'], ['Reserve Lampe', 'LIGHT', 'Signify'], ['Werkbank', 'SMARTPLUG', 'AVM']];

export function createDemoAmazon({ latency = 120 } = {}) {
  let n = 0;
  const endpoints = [];
  const groups = [];
  const add = ([name, category, manufacturer]) => {
    n += 1;
    const id = `amzn1.alexa.endpoint.demo-${String(n).padStart(3, '0')}`;
    endpoints.push({ id, name, category, manufacturer, serial: category === 'ALEXA_VOICE_ENABLED' ? `DEMO${n}` : null });
    return id;
  };
  for (const [room, list] of Object.entries(ROOMS)) {
    groups.push({ id: `amzn1.alexa.endpointGroup.demo-${groups.length + 1}`, name: room, members: list.map(add) });
  }
  LOOSE.forEach(add);
  // Ein Gerät steckt bewusst in zwei Gruppen.
  groups.push({ id: 'amzn1.alexa.endpointGroup.demo-99', name: 'Abendlicht', members: [endpoints[0].id, endpoints[2].id, endpoints[18].id] });

  const reply = (body, status = 200) => ({ status, headers: new Headers(), body: JSON.stringify(body) });
  const reject = (message) => reply({ data: null, errors: [{ message, extensions: { errorCode: 'BAD_REQUEST' } }] });
  const calls = [];
  const state = { endpoints, groups, calls, failNext: [] };

  state.transport = async ({ url, method, headers, body }) => {
    if (latency) await new Promise((r) => setTimeout(r, latency + Math.random() * latency));
    const { pathname } = new URL(url);
    const data = body ? JSON.parse(body) : null;
    calls.push({ url, method, headers, data });
    if (state.failNext.length) {
      const failure = state.failNext.shift();
      if (failure) return failure;
    }
    if (pathname === '/api/endpoints') return reply({ websiteApiUrl: 'https://eu-api-alexa.amazon.de' });
    if (pathname === '/api/devices-v2/device') {
      return reply({ devices: endpoints.filter((e) => e.serial).map((e) => ({ serialNumber: e.serial, deviceType: 'DEMO', deviceAccountId: `acc-${e.serial}`, accountName: e.name })) });
    }
    if (pathname.startsWith('/api/devices-v2/device/') && method === 'PUT') {
      const e = endpoints.find((x) => x.serial === data.serialNumber);
      if (!e || data.deviceAccountId !== `acc-${e.serial}`) return reply({}, 400);
      e.name = data.accountName;
      return reply({});
    }
    if (pathname !== '/nexus/v1/graphql') return reply({}, 404);

    const { query, variables } = data;
    const input = variables?.input;
    if (query.includes('setEndpointPrimaryDisplayCategory')) {
      const e = endpoints.find((x) => x.id === input.endpointId);
      if (!e) return reject('Endpoint not found');
      e.category = input.primaryDisplayCategory;
      return reply({ data: { setEndpointPrimaryDisplayCategory: { __typename: 'Response' } } });
    }
    if (query.includes('setEndpointFriendlyName')) {
      const e = endpoints.find((x) => x.id === input.endpointId);
      if (!e) return reject('Endpoint not found');
      if (/[-_]/.test(input.friendlyName)) return reject('Invalid input. Invalid input from DACS');
      e.name = input.friendlyName;
      return reply({ data: { setEndpointFriendlyName: { __typename: 'Response' } } });
    }
    if (query.includes('updateDeviceGroup')) {
      const g = groups.find((x) => x.id === input.deviceGroupId);
      if (!g || !Array.isArray(input.memberDeviceIds)) return reject('Group not found');
      const [id] = input.memberDeviceIds; // wie bei Amazon: nur das erste zählt
      g.members = g.members.filter((m) => m !== id);
      if (input.memberDeviceIdsUpdateOperation === 'ADD') g.members.push(id);
      return reply({ data: { updateDeviceGroup: { __typename: 'Response' } } });
    }
    if (query.includes('createDeviceGroup')) {
      const id = `amzn1.alexa.endpointGroup.demo-new-${groups.length + 1}`;
      groups.push({ id, name: input.friendlyName, members: [...input.memberDeviceIds] });
      return reply({ data: { createDeviceGroup: { deviceGroup: { id } } } });
    }
    if (query.includes('listDeviceGroups')) {
      return reply({ data: { listDeviceGroups: { completeResult: true, paginationInfo: { nextToken: null }, deviceGroups: groups.map((g) => ({ id: g.id, friendlyName: { value: { text: g.name } }, memberDevices: { items: g.members.map((id) => ({ id })) } })) } } });
    }
    if (query.includes('endpoints')) {
      return reply({ data: { endpoints: { items: endpoints.map((e) => ({ id: e.id, friendlyName: e.name, enablement: 'ENABLED', displayCategories: { primary: { value: e.category } }, manufacturer: { value: { text: e.manufacturer } }, dmsIdentifier: e.serial ? { deviceType: 'DEMO', dsn: e.serial } : null, legacyAppliance: { friendlyName: e.name, manufacturerName: e.manufacturer, applianceTypes: [e.category] } })) } } });
    }
    return reject('Unknown operation');
  };
  return state;
}
