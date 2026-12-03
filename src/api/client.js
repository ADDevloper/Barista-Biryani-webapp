const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export async function checkServiceability(lat, lng, label) {
  const params = new URLSearchParams({ lat: String(lat), lng: String(lng) });
  if (label) params.set('label', label);
  const res = await fetch(`${API_BASE}/api/serviceability?${params.toString()}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to check serviceability');
  return data;
}

export async function sendOtp(phone) {
  const res = await fetch(`${API_BASE}/api/auth/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
  return data;
}

export async function verifyOtp(phone, otp) {
  const res = await fetch(`${API_BASE}/api/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, otp }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'OTP verification failed');
  return data;
}

export async function fetchCurrentUser(token) {
  const res = await fetch(`${API_BASE}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Session expired');
  return res.json();
}

export async function searchAddresses(q) {
  if (!q || q.trim().length < 3) return [];
  const res = await fetch(`${API_BASE}/api/geocode/search?q=${encodeURIComponent(q.trim())}`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.results || [];
}

export async function reverseGeocode(lat, lng) {
  const res = await fetch(`${API_BASE}/api/geocode/reverse?lat=${lat}&lng=${lng}`);
  if (!res.ok) return { name: `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`, city: 'Live Location' };
  return res.json();
}
