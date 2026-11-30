async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.error?.message || 'VAANI could not complete the request.');
  return payload;
}

export const api = {
  classify: description => request('/api/complaints/classify', { method: 'POST', body: JSON.stringify({ description }) }),
  createComplaint: data => request('/api/complaints', { method: 'POST', body: JSON.stringify(data) }),
  lookup: ticketId => request(`/api/complaints/${encodeURIComponent(ticketId)}`),
  list: () => request('/api/complaints'),
  updateStatus: (ticketId, status) => request(`/api/complaints/${encodeURIComponent(ticketId)}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  health: () => request('/api/health'),
};
