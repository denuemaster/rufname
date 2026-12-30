import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { config } from './lib/config.js';
import { SessionStore, parseCookieInput } from './lib/session.js';
import { AlexaClient } from './lib/alexa.js';
import { ProxyLogin, refreshRegistration } from './lib/login.js';
import { SaveJob, localizeState, validateChanges } from './lib/jobs.js';
import { createDemoAmazon } from './lib/demo.js';
import { devicesToCsv } from './public/model.js';
import { TextError, errorText, localize, pickLang, t } from './public/i18n.js';

const REFRESH_AFTER = 4 * 24 * 60 * 60 * 1000;

export function createApp(cfg = config) {
  const app = express();
  const lang = cfg.lang || 'de';
  /** Sprache des Browsers: vom Umschalter in Rufname, sonst aus den Browser-Einstellungen. */
  const langOf = (req) => pickLang(req.get('x-rufname-lang'), req.query.lang, req.get('accept-language'));
  const store = new SessionStore(cfg.dataDir);
  const login = new ProxyLogin(cfg);
  const demo = cfg.demo ? createDemoAmazon({ lang }) : null;
  let client = null;
  let job = null;
  let connection = { state: 'disconnected', message: '' }; // disconnected | login | connecting | connected

  // --- Sitzung -------------------------------------------------------------
  const fromRegistration = (reg) => ({
    cookie: reg.localCookie,
    csrf: reg.csrf || '',
    amazonPage: reg.amazonPage || cfg.amazonPage,
    registration: reg,
    refreshedAt: Date.now(),
  });

  /** Eine volle Platte darf die laufende Verbindung nicht kappen. */
  function remember(session) {
    try {
      store.save(session);
    } catch (err) {
      console.error(t(lang, 'con.saveFailed', { code: err.code }));
    }
  }

  async function renew() {
    const current = store.data;
    if (!current?.registration) return false;
    try {
      const next = fromRegistration(await refreshRegistration(current.registration, current.amazonPage));
      next.apiHost = current.apiHost;
      remember(next);
      if (client) client.session = next;
      return true;
    } catch {
      return false;
    }
  }

  async function connect(session) {
    connection = { state: 'connecting', message: '' };
    const next = demo
      ? new AlexaClient({ cookie: 'demo', csrf: 'demo', amazonPage: 'amazon.de' }, { transport: demo.transport })
      : new AlexaClient(session, { onUnauthorized: renew });
    try {
      await next.connect();
      if (!demo) remember(next.session);
      client = next;
      connection = { state: 'connected', message: '' };
    } catch (err) {
      connection = { state: 'disconnected', message: errorText(err) };
      throw err;
    }
  }

  async function restore() {
    if (demo) return connect();
    if (!store.data) return undefined;
    connection = { state: 'connecting', message: '' };
    const { registration, refreshedAt = 0 } = store.data;
    if (registration && Date.now() - refreshedAt > REFRESH_AFTER) await renew();
    try {
      return await connect(store.data);
    } catch (err) {
      if (err.code === 'unauthorized' && registration && await renew()) return connect(store.data);
      throw err;
    }
  }

  // --- Schutz --------------------------------------------------------------
  // Andere Webseiten dürfen diese App nicht fernsteuern (CSRF, DNS-Rebinding).
  const localNames = ['localhost', '127.0.0.1', '[::1]'];
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': 'no-store',
    });
    const say = (key) => t(langOf(req), key);
    const host = String(req.headers.host || '').toLowerCase();
    const name = host.replace(/:\d+$/, '');
    if (!localNames.includes(name) && !cfg.allowedHosts.includes(name)) {
      return res.status(403).send(say('srv.host'));
    }
    if (cfg.password) {
      const given = Buffer.from(String(req.headers.authorization || '').replace(/^Basic /, ''), 'base64').toString().split(':').slice(1).join(':');
      const hash = (s) => crypto.createHash('sha256').update(s).digest();
      if (!crypto.timingSafeEqual(hash(given), hash(cfg.password))) {
        return res.set('WWW-Authenticate', 'Basic realm="Rufname"').status(401).send(say('srv.password'));
      }
    }
    if (!['GET', 'HEAD'].includes(req.method)) {
      const { origin } = req.headers;
      if ((origin && origin.replace(/^https?:\/\//, '') !== host) || !req.is('application/json')) {
        return res.status(403).json({ error: say('srv.foreign') });
      }
    }
    return next();
  });
  app.use(express.json({ limit: '1mb' }));
  app.use(express.static(path.join(cfg.root, 'public')));

  const route = (handler) => (req, res) => Promise.resolve(handler(req, res)).catch((err) => {
    if (err.code === 'unauthorized') connection = { state: 'disconnected', message: errorText(err) };
    if (err.detail) console.error(`[Alexa] ${err.message} – ${err.detail}`);
    const status = { unauthorized: 401, throttled: 429, network: 502, rejected: 502, unexpected: 502 }[err.code] || 400;
    res.status(status).json({ error: localize(langOf(req), errorText(err)), code: err.code || 'invalid' });
  });
  const needClient = () => {
    if (!client || connection.state !== 'connected') throw new TextError('srv.notConnected', {}, 'unauthorized');
    return client;
  };
  const noJob = () => {
    if (job?.state.running) throw new TextError('srv.busy');
  };

  const status = (l) => ({
    app: 'rufname',
    ...connection,
    message: localize(l, connection.message),
    demo: Boolean(demo),
    amazonPage: client?.session.amazonPage || store.data?.amazonPage || cfg.amazonPage,
    renewable: Boolean(store.data?.registration),
    loginUrl: login.active?.url || null,
    delayMs: cfg.delayMs,
    job: job ? localizeState(job.state, l) : null,
  });

  // --- API -----------------------------------------------------------------
  app.get('/api/status', (req, res) => res.json(status(langOf(req))));

  app.post('/api/login/start', route(async (req, res) => {
    if (demo) throw new TextError('srv.demoLogin');
    noJob();
    await login.start({
      onDone: (reg) => connect(fromRegistration(reg)).catch(() => {}),
      onError: (err) => { connection = { state: 'disconnected', message: errorText(err) }; },
    });
    connection = { state: 'login', message: '' };
    res.json(status(langOf(req)));
  }));

  app.post('/api/login/cancel', route(async (req, res) => {
    await login.stop();
    if (connection.state === 'login') connection = { state: 'disconnected', message: '' };
    res.json(status(langOf(req)));
  }));

  app.post('/api/login/cookie', route(async (req, res) => {
    if (demo) throw new TextError('srv.demoLogin');
    noJob();
    const parsed = parseCookieInput(req.body.cookie, req.body.csrf);
    await login.stop();
    await connect({
      cookie: parsed.cookie,
      csrf: parsed.csrf,
      amazonPage: parsed.registration?.amazonPage || cfg.amazonPage,
      registration: parsed.registration,
      refreshedAt: Date.now(),
    });
    res.json(status(langOf(req)));
  }));

  app.post('/api/logout', route(async (req, res) => {
    noJob();
    await login.stop();
    if (!demo) {
      store.clear();
      client = null;
      connection = { state: 'disconnected', message: '' };
    }
    res.json(status(langOf(req)));
  }));

  const readAll = async () => {
    const c = needClient();
    const devices = await c.getDevices();
    const groups = await c.getGroups();
    return { devices, groups, incomplete: groups.incomplete };
  };
  app.get('/api/devices', route(async (req, res) => {
    const { devices, groups, incomplete } = await readAll();
    res.json({ devices: devices.map(({ echo, ...d }) => ({ ...d, isEcho: Boolean(echo) })), groups, incomplete });
  }));

  function backup(devices, groups, l) {
    if (demo) return;
    const dir = path.join(cfg.dataDir, 'backups');
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    fs.writeFileSync(path.join(dir, `vor-speichern-${stamp}.csv`), devicesToCsv(devices, groups, new Map(), l), { mode: 0o600 });
    const old = fs.readdirSync(dir).filter((f) => f.endsWith('.csv')).sort().slice(0, -30);
    for (const f of old) fs.rmSync(path.join(dir, f), { force: true });
  }

  let starting = false;
  app.post('/api/jobs', route(async (req, res) => {
    noJob();
    if (starting) throw new TextError('srv.starting');
    starting = true;
    try {
      const { devices, groups } = await readAll();
      const changes = validateChanges(req.body.changes, devices, groups);
      try {
        backup(devices, groups, langOf(req));
      } catch (err) {
        throw err.code === 'ENOSPC' ? new TextError('srv.diskFull') : new TextError('srv.backupFailed', { code: err.code });
      }
      job = new SaveJob(client, changes, groups, { delayMs: cfg.delayMs });
      job.setMaxListeners(50);
      job.run();
    } finally {
      starting = false;
    }
    res.status(202).json(localizeState(job.state, langOf(req)));
  }));

  app.post('/api/jobs/cancel', route((req, res) => {
    if (job?.state.running) job.cancel();
    res.json(job ? localizeState(job.state, langOf(req)) : null);
  }));

  app.get('/api/jobs/events', (req, res) => {
    res.set({ 'Content-Type': 'text/event-stream', Connection: 'keep-alive' });
    res.flushHeaders();
    const l = langOf(req);
    const send = (state) => res.write(`data: ${JSON.stringify(localizeState(state, l))}\n\n`);
    if (job) send(job.state);
    if (!job?.state.running) return res.end();
    const current = job;
    const end = () => res.end();
    const beat = setInterval(() => res.write(': ping\n\n'), 15000);
    current.on('update', send);
    current.on('end', end);
    res.on('close', () => {
      clearInterval(beat);
      current.off('update', send);
      current.off('end', end);
    });
    return undefined;
  });

  app.use('/api', (req, res) => res.status(404).json({ error: t(langOf(req), 'srv.unknown') }));
  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    res.status(err.status || 500).json({ error: t(langOf(req), 'srv.unreadable') });
  });

  return { app, restore, stop: () => login.stop(), demo };
}

function openBrowser(url) {
  const [cmd, args] = process.platform === 'darwin' ? ['open', [url]]
    : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  if (!config.loopback && !config.password && !config.demo) {
    console.error(t(config.lang, 'con.needPassword'));
    process.exit(1);
  }
  const { app, restore, stop } = createApp();

  /** Läuft auf dem Port schon ein Rufname? Dann reicht es, dessen Seite zu öffnen. */
  const alreadyRunning = (port) => fetch(`http://localhost:${port}/api/status`, { signal: AbortSignal.timeout(1500) })
    .then((r) => r.json()).then((s) => s.app === 'rufname' && s.demo === config.demo).catch(() => false);

  const listen = (port, triesLeft) => {
    const url = `http://localhost:${port}`;
    const server = app.listen(port, config.host, () => {
      const say = (key, params) => t(config.lang, key, params);
      console.log(`\n  ${say('con.running', { url })}${config.demo ? `  ${say('con.demo')}` : ''}\n  ${say('con.quit')}\n`);
      restore().catch((err) => console.error(say('con.restoreFailed', { msg: localize(config.lang, errorText(err)) })));
      if (config.open) openBrowser(url);
    });
    server.on('error', async (err) => {
      if (err.code === 'EADDRINUSE' && await alreadyRunning(port)) {
        console.log(t(config.lang, 'con.already', { url }));
        if (config.open) openBrowser(url);
      } else if (err.code === 'EADDRINUSE' && triesLeft > 0) {
        listen(port + 10, triesLeft - 1);
      } else {
        console.error(err.code === 'EADDRINUSE' ? t(config.lang, 'con.portBusy', { port }) : err.message);
        process.exitCode = 1;
      }
    });
  };
  // Einen ausdrücklich gewählten Port nicht stillschweigend wechseln.
  listen(config.port, process.env.PORT ? 0 : 5);
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { stop(); process.exit(0); });
}
