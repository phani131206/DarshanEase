import { useEffect, useState } from 'react';
import { api, clearSession, getSessionUser, saveSession } from './api';

const templeImages = {
  t1: '/temples/tirumala.png',
  t2: '/temples/srisailam.png',
  t3: '/temples/kashi.png'
};

const temples = [
  { id: 't1', name: 'Tirumala Venkateswara Temple', city: 'Tirupati, Andhra Pradesh', open: '03:00 AM', close: '11:00 PM', description: 'A sacred hill temple where every visit is held with reverence and care.' },
  { id: 't2', name: 'Srisailam Mallikarjuna Temple', city: 'Nandyal, Andhra Pradesh', open: '04:30 AM', close: '09:30 PM', description: 'Plan a calm, well-timed darshan at the Jyotirlinga shrine of Srisailam.' },
  { id: 't3', name: 'Kashi Vishwanath Temple', city: 'Varanasi, Uttar Pradesh', open: '03:00 AM', close: '11:00 PM', description: 'Reserve your temple visit and witness the eternal spirit of Kashi.' }
];

const initialDarshans = [
  { id: 'd1', templeId: 't1', name: 'Seegra Darshanam', date: '18 Jul 2026', start: '09:00 AM', end: '09:30 AM', normal: 300, vip: 500, normalSeats: 80, vipSeats: 20, description: 'Priority darshan with smooth, guided entry.' },
  { id: 'd2', templeId: 't1', name: 'Sarva Darshan', date: '18 Jul 2026', start: '12:00 PM', end: '01:00 PM', normal: 0, vip: 150, normalSeats: 120, vipSeats: 30, description: 'A traditional darshan slot for all devotees.' },
  { id: 'd3', templeId: 't2', name: 'Abhishekam Darshan', date: '19 Jul 2026', start: '06:00 AM', end: '07:00 AM', normal: 250, vip: 400, normalSeats: 45, vipSeats: 15, description: 'Morning ritual darshan with limited entry.' },
  { id: 'd4', templeId: 't3', name: 'Mangala Aarti', date: '20 Jul 2026', start: '04:00 AM', end: '05:00 AM', normal: 350, vip: 600, normalSeats: 35, vipSeats: 10, description: 'An auspicious early-morning aarti experience.' }
];

const demoUsers = [
  { name: 'Ananya Devotee', email: 'devotee@darshanease.com', password: 'password', role: 'devotee', phone: '9876543210', address: 'Hyderabad, Telangana' },
  { name: 'Ravi Organizer', email: 'organizer@darshanease.com', password: 'password', role: 'organizer', phone: '9123456780', address: 'Tirupati, Andhra Pradesh' },
  { name: 'Admin', email: 'admin@darshanease.com', password: 'password', role: 'admin', phone: '9000000000', address: 'DarshanEase Office' }
];

function App() {
  const [page, setPage] = useState('home');
  const [user, setUser] = useState(getSessionUser);
  const [darshans, setDarshans] = useState(initialDarshans);
  const [bookings, setBookings] = useState([]);
  const [selectedTemple, setSelectedTemple] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api('/darshans').then((items) => setDarshans(items.map((item) => ({
      id: item.id, templeId: item.templeId, name: item.name, date: item.date,
      start: item.startTime, end: item.endTime, normal: item.normalPrice,
      vip: item.vipPrice, normalSeats: item.normalSeats, vipSeats: item.vipSeats,
      description: item.description
    })))).catch(() => setNotice('API is unavailable. Showing the bundled demo data.'));
  }, []);

  const navigate = (next) => { setPage(next); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const logout = () => { clearSession(); setUser(null); setSelectedTemple(null); setNotice('You have been logged out.'); navigate('home'); };
  const openTemple = (temple) => { setSelectedTemple(temple); navigate('temple'); };
  const chooseSlot = (slot) => {
    if (!user) { setNotice('Please sign in to reserve a darshan slot.'); return navigate('login'); }
    setSelectedSlot(slot); navigate('booking');
  };
  const createBooking = async ({ type, count }) => {
    const price = type === 'VIP' ? selectedSlot.vip : selectedSlot.normal;
    try {
      const result = await api('/bookings', { method: 'POST', body: JSON.stringify({ darshanId: selectedSlot.id, ticketType: type, tickets: count }) });
      const booking = { id: result.bookingCode, apiId: result.id, slotId: result.darshanId, templeId: result.templeId, date: result.bookingDate, time: result.time, type: result.ticketType, count: result.tickets, amount: result.totalAmount, status: result.status };
      setBookings((items) => [booking, ...items]);
      setDarshans((items) => items.map((item) => item.id === selectedSlot.id ? { ...item, [type === 'VIP' ? 'vipSeats' : 'normalSeats']: item[type === 'VIP' ? 'vipSeats' : 'normalSeats'] - count } : item));
      setNotice(`Booking ${booking.id} is confirmed. Your darshan slot is reserved.`);
      navigate('bookings');
    } catch (error) { setNotice(error.message); }
  };

  const completeLogin = async (form, mode) => {
    const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
    const result = await api(endpoint, { method: 'POST', body: JSON.stringify(form) });
    saveSession(result);
    setUser(result.user);
    if (result.user.role !== 'devotee') {
      const activity = await api('/bookings').catch(() => []);
      setBookings(activity.map((item) => ({ id: item.bookingCode, apiId: item.id, slotId: item.darshanId, templeId: item.templeId, date: item.bookingDate, time: item.time, type: item.ticketType, count: item.tickets, amount: item.totalAmount, status: item.status })));
    }
    setNotice(`Welcome, ${result.user.name}.`);
    navigate(result.user.role === 'admin' ? 'admin' : result.user.role === 'organizer' ? 'organizer' : 'temples');
  };

  const refreshBookings = async () => {
    const items = await api('/bookings');
    setBookings(items.map((item) => ({ id: item.bookingCode, apiId: item.id, slotId: item.darshanId, templeId: item.templeId, date: item.bookingDate, time: item.time, type: item.ticketType, count: item.tickets, amount: item.totalAmount, status: item.status })));
  };

  const content = page === 'home' ? <Home onTemple={openTemple} onNavigate={navigate} />
    : page === 'login' ? <Auth onLogin={completeLogin} />
    : page === 'temples' ? <Temples onTemple={openTemple} />
    : page === 'temple' ? <TempleDetail temple={selectedTemple || temples[0]} slots={darshans.filter((slot) => slot.templeId === (selectedTemple || temples[0]).id)} onBook={chooseSlot} />
    : page === 'booking' ? <Booking slot={selectedSlot} temple={temples.find((temple) => temple.id === selectedSlot?.templeId)} onConfirm={createBooking} onCancel={() => navigate('temple')} />
    : page === 'bookings' ? <Bookings bookings={bookings} slots={darshans} user={user} onLoad={refreshBookings} onBrowse={() => navigate('temples')} onCancel={async (booking) => { try { const result = await api(`/bookings/${booking.apiId}/cancel`, { method: 'PATCH' }); setBookings((items) => items.map((item) => item.apiId === result.id ? { ...item, status: result.status } : item)); setNotice('Booking cancelled and seats released.'); } catch (error) { setNotice(error.message); } }} />
    : page === 'profile' ? <Profile user={user} onSave={async (draft) => { try { const updated = await api('/users/me', { method: 'PUT', body: JSON.stringify(draft) }); setUser(updated); saveSession({ token: localStorage.getItem('darshanease-token'), user: updated }); setNotice('Profile updated.'); } catch (error) { setNotice(error.message); } }} />
    : page === 'donate' ? <Donations user={user} onNotice={setNotice} />
    : page === 'organizer' ? <Organizer darshans={darshans} setDarshans={setDarshans} bookings={bookings} />
    : <Admin darshans={darshans} bookings={bookings} />;

  return <div className="app-shell">
    <style>{`.auth-visual{background:linear-gradient(120deg,rgba(6,60,53,.85),rgba(6,60,53,.35)),url('/temples/kashi.png') center/cover !important}`}</style>
    <Header user={user} page={page} navigate={navigate} logout={logout} />
    {notice && <div className="toast" role="status">{notice}<button aria-label="Dismiss" onClick={() => setNotice('')}>x</button></div>}
    <main>{content}</main>
    <Footer />
  </div>;
}

function Header({ user, page, navigate, logout }) {
  const links = user?.role === 'admin' ? [['Dashboard', 'admin'], ['Temples', 'temples'], ['Bookings', 'bookings'], ['Donations', 'donate']]
    : user?.role === 'organizer' ? [['Dashboard', 'organizer'], ['My Temple', 'temples'], ['Darshans', 'organizer'], ['Bookings', 'bookings']]
    : [['Home', 'home'], ['Temples', 'temples'], ...(user ? [['My Bookings', 'bookings'], ['Donate', 'donate']] : [])];
  return <header className="topbar"><button className="brand" onClick={() => navigate('home')}><span className="brand-mark">D</span><span>DarshanEase</span></button><nav>{links.map(([label, target]) => <button className={page === target ? 'active' : ''} key={label} onClick={() => navigate(target)}>{label}</button>)}</nav><div className="account">{user ? <><button className="profile-link" onClick={() => navigate('profile')}>{user.name.split(' ')[0]}</button><button className="text-button" onClick={logout}>Log out</button></> : <button className="login-button" onClick={() => navigate('login')}>Sign in</button>}</div></header>;
}

function Home({ onTemple, onNavigate }) {
  return <><section className="hero" style={{ backgroundImage: `linear-gradient(90deg,rgba(7,37,32,.85),rgba(7,37,32,.28)),url(${templeImages.t1})` }}><div className="hero-overlay"><p className="eyebrow">Temple Darshan Booking</p><h1>Book a peaceful path to darshan.</h1><p>Explore temples, choose a convenient time, and receive a confirmed digital ticket in minutes.</p><div className="hero-actions"><button className="primary" onClick={() => onNavigate('temples')}>Explore temples</button><button className="ghost" onClick={() => onNavigate('login')}>Sign in to book</button></div></div></section><section className="section"><div className="section-heading"><div><p className="eyebrow">Plan your visit</p><h2>Featured temples</h2></div><button className="text-button teal" onClick={() => onNavigate('temples')}>View all temples</button></div><div className="temple-grid">{temples.map((temple) => <TempleCard key={temple.id} temple={temple} onClick={() => onTemple(temple)} />)}</div></section><section className="how-section"><div><p className="eyebrow">Simple and transparent</p><h2>From selection to blessing</h2></div><div className="steps"><Step number="01" title="Choose a temple" text="Review temple information and the available darshan experiences."/><Step number="02" title="Reserve a slot" text="Select a time, ticket type, and the number of devotees."/><Step number="03" title="Keep your ticket" text="Find your confirmed digital ticket in My Bookings."/></div></section></>;
}

function Step({ number, title, text }) { return <article className="step"><span>{number}</span><h3>{title}</h3><p>{text}</p></article>; }
function TempleCard({ temple, onClick }) { return <article className="temple-card"><img src={templeImages[temple.id]} alt={temple.name} /><div><p className="location">{temple.city}</p><h3>{temple.name}</h3><p>{temple.description}</p><div className="card-bottom"><span>{temple.open} - {temple.close}</span><button className="icon-arrow" aria-label={`View ${temple.name}`} onClick={onClick}>→</button></div></div></article>; }
function Temples({ onTemple }) { return <section className="section page-section"><p className="eyebrow">Explore the sacred</p><h1>Temples and darshan timings</h1><p className="page-intro">Choose a temple to view its darshan slots, availability, and ticket options.</p><div className="temple-grid">{temples.map((temple) => <TempleCard key={temple.id} temple={temple} onClick={() => onTemple(temple)} />)}</div></section>; }

function TempleDetail({ temple, slots, onBook }) { return <><section className="temple-banner" style={{ backgroundImage: `linear-gradient(90deg, rgba(4,35,32,.82), rgba(4,35,32,.25)), url(${templeImages[temple.id]})` }}><div><p className="eyebrow">{temple.city}</p><h1>{temple.name}</h1><p>{temple.description}</p><span>{temple.open} - {temple.close}</span></div></section><section className="section"><div className="section-heading"><div><p className="eyebrow">Available slots</p><h2>Darshans</h2></div><span className="legend"><i></i> Seats update when a booking is confirmed</span></div><div className="slot-list">{slots.map((slot) => <article className="slot-row" key={slot.id}><div><p className="slot-date">{slot.date}</p><h3>{slot.name}</h3><p>{slot.description}</p></div><div className="time-block"><strong>{slot.start}</strong><span>to {slot.end}</span></div><div className="availability"><span>Normal: {slot.normalSeats}</span><span>VIP: {slot.vipSeats}</span></div><button className="primary compact" onClick={() => onBook(slot)}>Book slot</button></article>)}</div></section></>; }

function Auth({ onLogin }) { const [mode, setMode] = useState('login'); const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', address: '' }); const [error, setError] = useState(''); const [loading, setLoading] = useState(false); const submit = async (event) => { event.preventDefault(); if (mode === 'register' && (!form.name || form.password.length < 4)) return setError('Please complete your name and a 4+ character password.'); setError(''); setLoading(true); try { await onLogin(form, mode); } catch (requestError) { setError(requestError.message); } finally { setLoading(false); } }; return <section className="auth-page"><div className="auth-visual"><div><p className="eyebrow">DarshanEase</p><h1>A thoughtful way to plan a sacred visit.</h1><p>Keep your temple visits, bookings, and timings close at hand.</p></div></div><form className="auth-form" onSubmit={submit}><div className="mode-tabs"><button type="button" className={mode === 'login' ? 'selected' : ''} onClick={() => { setMode('login'); setError(''); }}>Sign in</button><button type="button" className={mode === 'register' ? 'selected' : ''} onClick={() => { setMode('register'); setError(''); }}>Create account</button></div><h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2><p>{mode === 'login' ? 'Sign in to manage your darshan bookings.' : 'Start reserving darshan slots in a few steps.'}</p>{mode === 'register' && <label>Full name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>}<label>Email address<input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label><label>Password<input required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>{mode === 'register' && <><label>Phone<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label><label>Address<input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label></>} {error && <p className="form-error">{error}</p>}<button className="primary full" disabled={loading} type="submit">{loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}</button>{mode === 'login' && <div className="demo-hint"><strong>Demo accounts</strong><span>devotee@darshanease.com</span><span>organizer@darshanease.com</span><span>admin@darshanease.com</span><small>Password: password</small></div>}</form></section>; }

function Booking({ slot, temple, onConfirm, onCancel }) { const [type, setType] = useState('Normal'); const [count, setCount] = useState(1); if (!slot) return null; const price = type === 'VIP' ? slot.vip : slot.normal; return <section className="section page-section"><p className="eyebrow">Complete reservation</p><h1>Confirm your darshan</h1><div className="booking-layout"><div className="booking-summary"><img src={templeImages[temple.id]} alt=""/><p className="location">{temple.city}</p><h2>{temple.name}</h2><div className="summary-line"><span>Darshan</span><strong>{slot.name}</strong></div><div className="summary-line"><span>Date & time</span><strong>{slot.date}, {slot.start}</strong></div><div className="summary-line"><span>Availability</span><strong>{type === 'VIP' ? slot.vipSeats : slot.normalSeats} seats</strong></div></div><div className="booking-controls"><h2>Ticket details</h2><div className="segment"><button className={type === 'Normal' ? 'selected' : ''} onClick={() => setType('Normal')}>Normal <small>Rs. {slot.normal}</small></button><button className={type === 'VIP' ? 'selected' : ''} onClick={() => setType('VIP')}>VIP <small>Rs. {slot.vip}</small></button></div><label>Number of devotees<div className="quantity"><button onClick={() => setCount(Math.max(1, count - 1))}>−</button><strong>{count}</strong><button onClick={() => setCount(Math.min(type === 'VIP' ? slot.vipSeats : slot.normalSeats, count + 1))}>+</button></div></label><div className="total"><span>Total amount</span><strong>Rs. {price * count}</strong></div><button className="primary full" onClick={() => onConfirm({ type, count })}>Confirm booking</button><button className="text-button" onClick={onCancel}>Back to slots</button></div></div></section>; }

function Bookings({ bookings, slots, user, onLoad, onBrowse, onCancel }) { useEffect(() => { if (user) onLoad().catch(() => {}); }, [user]); const lookup = (booking) => slots.find((slot) => slot.id === booking.slotId); return <section className="section page-section"><p className="eyebrow">Your reservations</p><h1>{user?.role === 'organizer' || user?.role === 'admin' ? 'Booking activity' : 'My bookings'}</h1>{bookings.length === 0 ? <div className="empty"><h2>No bookings yet</h2><p>Your confirmed darshan tickets will appear here.</p><button className="primary" onClick={onBrowse}>Browse temples</button></div> : <div className="booking-list">{bookings.map((booking) => { const slot = lookup(booking); const temple = temples.find((item) => item.id === booking.templeId) || temples[0]; return <article className="ticket" key={booking.id}><img src={templeImages[booking.templeId]} alt=""/><div className="ticket-main"><p className="location">{booking.id} · {booking.status}</p><h2>{temple.name}</h2><p>{slot?.name} · {booking.date} · {booking.time}</p><strong>{booking.count} {booking.count === 1 ? 'devotee' : 'devotees'} · {booking.type}</strong></div><div className="qr" aria-label="Digital booking code"><span></span><span></span><span></span><span></span></div><div className="ticket-side"><strong>Rs. {booking.amount}</strong>{booking.status === 'Confirmed' && <button className="text-button danger" onClick={() => onCancel(booking)}>Cancel</button>}</div></article>; })}</div>}</section>; }

function Profile({ user, onSave }) { const [draft, setDraft] = useState(user || {}); if (!user) return <section className="section page-section"><h1>Sign in to view your profile</h1></section>; return <section className="section page-section"><p className="eyebrow">Account</p><h1>My profile</h1><form className="profile-form" onSubmit={(e) => { e.preventDefault(); onSave(draft); }}><label>Full name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })}/></label><label>Email address<input type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })}/></label><label>Phone<input value={draft.phone || ''} onChange={(e) => setDraft({ ...draft, phone: e.target.value })}/></label><label>Address<input value={draft.address || ''} onChange={(e) => setDraft({ ...draft, address: e.target.value })}/></label><button className="primary" type="submit">Save changes</button></form></section>; }

function Donations({ user, onNotice }) { const [amount, setAmount] = useState(500); const [templeId, setTempleId] = useState('t1'); const [note, setNote] = useState(''); const [history, setHistory] = useState([]); const [loading, setLoading] = useState(false); useEffect(() => { if (user) api('/donations').then(setHistory).catch(() => {}); }, [user]); if (!user) return <section className="section page-section"><h1>Sign in to make a donation</h1><p className="page-intro">Donations are recorded securely with your DarshanEase account.</p></section>; const submit = async (event) => { event.preventDefault(); setLoading(true); try { const record = await api('/donations', { method: 'POST', body: JSON.stringify({ amount, templeId, note }) }); setHistory((items) => [record, ...items]); setNote(''); onNotice(`Donation of Rs. ${record.amount} recorded successfully.`); } catch (error) { onNotice(error.message); } finally { setLoading(false); } }; return <section className="section page-section"><p className="eyebrow">Temple support</p><h1>Make a donation</h1><div className="donation-layout"><form className="donation-form" onSubmit={submit}><h2>Your offering</h2><label>Temple<select value={templeId} onChange={(event) => setTempleId(event.target.value)}>{temples.map((temple) => <option key={temple.id} value={temple.id}>{temple.name}</option>)}</select></label><label>Amount (Rs.)<input type="number" min="1" value={amount} onChange={(event) => setAmount(Number(event.target.value))}/></label><label>Note (optional)<textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="In gratitude"/></label><button className="primary" disabled={loading}>{loading ? 'Recording...' : 'Record donation'}</button></form><div className="donation-history"><h2>Donation history</h2>{history.length ? history.map((item) => <div className="donation-row" key={item.id}><div><strong>Rs. {item.amount}</strong><span>{temples.find((temple) => temple.id === item.templeId)?.name || 'Temple offering'}</span></div><span>{item.paymentStatus}</span></div>) : <p>Your donation records will appear here.</p>}</div></div></section>; }

function Metrics({ darshans, bookings, admin = false }) { return <div className="metrics"><Metric label={admin ? 'Registered users' : 'My temple'} value={admin ? '3' : '1'} accent="coral"/><Metric label="Darshan slots" value={darshans.length} accent="gold"/><Metric label="Confirmed bookings" value={bookings.filter((booking) => booking.status === 'Confirmed').length} accent="teal"/><Metric label="Seats available" value={darshans.reduce((sum, item) => sum + item.normalSeats + item.vipSeats, 0)} accent="green"/></div>; }
function Metric({ label, value, accent }) { return <article className={`metric ${accent}`}><span>{label}</span><strong>{value}</strong></article>; }
function BarChart({ darshans, bookings }) { const values = [darshans.length, bookings.filter((booking) => booking.status === 'Confirmed').length, Math.max(1, Math.round(darshans.reduce((sum, item) => sum + item.normalSeats, 0) / 30))]; return <div className="chart"><div className="chart-title">Overview</div><div className="bars">{values.map((value, index) => <div className={`bar b${index}`} key={index} style={{ height: `${Math.min(100, value * 13 + 12)}%` }}><span>{value}</span></div>)}</div><div className="bar-labels"><span>Slots</span><span>Bookings</span><span>Capacity</span></div></div>; }
function Organizer({ darshans, setDarshans, bookings }) { const [formOpen, setFormOpen] = useState(false); const [form, setForm] = useState({ name: '', date: '22 Jul 2026', start: '08:00 AM', end: '08:30 AM', normal: 100, vip: 250, normalSeats: 50, vipSeats: 10, description: '', templeId: 't1' }); const [error, setError] = useState(''); const add = async (e) => { e.preventDefault(); try { const created = await api('/darshans', { method: 'POST', body: JSON.stringify({ name: form.name, date: form.date, startTime: form.start, endTime: form.end, normalPrice: form.normal, vipPrice: form.vip, normalSeats: form.normalSeats, vipSeats: form.vipSeats, description: form.description, templeId: form.templeId }) }); setDarshans((items) => [...items, { id: created.id, templeId: created.templeId, name: created.name, date: created.date, start: created.startTime, end: created.endTime, normal: created.normalPrice, vip: created.vipPrice, normalSeats: created.normalSeats, vipSeats: created.vipSeats, description: created.description }]); setFormOpen(false); } catch (requestError) { setError(requestError.message); } }; return <section className="section page-section"><p className="eyebrow">Organizer workspace</p><div className="section-heading"><h1>Temple dashboard</h1><button className="primary" onClick={() => setFormOpen(!formOpen)}>{formOpen ? 'Close form' : 'Create darshan'}</button></div><Metrics darshans={darshans} bookings={bookings}/><BarChart darshans={darshans} bookings={bookings}/>{formOpen && <form className="darshan-form" onSubmit={add}><h2>Create darshan slot</h2>{[['name', 'Darshan name'], ['date', 'Date'], ['start', 'Start time'], ['end', 'End time'], ['normal', 'Normal price'], ['vip', 'VIP price'], ['normalSeats', 'Normal seats'], ['vipSeats', 'VIP seats']].map(([key, label]) => <label key={key}>{label}<input required value={form[key]} onChange={(e) => setForm({ ...form, [key]: ['normal','vip','normalSeats','vipSeats'].includes(key) ? Number(e.target.value) : e.target.value })}/></label>)}<label className="wide">Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}/></label>{error && <p className="form-error wide">{error}</p>}<button className="primary">Create slot</button></form>}<h2 className="subheading">Current darshan slots</h2><div className="table-wrap"><table><thead><tr><th>Darshan</th><th>Date</th><th>Timing</th><th>Normal seats</th><th>VIP seats</th></tr></thead><tbody>{darshans.map((slot) => <tr key={slot.id}><td>{slot.name}</td><td>{slot.date}</td><td>{slot.start} - {slot.end}</td><td>{slot.normalSeats}</td><td>{slot.vipSeats}</td></tr>)}</tbody></table></div></section>; }
function Admin({ darshans, bookings }) { const [users, setUsers] = useState(demoUsers); useEffect(() => { api('/users').then(setUsers).catch(() => {}); }, []); return <section className="section page-section"><p className="eyebrow">Administration</p><h1>System dashboard</h1><Metrics darshans={darshans} bookings={bookings} admin/><BarChart darshans={darshans} bookings={bookings}/><div className="admin-grid"><div><h2>Users</h2><div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead><tbody>{users.map((account) => <tr key={account.email}><td>{account.name}</td><td>{account.email}</td><td><span className={`role ${account.role}`}>{account.role}</span></td></tr>)}</tbody></table></div></div><div><h2>Recent bookings</h2><div className="activity">{bookings.length ? bookings.slice(0, 4).map((booking) => <p key={booking.id}><strong>{booking.id}</strong> · {booking.type} · Rs. {booking.amount}</p>) : <p>No booking activity yet.</p>}</div></div></div></section>; }
function Footer() { return <footer><div><strong>DarshanEase</strong><span>Temple darshan booking, made calmer.</span></div><span>© 2026 DarshanEase</span></footer>; }

export default App;
