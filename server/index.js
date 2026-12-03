import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'barista-biryani-dev-secret-change-in-prod';

app.use(cors());
app.use(express.json());

// Cloud Kitchen coordinates (Indiranagar, Bengaluru)
const KITCHEN = {
  name: 'Barista Biryani Cloud Kitchen',
  lat: 12.9784,
  lng: 77.6408,
  maxRadiusKm: 6.0,
};

// In-memory stores (replace with PostgreSQL + Redis in production)
const otpStore = new Map(); // phone -> { otp, expiresAt }
const userStore = new Map(); // phone -> { phone, loyaltyPoints, createdAt }

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'barista-biryani-server' });
});

// 1. Location Serviceability Check
app.get('/api/serviceability', (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng);
  const label = req.query.label || null;

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return res.status(400).json({ error: 'Valid lat and lng query parameters are required' });
  }

  const distanceKm = Number(haversineKm(KITCHEN.lat, KITCHEN.lng, lat, lng).toFixed(2));
  const serviceable = distanceKm <= KITCHEN.maxRadiusKm;
  const fee = serviceable ? Math.min(65, 25 + Math.round(distanceKm * 5)) : 0;
  const etaMins = 20 + Math.round(distanceKm * 2.5);

  res.json({
    serviceable,
    distanceKm,
    maxRadiusKm: KITCHEN.maxRadiusKm,
    fee,
    eta: serviceable ? `${etaMins} mins` : null,
    lat,
    lng,
    name: label || `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    city: 'Live Location',
  });
});

// 1b. Address Search (Autocomplete) via OpenStreetMap Nominatim (Free, ₹0)
app.get('/api/geocode/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 3) return res.json({ results: [] });

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&countrycodes=in&q=${encodeURIComponent(q)}`;
    const response = await fetch(url, {
      headers: { 'User-Agent': 'BaristaBiryaniWebApp/1.0 (dev@baristabiryani.local)' },
    });
    const data = await response.json();
    const results = (Array.isArray(data) ? data : []).map((item) => ({
      id: String(item.place_id),
      name: item.display_name,
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
    }));
    res.json({ results });
  } catch (err) {
    res.status(500).json({ error: 'Address search failed', results: [] });
  }
});

// 1c. Reverse Geocoding (lat, lng -> Readable Address) via OpenStreetMap Nominatim
app.get('/api/geocode/reverse', async (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng);
  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return res.status(400).json({ error: 'Valid lat and lng are required' });
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${lat}&lon=${lng}`;
    const response = await fetch(url, {
      headers: { 'User-Agent': 'BaristaBiryaniWebApp/1.0 (dev@baristabiryani.local)' },
    });
    const data = await response.json();
    const addr = data?.address || {};
    const shortName = [
      addr.road || addr.neighbourhood || addr.suburb,
      addr.city || addr.town || addr.state_district,
    ]
      .filter(Boolean)
      .join(', ');

    res.json({
      name: shortName || data?.display_name || `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      fullAddress: data?.display_name || '',
      city: addr.city || addr.town || addr.state_district || 'Live Location',
    });
  } catch {
    res.json({
      name: `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      fullAddress: '',
      city: 'Live Location',
    });
  }
});

// 2. Mobile No. Login: Send OTP
app.post('/api/auth/send-otp', (req, res) => {
  const phone = String(req.body?.phone || '').replace(/\D/g, '');
  if (phone.length !== 10) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number' });
  }

  const otp = String(Math.floor(1000 + Math.random() * 9000));
  otpStore.set(phone, { otp, expiresAt: Date.now() + 5 * 60 * 1000 });

  console.log(`[AUTH] OTP for +91 ${phone}: ${otp}`);
  res.json({
    sent: true,
    message: 'OTP sent successfully',
    demoOtp: otp, // Remove when connected to MSG91/Twilio
  });
});

// 3. Mobile No. Login: Verify OTP & Issue 30-day JWT
app.post('/api/auth/verify-otp', (req, res) => {
  const phone = String(req.body?.phone || '').replace(/\D/g, '');
  const otp = String(req.body?.otp || '').trim();

  const record = otpStore.get(phone);
  if (!record || Date.now() > record.expiresAt) {
    return res.status(400).json({ error: 'OTP expired or not requested. Please resend.' });
  }
  if (record.otp !== otp) {
    return res.status(400).json({ error: 'Invalid OTP. Please try again.' });
  }

  otpStore.delete(phone);

  if (!userStore.has(phone)) {
    userStore.set(phone, {
      phone,
      loyaltyPoints: 150,
      createdAt: new Date().toISOString(),
    });
  }

  const user = userStore.get(phone);
  const token = jwt.sign({ phone: user.phone }, JWT_SECRET, { expiresIn: '30d' });

  res.json({ token, user });
});

// 4. Restore Session ("Remember Me")
app.get('/api/auth/me', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Missing auth token' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = userStore.get(decoded.phone) || {
      phone: decoded.phone,
      loyaltyPoints: 150,
    };
    res.json({ user });
  } catch {
    res.status(401).json({ error: 'Invalid or expired session' });
  }
});

app.listen(PORT, () => {
  console.log(`Barista Biryani backend running at http://localhost:${PORT}`);
});
