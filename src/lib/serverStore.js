import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

export const DATA_DIR = path.join(process.cwd(), 'data');
export const RUNTIME_DIR = process.env.VERCEL ? '/tmp/akash-panchang-data' : DATA_DIR;
export const SUBSCRIBERS_FILE = path.join(RUNTIME_DIR, 'subscribers.json');
export const MESSAGES_FILE = path.join(RUNTIME_DIR, 'messages.json');
export const ADMIN_KEY = process.env.ADMIN_KEY || 'akash-admin-2026';
const SESSION_SECRET = process.env.SESSION_SECRET || 'akash-panchang-session-secret-2026';
export const SESSION_COOKIE = 'ap_session';

export async function readJson(file, fallback) {
  try {
    const raw = await fs.readFile(file, 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function writeJson(file, data) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(data, null, 2), 'utf8');
}

export function getAdminKeyFromRequest(req) {
  const auth = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
  if (auth) return auth;
  const url = new URL(req.url);
  return url.searchParams.get('key') || '';
}

export function isAdminAuthorized(req) {
  return getAdminKeyFromRequest(req) === ADMIN_KEY;
}

export function signSession(payload) {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySession(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}
