// All calls to the Django REST API live here, so the screens never build URLs by hand.
const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const KEY = 'te-token';

export const getToken = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};
export const setToken = (t) => {
  try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch { /* storage blocked */ }
};

export class ApiError extends Error {
  constructor(status, data) {
    super(messageFrom(data) || `Request failed (${status})`);
    this.status = status;
    this.data = data;
    this.code = data && data.code;
  }
}

// The API answers { code, detail } for rule errors and { field: [messages] } for validation errors.
function messageFrom(d) {
  if (!d) return '';
  if (typeof d === 'string') return d;
  if (d.detail) return d.detail;
  if (Array.isArray(d)) return d.join(' ');
  const parts = Object.entries(d).map(([k, v]) => {
    const text = Array.isArray(v) ? v.join(' ') : String(v);
    return k === 'non_field_errors' ? text : `${label(k)}: ${text}`;
  });
  return parts.join(' ');
}
const label = (k) => k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

async function call(method, path, body) {
  const headers = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Token ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, { detail: 'Cannot reach the server. Check that the API is running.' });
  }
  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

const qs = (o) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => v !== '' && v != null && p.set(k, v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const api = {
  // accounts
  register: (b) => call('POST', '/auth/register/', b),
  login: (b) => call('POST', '/auth/login/', b),
  logout: () => call('POST', '/auth/logout/'),
  me: () => call('GET', '/auth/me/'),
  // availability and booking
  slots: (date, party) => call('GET', `/availability/${qs({ date, party })}`),
  tablesFor: (date, party, time) => call('GET', `/availability/${qs({ date, party, time })}`),
  tables: () => call('GET', '/tables/'),
  book: (b) => call('POST', '/reservations/', b),
  myBookings: () => call('GET', '/reservations/'),
  cancel: (id) => call('POST', `/reservations/${id}/cancel/`),
  lookup: (reference, email) => call('GET', `/reservations/lookup/${qs({ reference, email })}`),
  cancelGuest: (reference, email) => call('POST', '/reservations/cancel-guest/', { reference, email }),
  respondOffer: (b) => call('POST', '/reservations/respond-offer/', b),
  joinWaitlist: (b) => call('POST', '/waitlist/', b),
  // staff
  allBookings: (f) => call('GET', `/reservations/all/${qs(f)}`),
  walkIn: (b) => call('POST', '/reservations/staff/', b),
  setStatus: (id, status) => call('POST', `/reservations/${id}/status/`, { status }),
  waitlist: (date) => call('GET', `/waitlist/${qs({ date })}`),
  customers: (q) => call('GET', `/customers/${qs({ q })}`),
  insights: (date) => call('GET', `/staff/insights/${qs({ date })}`),
  saveTable: (id, b) => (id ? call('PATCH', `/tables/${id}/`, b) : call('POST', '/tables/', b)),
  deleteTable: (id) => call('DELETE', `/tables/${id}/`),
  blocked: () => call('GET', '/blocked-tables/'),
  block: (b) => call('POST', '/blocked-tables/', b),
  unblock: (id) => call('DELETE', `/blocked-tables/${id}/`),
};
