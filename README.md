# DarshanEase

DarshanEase is a full-stack temple darshan ticket booking application. Devotees can browse temples, select slots, reserve Normal or VIP tickets, and manage bookings. Organizers can create slots and review availability, while administrators see system-wide users and booking activity.

## Stack

- Client: React 18 and Vite
- Server: Express, JWT authentication, Mongoose models
- Database: MongoDB persistence through the configured local connection, with a functional in-memory API fallback when MongoDB is unavailable

## Run locally

1. Install client and server dependencies:

   ```powershell
   npm install --prefix client
   npm install --prefix server
   ```

2. Copy `server/.env.example` to `server/.env` and set `MONGO_URI` and `JWT_SECRET`.

3. Start the client in one terminal:

   ```powershell
   npm run dev --prefix client
   ```

4. Start the API in a second terminal:

   ```powershell
   npm run dev --prefix server
   ```

   Client: `http://localhost:5173`  
   API: `http://localhost:8000/api/health`

## Demo accounts

All demo accounts use the password `password`.

| Role | Email |
| --- | --- |
| Devotee | devotee@darshanease.com |
| Organizer | organizer@darshanease.com |
| Admin | admin@darshanease.com |

## Project structure

```text
client/                 React booking application
server/config/          MongoDB connection configuration
server/models/          User, Temple, Darshan, and Booking schemas
server/server.js        Express API, auth, dashboard and booking endpoints
```

## Delivered workflows

- Registration and role-aware sign-in
- Temple listing and temple-specific darshan slots
- Normal/VIP ticket booking with live seat deduction
- Digital-ticket style booking history and cancellation state
- Profile management
- Organizer dashboard, darshan creation, and availability table
- Admin dashboard with metrics, users, and booking activity
- Recorded temple donations with authenticated donation history
- REST CRUD endpoints for temples, darshan slots, profiles, bookings, users, and donations
