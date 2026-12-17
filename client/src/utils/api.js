const API_BASE = import.meta.env.VITE_API_BASE || '/api';

export function getToken() {
  return localStorage.getItem('agriconnect_token') || '';
}

export function setToken(token) {
  if (token) {
    localStorage.setItem('agriconnect_token', token);
  } else {
    localStorage.removeItem('agriconnect_token');
  }
}

export async function apiRequest(path, { method = 'GET', body, isFormData = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const lang = localStorage.getItem('agriconnect_lang') || 'te';
  headers['Accept-Language'] = lang;

  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      (lang === 'hi' ? data.hi || data.en : lang === 'en' ? data.en : data.te) ||
      data.message ||
      (lang === 'hi' ? 'अनुरोध विफल रहा' : 'Request failed');
    const err = new Error(errMsg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
