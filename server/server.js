import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { connectDatabase } from './config/db.js';
import AppState from './models/AppState.js';

const app = express();
const port = Number(process.env.PORT || 8000);
const secret = process.env.JWT_SECRET || 'darshanease-demo-secret';

app.use(cors());
app.use(express.json());

const temples = [
  { id: 't1', name: 'Tirumala Venkateswara Temple', location: 'Tirupati, Andhra Pradesh', openTime: '03:00 AM', closeTime: '11:00 PM', image: 'temple1.jpg', description: 'A peaceful darshan experience at the sacred hill temple.' },
  { id: 't2', name: 'Srisailam Mallikarjuna Temple', location: 'Nandyal, Andhra Pradesh', openTime: '04:30 AM', closeTime: '09:30 PM', image: 'temple2.jpg', description: 'Book a convenient slot for Lord Mallikarjuna darshan.' },
  { id: 't3', name: 'Kashi Vishwanath Temple', location: 'Varanasi, Uttar Pradesh', openTime: '03:00 AM', closeTime: '11:00 PM', image: 'temple3.jpg', description: 'Plan your visit to one of India’s most revered Jyotirlingas.' }
];
let darshans = [
  { id: 'd1', templeId: 't1', name: 'Seegra Darshanam', date: '2026-07-18', startTime: '09:00 AM', endTime: '09:30 AM', normalPrice: 300, vipPrice: 500, normalSeats: 80, vipSeats: 20, description: 'Priority darshan with a smooth, guided entry.' },
  { id: 'd2', templeId: 't1', name: 'Sarva Darshan', date: '2026-07-18', startTime: '12:00 PM', endTime: '01:00 PM', normalPrice: 0, vipPrice: 150, normalSeats: 120, vipSeats: 30, description: 'A traditional darshan slot for all devotees.' },
  { id: 'd3', templeId: 't2', name: 'Abhishekam Darshan', date: '2026-07-19', startTime: '06:00 AM', endTime: '07:00 AM', normalPrice: 250, vipPrice: 400, normalSeats: 45, vipSeats: 15, description: 'Morning ritual darshan with limited entry.' },
  { id: 'd4', templeId: 't3', name: 'Mangala Aarti', date: '2026-07-20', startTime: '04:00 AM', endTime: '05:00 AM', normalPrice: 350, vipPrice: 600, normalSeats: 35, vipSeats: 10, description: 'Witness the auspicious early morning aarti.' }
];
let bookings = [];
let donations = [];
let mongoReady = false;
let users = [
  { id: 'u1', name: 'Ananya Devotee', email: 'devotee@darshanease.com', password: bcrypt.hashSync('password', 8), role: 'devotee', phone: '9876543210', address: 'Hyderabad, Telangana' },
  { id: 'u2', name: 'Ravi Organizer', email: 'organizer@darshanease.com', password: bcrypt.hashSync('password', 8), role: 'organizer', phone: '9123456780', address: 'Tirupati, Andhra Pradesh' },
  { id: 'u3', name: 'Admin', email: 'admin@darshanease.com', password: bcrypt.hashSync('password', 8), role: 'admin', phone: '9000000000', address: 'DarshanEase Office' }
];

function auth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  try { req.user = jwt.verify(token, secret); next(); } catch { res.status(401).json({ message: 'Authentication required' }); }
}

function allowRoles(...roles) {
  return (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'You do not have permission for this action.' });
}

function publicUser(user) {
  const { password, ...safeUser } = user;
  return safeUser;
}

function createToken(user) {
  return jwt.sign({ id: user.id, role: user.role, name: user.name }, secret, { expiresIn: '7d' });
}

async function persistState() {
  if (!mongoReady) return;
  await AppState.findOneAndUpdate(
    { key: 'darshanease' },
    { users, temples, darshans, bookings, donations },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

app.get('/api/health', (_, res) => res.json({ status: 'ok' }));
app.get('/api/temples', (_, res) => res.json(temples));
app.get('/api/temples/:id', (req, res) => {
  const temple = temples.find((item) => item.id === req.params.id);
  if (!temple) return res.status(404).json({ message: 'Temple not found.' });
  res.json(temple);
});
app.post('/api/temples', auth, allowRoles('admin', 'organizer'), (req, res) => {
  const { name, location, description = '', image = '', openTime = '', closeTime = '' } = req.body;
  if (!name || !location) return res.status(400).json({ message: 'Temple name and location are required.' });
  const temple = { id: `t${Date.now()}`, name, location, description, image, openTime, closeTime, organizerId: req.user.id };
  temples.push(temple);
  void persistState();
  res.status(201).json(temple);
});
app.put('/api/temples/:id', auth, allowRoles('admin', 'organizer'), (req, res) => {
  const index = temples.findIndex((item) => item.id === req.params.id);
  if (index < 0) return res.status(404).json({ message: 'Temple not found.' });
  temples[index] = { ...temples[index], ...req.body, id: temples[index].id };
  void persistState();
  res.json(temples[index]);
});
app.delete('/api/temples/:id', auth, allowRoles('admin'), (req, res) => {
  const index = temples.findIndex((item) => item.id === req.params.id);
  if (index < 0) return res.status(404).json({ message: 'Temple not found.' });
  temples.splice(index, 1);
  darshans = darshans.filter((item) => item.templeId !== req.params.id);
  void persistState();
  res.status(204).end();
});
app.get('/api/darshans', (req, res) => {
  const filtered = req.query.templeId ? darshans.filter((item) => item.templeId === req.query.templeId) : darshans;
  res.json(filtered);
});
app.get('/api/darshans/:id', (req, res) => {
  const darshan = darshans.find((item) => item.id === req.params.id);
  if (!darshan) return res.status(404).json({ message: 'Darshan slot not found.' });
  res.json(darshan);
});
app.get('/api/bookings', auth, (req, res) => res.json(req.user.role === 'admin' || req.user.role === 'organizer' ? bookings : bookings.filter((b) => b.userId === req.user.id)));
app.get('/api/users', auth, allowRoles('admin'), (_, res) => res.json(users.map(publicUser)));
app.get('/api/users/me', auth, (req, res) => {
  const user = users.find((item) => item.id === req.user.id);
  if (!user) return res.status(404).json({ message: 'User not found.' });
  res.json(publicUser(user));
});
app.put('/api/users/me', auth, (req, res) => {
  const index = users.findIndex((item) => item.id === req.user.id);
  if (index < 0) return res.status(404).json({ message: 'User not found.' });
  const { name, phone, address } = req.body;
  users[index] = { ...users[index], ...(name ? { name } : {}), ...(phone !== undefined ? { phone } : {}), ...(address !== undefined ? { address } : {}) };
  void persistState();
  res.json(publicUser(users[index]));
});

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, phone = '', address = '' } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email, and password are required.' });
  if (users.some((user) => user.email === email.toLowerCase())) return res.status(409).json({ message: 'Email is already registered.' });
  const user = { id: `u${Date.now()}`, name, email: email.toLowerCase(), password: await bcrypt.hash(password, 8), phone, address, role: 'devotee' };
  users.push(user);
  void persistState();
  res.status(201).json({ token: createToken(user), user: publicUser(user) });
});

app.post('/api/auth/login', async (req, res) => {
  const user = users.find((item) => item.email === String(req.body.email || '').toLowerCase());
  if (!user || !(await bcrypt.compare(req.body.password || '', user.password))) return res.status(401).json({ message: 'Invalid email or password.' });
  res.json({ token: createToken(user), user: publicUser(user) });
});

app.post('/api/bookings', auth, (req, res) => {
  const { darshanId, ticketType = 'Normal', tickets = 1 } = req.body;
  const darshan = darshans.find((item) => item.id === darshanId);
  if (!darshan) return res.status(404).json({ message: 'Darshan slot not found.' });
  const quantity = Math.max(1, Number(tickets));
  const key = ticketType === 'VIP' ? 'vipSeats' : 'normalSeats';
  if (darshan[key] < quantity) return res.status(400).json({ message: 'Selected seats are no longer available.' });
  darshan[key] -= quantity;
  const temple = temples.find((item) => item.id === darshan.templeId);
  const booking = { id: `b${Date.now()}`, userId: req.user.id, darshanId, templeId: darshan.templeId, templeName: temple.name, darshanName: darshan.name, bookingDate: darshan.date, time: `${darshan.startTime} - ${darshan.endTime}`, ticketType, tickets: quantity, totalAmount: quantity * (ticketType === 'VIP' ? darshan.vipPrice : darshan.normalPrice), status: 'Confirmed', bookingCode: `DE-${Math.random().toString(36).slice(2, 8).toUpperCase()}` };
  bookings.push(booking);
  void persistState();
  res.status(201).json(booking);
});

app.patch('/api/bookings/:id/cancel', auth, (req, res) => {
  const booking = bookings.find((item) => item.id === req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });
  if (booking.userId !== req.user.id && req.user.role === 'devotee') return res.status(403).json({ message: 'You can only cancel your own booking.' });
  if (booking.status === 'Cancelled') return res.json(booking);
  booking.status = 'Cancelled';
  const darshan = darshans.find((item) => item.id === booking.darshanId);
  if (darshan) darshan[booking.ticketType === 'VIP' ? 'vipSeats' : 'normalSeats'] += booking.tickets;
  void persistState();
  res.json(booking);
});

app.post('/api/darshans', auth, (req, res) => {
  if (!['admin', 'organizer'].includes(req.user.role)) return res.status(403).json({ message: 'Organizer access required.' });
  const item = { ...req.body, id: `d${Date.now()}`, normalSeats: Number(req.body.normalSeats), vipSeats: Number(req.body.vipSeats), normalPrice: Number(req.body.normalPrice), vipPrice: Number(req.body.vipPrice) };
  darshans.push(item); res.status(201).json(item);
  void persistState();
});

app.put('/api/darshans/:id', auth, allowRoles('admin', 'organizer'), (req, res) => {
  const index = darshans.findIndex((item) => item.id === req.params.id);
  if (index < 0) return res.status(404).json({ message: 'Darshan slot not found.' });
  const current = darshans[index];
  const item = { ...current, ...req.body, id: current.id, normalSeats: Number(req.body.normalSeats ?? current.normalSeats), vipSeats: Number(req.body.vipSeats ?? current.vipSeats), normalPrice: Number(req.body.normalPrice ?? current.normalPrice), vipPrice: Number(req.body.vipPrice ?? current.vipPrice) };
  darshans[index] = item;
  void persistState();
  res.json(item);
});
app.delete('/api/darshans/:id', auth, allowRoles('admin', 'organizer'), (req, res) => {
  const index = darshans.findIndex((item) => item.id === req.params.id);
  if (index < 0) return res.status(404).json({ message: 'Darshan slot not found.' });
  darshans.splice(index, 1);
  void persistState();
  res.status(204).end();
});

app.post('/api/donations', auth, (req, res) => {
  const amount = Number(req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ message: 'Enter a valid donation amount.' });
  const donation = { id: `dn${Date.now()}`, userId: req.user.id, templeId: req.body.templeId || null, amount, note: req.body.note || '', paymentStatus: 'Recorded', createdAt: new Date().toISOString() };
  donations.push(donation);
  void persistState();
  res.status(201).json(donation);
});
app.get('/api/donations', auth, (req, res) => res.json(req.user.role === 'admin' ? donations : donations.filter((item) => item.userId === req.user.id)));

app.get('/api/dashboard', auth, (req, res) => res.json({ users: users.length, organizers: users.filter((u) => u.role === 'organizer').length, temples: temples.length, darshans: darshans.length, bookings: bookings.filter((item) => item.status === 'Confirmed').length, donations: donations.reduce((total, item) => total + item.amount, 0) }));

connectDatabase().then(async (connected) => {
  mongoReady = connected;
  if (mongoReady) {
    const saved = await AppState.findOne({ key: 'darshanease' }).lean();
    if (saved) {
      users = saved.users;
      temples.splice(0, temples.length, ...saved.temples);
      darshans = saved.darshans;
      bookings = saved.bookings;
      donations = saved.donations || [];
    } else {
      await persistState();
    }
  }
  app.listen(port, () => console.log(`DarshanEase API running at http://localhost:${port}`));
});
