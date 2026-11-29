const API_BASE = process.env.NEXT_PUBLIC_API_BASE || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || (data && data.ok === false)) {
    throw new Error((data && data.error) || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchCities(signal) {
  const data = await request('/cities', { signal });
  return data.cities || [];
}

export async function fetchMantras(signal) {
  const data = await request('/mantras', { signal });
  return data.mantras || [];
}

export async function fetchSkyData(signal) {
  const data = await request('/skydata', { signal });
  return data.skydata || { stars: [], lines: [] };
}

export async function fetchPanchang({ date, cityIndex, lat, lon, cityName }, signal) {
  const params = new URLSearchParams({ date });
  if (lat != null && lon != null) {
    params.set('lat', String(lat));
    params.set('lon', String(lon));
    if (cityName) params.set('cityName', cityName);
  } else {
    params.set('cityIndex', String(cityIndex ?? 0));
  }
  return request(`/panchang?${params.toString()}`, { signal });
}

export async function subscribeUser({ name, phone, city }) {
  return request('/subscribe', {
    method: 'POST',
    keepalive: true,
    body: JSON.stringify({ name, phone, city }),
  });
}

export async function loginUser({ name, phone, cityIndex }) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ name, phone, cityIndex }),
  });
}

export async function loginWithFirebaseToken({ idToken, cityIndex }) {
  return request('/auth/firebase', {
    method: 'POST',
    body: JSON.stringify({ idToken, cityIndex }),
  });
}

export async function fetchCurrentUser(signal) {
  return request('/auth/me', { signal });
}

export async function logoutUser() {
  return request('/auth/logout', { method: 'POST' });
}

export async function fetchSubscribers(adminKey) {
  return request('/list', {
    headers: { Authorization: `Bearer ${adminKey}` },
  });
}

export async function uploadAdminMessages(adminKey, { city, days }) {
  return request('/admin/messages', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminKey}` },
    body: JSON.stringify({ city, days }),
  });
}

export async function sendAdminTest(adminKey, { phone, city }) {
  const params = new URLSearchParams({ phone, city });
  return request(`/admin/test?${params.toString()}`, {
    headers: { Authorization: `Bearer ${adminKey}` },
  });
}

export function getCsvDownloadUrl(adminKey) {
  return `${API_BASE}/list?format=csv&key=${encodeURIComponent(adminKey)}`;
}

export async function askAkashAI(payload) {
  return request('/ai/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
