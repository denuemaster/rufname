import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pickLang } from '../public/i18n.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const num = (value, fallback) => (Number.isFinite(Number(value)) && value !== '' && value != null ? Number(value) : fallback);
const args = process.argv.slice(2);
const host = process.env.HOST || '127.0.0.1';

export const config = {
  root,
  demo: args.includes('--demo') || process.env.DEMO === '1',
  open: args.includes('--open'),
  host,
  port: num(process.env.PORT, 3000),
  loopback: ['127.0.0.1', 'localhost', '::1'].includes(host),
  allowedHosts: (process.env.ALLOWED_HOSTS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
  password: process.env.APP_PASSWORD || '',
  amazonPage: process.env.AMAZON_PAGE || 'amazon.de',
  loginHost: process.env.LOGIN_HOST || 'localhost',
  loginPort: num(process.env.LOGIN_PORT, 3001),
  delayMs: Math.max(300, num(process.env.REQUEST_DELAY_MS, 900)),
  dataDir: process.env.DATA_DIR || path.join(root, 'data'),
  // Sprache für Terminal, Sicherungen und Demo-Geräte; im Browser zählt die Sprache des Browsers.
  lang: pickLang(process.env.RUFNAME_LANG, process.env.LC_ALL, process.env.LC_MESSAGES, process.env.LANG, Intl.DateTimeFormat().resolvedOptions().locale),
};
