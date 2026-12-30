import net from 'node:net';
import path from 'node:path';
import fs from 'node:fs';
import alexaCookie from 'alexa-cookie2';

const DONE_PAGE = `<!doctype html><html lang="de"><meta charset="utf-8"><title>Angemeldet</title>
<body style="font:18px/1.5 system-ui;display:grid;place-content:center;min-height:90vh;text-align:center;color:#14233b">
<h1 style="font-size:28px;margin:0">Anmeldung übernommen</h1>
<p>Du kannst diesen Tab schließen und zu Rufname zurückgehen.</p></body></html>`;

const APP_NAME = 'Rufname';

/** Nimmt den Wunschport oder, falls belegt, einen der nächsten neun. */
async function freePort(wanted, host) {
  for (let port = wanted; port < wanted + 10; port += 1) {
    const free = await new Promise((resolve) => {
      const probe = net.createServer().once('error', () => resolve(false));
      probe.listen(port, host, () => probe.close(() => resolve(true)));
    });
    if (free) return port;
  }
  return wanted;
}

/** Startet den Login-Proxy von alexa-cookie2. Passwort und 2FA gibst du auf der Amazon-Seite ein. */
export class ProxyLogin {
  constructor(config) {
    this.config = config;
    this.active = null;
  }

  async start({ onDone, onError }) {
    await this.stop();
    const { amazonPage, loginHost, dataDir, loopback } = this.config;
    const loginPort = await freePort(this.config.loginPort, loopback ? '127.0.0.1' : this.config.host);
    fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
    const url = `http://${loginHost}:${loginPort}/`;
    const run = { url, timer: null };
    this.active = run;

    await new Promise((resolve, reject) => {
      let listening = false;
      alexaCookie.generateAlexaCookie({
        amazonPage,
        setupProxy: true,
        proxyOnly: true,
        proxyOwnIp: loginHost,
        proxyPort: loginPort,
        proxyListenBind: loopback ? '127.0.0.1' : this.config.host,
        proxyLogLevel: 'silent',
        proxyCloseWindowHTML: DONE_PAGE,
        deviceAppName: APP_NAME,
        formerDataStorePath: path.join(dataDir, 'login-device.json'),
      }, (err, result) => {
        if (!listening) {
          // Der erste Rückruf meldet nur „Proxy läuft“ – als Error-Objekt mit der Adresse.
          if (err && /Please open/.test(err.message)) {
            listening = true;
            resolve();
          } else {
            reject(new Error(`Port ${loginPort} für die Amazon-Anmeldung ließ sich nicht öffnen. Starte mit einem anderen, z. B. LOGIN_PORT=3050.`));
          }
          return;
        }
        if (this.active !== run) return;
        // Etwas warten, damit der Browser die Abschluss-Seite noch laden kann.
        setTimeout(() => { if (this.active === run) this.stop(); }, 4000);
        if (err || !result?.localCookie) onError(new Error(err?.message || 'Amazon hat keine Sitzung zurückgegeben.'));
        else onDone(result);
      });
    }).catch((err) => { this.active = null; throw err; });

    run.timer = setTimeout(() => {
      if (this.active !== run) return;
      this.stop();
      onError(new Error('Die Anmeldung wurde nach 15 Minuten abgebrochen. Starte sie einfach neu.'));
    }, 15 * 60 * 1000);
    run.timer.unref();
    return url;
  }

  async stop() {
    if (!this.active) return;
    clearTimeout(this.active.timer);
    this.active = null;
    // Nicht auf offene Keep-Alive-Verbindungen warten.
    alexaCookie.stopProxyServer();
  }
}

export function refreshRegistration(registration, amazonPage) {
  return new Promise((resolve, reject) => {
    alexaCookie.refreshAlexaCookie({
      formerRegistrationData: { ...registration },
      amazonPage,
      deviceAppName: APP_NAME,
    }, (err, result) => {
      if (err || !result?.localCookie) reject(err || new Error('Erneuern fehlgeschlagen'));
      else resolve(result);
    });
  });
}
